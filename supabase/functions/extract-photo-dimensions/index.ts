// Extract Physical Dimensions from Bus Stop Photos
// Uses GPT-4 Vision to analyze photos and estimate measurements

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')!
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

interface DimensionAnalysis {
  pavement_width_m: number | null
  pavement_width_confidence: number
  road_width_m: number | null
  road_width_confidence: number
  shelter_present: boolean
  shelter_width_m: number | null
  shelter_depth_m: number | null
  kerb_height_cm: number | null
  kerb_height_confidence: number
  has_obstacles: boolean
  obstacles_description: string | null
  surface_type: string | null
  overall_confidence: number
  analysis_notes: string
}

serve(async (req) => {
  try {
    const { photo_url, bus_stop_id } = await req.json()
    
    if (!photo_url) {
      return new Response(
        JSON.stringify({ error: 'photo_url is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }
    
    console.log(`📸 Analyzing photo for dimensions: ${photo_url.substring(0, 100)}...`)
    
    // Call GPT-4 Vision API
    const visionResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are an expert civil engineer specializing in urban infrastructure measurement. 
Analyze bus stop photos to extract precise physical dimensions for Malta.

MALTA-SPECIFIC CONTEXT:
- Typical pavement width WITH shelter: 2.5-3m
- Typical pavement width WITHOUT shelter: 1.2m
- Promenades: Wider, varies
- Roads are generally narrow
- Kerbs are typically 10-15cm high

Your task is to estimate dimensions as accurately as possible and provide confidence scores.`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Analyze this bus stop photo and provide measurements in JSON format:

{
  "pavement_width_m": <number or null>,
  "pavement_width_confidence": <0-100>,
  "road_width_m": <number or null>,
  "road_width_confidence": <0-100>,
  "shelter_present": <boolean>,
  "shelter_width_m": <number or null if shelter present>,
  "shelter_depth_m": <number or null if shelter present>,
  "kerb_height_cm": <number or null>,
  "kerb_height_confidence": <0-100>,
  "has_obstacles": <boolean>,
  "obstacles_description": <string or null>,
  "surface_type": <"paved", "tiles", "concrete", "asphalt", or null>,
  "overall_confidence": <0-100>,
  "analysis_notes": <string explaining your reasoning and any assumptions>
}

MEASUREMENT GUIDELINES:
1. Use reference objects (people ~1.7m, cars ~1.8m wide, bus shelters ~2.5m wide)
2. Consider perspective and camera angle
3. If you can't see something clearly, set confidence to 0-30
4. If partially visible, set confidence to 40-60
5. If clearly visible, set confidence to 70-100
6. Provide detailed reasoning in analysis_notes

Return ONLY valid JSON, no markdown formatting.`
              },
              {
                type: 'image_url',
                image_url: {
                  url: photo_url,
                  detail: 'high'
                }
              }
            ]
          }
        ],
        max_tokens: 1000,
        temperature: 0.1
      })
    })
    
    if (!visionResponse.ok) {
      const error = await visionResponse.text()
      console.error('OpenAI API error:', error)
      return new Response(
        JSON.stringify({ error: 'Failed to analyze photo', details: error }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }
    
    const visionData = await visionResponse.json()
    const content = visionData.choices[0].message.content
    
    // Parse JSON response (remove markdown if present)
    let analysisResult: DimensionAnalysis
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        analysisResult = JSON.parse(jsonMatch[0])
      } else {
        analysisResult = JSON.parse(content)
      }
    } catch (parseError) {
      console.error('Failed to parse vision response:', content)
      return new Response(
        JSON.stringify({ error: 'Failed to parse analysis result', raw: content }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }
    
    console.log('✓ Analysis complete:', JSON.stringify(analysisResult, null, 2))
    
    // If bus_stop_id provided, update the database
    if (bus_stop_id) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
      
      // Store in bus_stop_refs or create a new table for photo measurements
      const { error: updateError } = await supabase
        .from('bus_stop_refs')
        .update({
          photo_pavement_width_m: analysisResult.pavement_width_m,
          photo_road_width_m: analysisResult.road_width_m,
          photo_shelter_present: analysisResult.shelter_present,
          photo_analysis_confidence: analysisResult.overall_confidence,
          photo_analysis_date: new Date().toISOString()
        })
        .eq('id', bus_stop_id)
      
      if (updateError) {
        console.error('Failed to update database:', updateError)
      } else {
        console.log('✓ Database updated for bus stop:', bus_stop_id)
      }
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        analysis: analysisResult,
        photo_url: photo_url.substring(0, 100) + '...'
      }),
      { 
        headers: { 'Content-Type': 'application/json' },
        status: 200
      }
    )
    
  } catch (error) {
    console.error('Error in photo dimension extraction:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        headers: { 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})
