/**
 * Script to backfill PA Malta zoning data for existing projects
 * 
 * This script:
 * 1. Fetches all projects with coordinates in eligibility
 * 2. Checks PA Malta API for each project
 * 3. Updates project.eligibility with pa_zoning data
 * 
 * Run with: npx tsx scripts/backfill-pa-zoning.ts
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://dmejdxjbvzltxwrafdub.supabase.co'
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

interface Project {
  id: string
  eligibility: any
  version: number
}

async function checkPAZoning(latitude: number, longitude: number) {
  try {
    const { data, error } = await supabase.functions.invoke('check-pa-zoning', {
      body: { latitude, longitude }
    })

    if (error) {
      console.error('PA zoning check error:', error)
      return null
    }

    if (!data.success) {
      console.error('PA zoning check failed:', data.error)
      return null
    }

    return data.data
  } catch (error) {
    console.error('PA zoning API error:', error)
    return null
  }
}

async function backfillPAZoning() {
  console.log('🗺️ Starting PA Malta zoning backfill...\n')

  // Fetch all projects
  const { data: projects, error } = await supabase
    .from('projects')
    .select('id, eligibility, version')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching projects:', error)
    return
  }

  if (!projects || projects.length === 0) {
    console.log('No projects found')
    return
  }

  console.log(`Found ${projects.length} projects\n`)

  let updated = 0
  let skipped = 0
  let failed = 0

  for (const project of projects as Project[]) {
    // Check if project has coordinates
    if (!project.eligibility || 
        typeof project.eligibility !== 'object' ||
        !('latitude' in project.eligibility) ||
        !('longitude' in project.eligibility)) {
      console.log(`⏭️  Skipping project ${project.id} - no coordinates`)
      skipped++
      continue
    }

    // Check if already has PA zoning data
    if ('pa_zoning' in project.eligibility) {
      console.log(`⏭️  Skipping project ${project.id} - already has PA zoning data`)
      skipped++
      continue
    }

    const lat = project.eligibility.latitude
    const lng = project.eligibility.longitude

    console.log(`🔍 Checking project ${project.id} (${lat}, ${lng})...`)

    // Check PA Malta API
    const zoningData = await checkPAZoning(lat, lng)

    if (!zoningData) {
      console.log(`❌ Failed to get PA zoning data for project ${project.id}`)
      failed++
      continue
    }

    // Update project eligibility
    const updatedEligibility = {
      ...project.eligibility,
      pa_zoning: {
        in_uca: zoningData.in_uca,
        uca_name: zoningData.uca_name,
        in_aca: zoningData.in_aca,
        aca_name: zoningData.aca_name,
        near_scheduled_property: zoningData.near_scheduled_property,
        scheduled_distance: zoningData.scheduled_distance,
        development_zone: zoningData.development_zone,
        zone_description: zoningData.zone_description,
        height_restriction: zoningData.height_restriction,
        special_permits: zoningData.special_permits,
        checked_at: zoningData.checked_at
      }
    }

    const { error: updateError } = await supabase
      .from('projects')
      .update({ 
        eligibility: updatedEligibility,
        updated_at: new Date().toISOString()
      })
      .eq('id', project.id)
      .eq('version', project.version)

    if (updateError) {
      console.log(`❌ Failed to update project ${project.id}:`, updateError.message)
      failed++
      continue
    }

    console.log(`✅ Updated project ${project.id}`)
    if (zoningData.in_uca) console.log(`   ⚠️  Within UCA: ${zoningData.uca_name}`)
    if (zoningData.in_aca) console.log(`   ⚠️  Within ACA: ${zoningData.aca_name}`)
    if (zoningData.near_scheduled_property) console.log(`   ⚠️  Near Scheduled Property`)
    console.log()

    updated++

    // Rate limiting - wait 1 second between requests
    await new Promise(resolve => setTimeout(resolve, 1000))
  }

  console.log('\n📊 Backfill Summary:')
  console.log(`✅ Updated: ${updated}`)
  console.log(`⏭️  Skipped: ${skipped}`)
  console.log(`❌ Failed: ${failed}`)
  console.log(`📝 Total: ${projects.length}`)
}

// Run the backfill
backfillPAZoning()
  .then(() => {
    console.log('\n✅ Backfill complete!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Backfill failed:', error)
    process.exit(1)
  })
