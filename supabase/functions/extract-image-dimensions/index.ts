import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const BATCH_SIZE = 50 // Process 50 photos per run

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log('📸 Starting image dimension extraction...')

    // Get photos that need dimension extraction
    const { data: photos, error: fetchError } = await supabase
      .from('photos')
      .select('id, storage_path, storage_type')
      .is('width', null)
      .limit(BATCH_SIZE)

    if (fetchError) {
      throw new Error(`Failed to fetch photos: ${fetchError.message}`)
    }

    if (!photos || photos.length === 0) {
      console.log('✅ All photos have dimensions! Unscheduling cron...')
      
      // Unschedule the cron job
      const { error: unscheduleError } = await supabase.rpc('unschedule_image_dimension_extraction')
      
      if (unscheduleError) {
        console.log('⚠️ Could not unschedule cron:', unscheduleError.message)
      } else {
        console.log('✅ Image dimension extraction cron stopped successfully!')
      }
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'All photos have dimensions - extraction stopped',
          processed: 0,
          cron_stopped: !unscheduleError
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`📍 Processing ${photos.length} photos...`)

    let successCount = 0
    let failCount = 0

    for (const photo of photos) {
      try {
        console.log(`\n🔍 Extracting dimensions for photo ${photo.id}...`)
        
        const imageUrl = photo.storage_path
        
        // Fetch the image to get dimensions
        const response = await fetch(imageUrl)
        
        if (!response.ok) {
          console.log(`⚠️ Failed to fetch image: ${response.status}`)
          failCount++
          continue
        }

        const arrayBuffer = await response.arrayBuffer()
        const bytes = new Uint8Array(arrayBuffer)

        // Extract dimensions based on image format
        let width: number | null = null
        let height: number | null = null

        // Check for JPEG (FF D8 FF)
        if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
          const dimensions = extractJPEGDimensions(bytes)
          width = dimensions.width
          height = dimensions.height
        }
        // Check for PNG (89 50 4E 47)
        else if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
          width = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]
          height = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]
        }
        // Check for GIF (47 49 46)
        else if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
          width = bytes[6] | (bytes[7] << 8)
          height = bytes[8] | (bytes[9] << 8)
        }
        // Check for WebP (52 49 46 46 ... 57 45 42 50)
        else if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
                 bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
          // WebP is more complex, try to find VP8/VP8L chunk
          const dimensions = extractWebPDimensions(bytes)
          width = dimensions.width
          height = dimensions.height
        }

        if (width && height) {
          // Update the photo with dimensions
          const { error: updateError } = await supabase
            .from('photos')
            .update({ 
              width,
              height,
              updated_at: new Date().toISOString()
            })
            .eq('id', photo.id)

          if (updateError) {
            console.log(`❌ Failed to update photo ${photo.id}:`, updateError.message)
            failCount++
          } else {
            console.log(`✅ Photo ${photo.id}: ${width}x${height}`)
            successCount++
          }
        } else {
          console.log(`⚠️ Could not extract dimensions for photo ${photo.id}`)
          failCount++
        }

        // Rate limiting - wait 50ms between requests
        await new Promise(resolve => setTimeout(resolve, 50))

      } catch (error) {
        console.log(`❌ Error processing photo ${photo.id}:`, error.message)
        failCount++
      }
    }

    console.log(`\n✅ Batch complete: ${successCount} success, ${failCount} failed`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: photos.length,
        successful: successCount,
        failed: failCount
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('❌ Error in extract-image-dimensions:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})

// Helper function to extract JPEG dimensions
function extractJPEGDimensions(bytes: Uint8Array): { width: number | null, height: number | null } {
  let offset = 2 // Skip FF D8
  
  while (offset < bytes.length) {
    // Find next marker
    if (bytes[offset] !== 0xFF) {
      offset++
      continue
    }
    
    const marker = bytes[offset + 1]
    
    // SOF markers (Start of Frame) contain dimensions
    if ((marker >= 0xC0 && marker <= 0xC3) || (marker >= 0xC5 && marker <= 0xC7) ||
        (marker >= 0xC9 && marker <= 0xCB) || (marker >= 0xCD && marker <= 0xCF)) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6]
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8]
      return { width, height }
    }
    
    // Skip to next marker
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3]
    offset += length + 2
  }
  
  return { width: null, height: null }
}

// Helper function to extract WebP dimensions
function extractWebPDimensions(bytes: Uint8Array): { width: number | null, height: number | null } {
  // Check for VP8 chunk
  if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x20) {
    // VP8 lossy format
    const width = ((bytes[26] | (bytes[27] << 8)) & 0x3fff)
    const height = ((bytes[28] | (bytes[29] << 8)) & 0x3fff)
    return { width, height }
  }
  // Check for VP8L chunk
  else if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x4C) {
    // VP8L lossless format
    const bits = (bytes[21] << 24) | (bytes[22] << 16) | (bytes[23] << 8) | bytes[24]
    const width = (bits & 0x3FFF) + 1
    const height = ((bits >> 14) & 0x3FFF) + 1
    return { width, height }
  }
  
  return { width: null, height: null }
}
