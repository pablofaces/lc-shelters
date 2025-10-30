// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders })
  }

  try {
    const { filePath, fileType } = await req.json()

    if (!filePath || !fileType) {
      return new Response(
        JSON.stringify({ error: 'Missing filePath or fileType' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Download file from storage
    const { data: fileData, error: downloadError } = await supabaseClient.storage
      .from('project-documents')
      .download(filePath)

    if (downloadError) {
      throw new Error(`Failed to download file: ${downloadError.message}`)
    }

    const fileContent = await fileData.text()
    let layers: string[] = []

    // Detect layers based on file type
    if (fileType === 'dxf') {
      // Parse DXF file to find layer names
      layers = extractDXFLayers(fileContent)
    } else if (fileType === 'geojson' || fileType === 'json') {
      // Parse GeoJSON to find layer names (from properties)
      layers = extractGeoJSONLayers(fileContent)
    } else if (fileType === 'shp') {
      // Shapefile layer detection (simplified - would need binary parsing)
      layers = ['SHAPEFILE_LAYER']
    }

    // Remove duplicates and sort
    const uniqueLayers = [...new Set(layers)].sort()

    return new Response(
      JSON.stringify({ 
        success: true,
        layers: uniqueLayers,
        fileType,
        layerCount: uniqueLayers.length
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error detecting layers:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to detect layers',
        details: error.toString()
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// Extract layer names from DXF file
function extractDXFLayers(content: string): string[] {
  const layers: string[] = []
  const lines = content.split('\n')
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    
    // Look for layer definitions in DXF
    // Group code 8 indicates layer name
    if (line === '8' && i + 1 < lines.length) {
      const layerName = lines[i + 1].trim()
      if (layerName && layerName !== '0') {
        layers.push(layerName)
      }
    }
    
    // Also check LAYER table section
    if (line === 'LAYER' && i + 2 < lines.length) {
      // Skip to layer name (group code 2)
      for (let j = i; j < Math.min(i + 10, lines.length); j++) {
        if (lines[j].trim() === '2' && j + 1 < lines.length) {
          const layerName = lines[j + 1].trim()
          if (layerName) {
            layers.push(layerName)
          }
          break
        }
      }
    }
  }
  
  return layers
}

// Extract layer names from GeoJSON
function extractGeoJSONLayers(content: string): string[] {
  try {
    const geojson = JSON.parse(content)
    const layers: string[] = []
    
    // Check if it's a FeatureCollection
    if (geojson.type === 'FeatureCollection' && geojson.features) {
      geojson.features.forEach((feature: any) => {
        // Look for layer name in properties
        if (feature.properties) {
          const layerName = feature.properties.layer || 
                           feature.properties.Layer || 
                           feature.properties.LAYER ||
                           feature.properties.layerName
          
          if (layerName) {
            layers.push(layerName)
          }
        }
      })
    }
    
    // If no layers found in properties, use geometry types as layers
    if (layers.length === 0 && geojson.features) {
      geojson.features.forEach((feature: any) => {
        if (feature.geometry && feature.geometry.type) {
          layers.push(feature.geometry.type)
        }
      })
    }
    
    return layers
  } catch (error) {
    console.error('Failed to parse GeoJSON:', error)
    return []
  }
}
