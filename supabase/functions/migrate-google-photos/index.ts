import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const BATCH_SIZE = 10 // Process 10 photos at a time
const RATE_LIMIT_MS = 1000 // 1 second between photos

serve(async (req) => {
  try {
    console.log('🚀 Starting Google Photos migration batch job...')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get photos with external URLs that need migration
    const { data: photos, error } = await supabase
      .from('photos')
      .select('*')
      .eq('storage_type', 'external_url')
      .eq('source_type', 'google_places')
      .or('migration_status.is.null,migration_status.eq.pending')
      .limit(BATCH_SIZE)

    if (error) {
      console.error('❌ Error fetching photos:', error)
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    if (!photos || photos.length === 0) {
      console.log('✅ All photos migrated!')
      
      // Check if there are any remaining
      const { count } = await supabase
        .from('photos')
        .select('*', { count: 'exact', head: true })
        .eq('storage_type', 'external_url')
        .eq('source_type', 'google_places')
      
      return new Response(JSON.stringify({
        success: true,
        message: 'All photos migrated',
        processed: 0,
        total: 0,
        remaining: count || 0
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    console.log(`📊 Processing ${photos.length} photos...`)

    let processed = 0
    let errors = 0

    for (const photo of photos) {
      try {
        console.log(`\n🔄 Processing photo ${photo.id} for bus stop ${photo.bus_stop_id}`)

        // Download from Google
        console.log(`Downloading from: ${photo.storage_path.substring(0, 100)}...`)
        const response = await fetch(photo.storage_path)
        
        if (!response.ok) {
          throw new Error(`Failed to download: ${response.status} ${response.statusText}`)
        }

        const imageBlob = await response.blob()
        const imageBuffer = await imageBlob.arrayBuffer()
        
        console.log(`✓ Downloaded ${imageBuffer.byteLength} bytes`)

        // Generate filename
        const timestamp = Date.now()
        const filename = `${photo.bus_stop_id}_${timestamp}.jpg`
        const storagePath = `${filename}`

        console.log(`Uploading to Supabase Storage: ${storagePath}`)

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase
          .storage
          .from('bus-stop-photos')
          .upload(storagePath, imageBuffer, {
            contentType: 'image/jpeg',
            upsert: false
          })

        if (uploadError) {
          throw uploadError
        }

        console.log(`✓ Uploaded to storage`)

        // Update database record
        const { error: updateError } = await supabase
          .from('photos')
          .update({
            storage_type: 'supabase_storage',
            storage_path: storagePath,
            migrated_at: new Date().toISOString(),
            migration_status: 'completed'
          })
          .eq('id', photo.id)

        if (updateError) {
          throw updateError
        }

        console.log(`✅ Migrated photo ${photo.id}`)
        processed++

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_MS))

      } catch (error) {
        console.error(`❌ Error migrating photo ${photo.id}:`, error)
        
        // Mark as failed
        await supabase
          .from('photos')
          .update({
            migration_status: 'failed'
          })
          .eq('id', photo.id)
        
        errors++
      }
    }

    // Get remaining count
    const { count: remainingCount } = await supabase
      .from('photos')
      .select('*', { count: 'exact', head: true })
      .eq('storage_type', 'external_url')
      .eq('source_type', 'google_places')

    console.log(`\n✅ Batch complete: ${processed} processed, ${errors} errors`)

    return new Response(JSON.stringify({
      success: true,
      processed,
      errors,
      total: photos.length,
      remaining: remainingCount || 0
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('❌ Fatal error:', error)
    return new Response(JSON.stringify({ 
      error: error.message 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
