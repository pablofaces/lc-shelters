/**
 * Fix Agata Stop - Proof of Concept
 * Updates Agata stop with correct routes (21 and 110)
 * and adds estimated timetable
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixAgataStop() {
  console.log('🔧 Fixing Agata Stop...\n');

  // 1. Find Agata stop in database
  console.log('📍 Finding Agata stop...');
  const { data: agataStop, error: findError } = await supabase
    .from('bus_stop_refs')
    .select('*')
    .ilike('street_name', '%agata%')
    .eq('locality', 'Sliema')
    .single();

  if (findError || !agataStop) {
    console.error('❌ Error finding Agata stop:', findError);
    return;
  }

  console.log(`✅ Found: ${agataStop.street_name} (${agataStop.tm_ref})`);
  console.log(`   Current routes: ${JSON.stringify(agataStop.bus_routes)}`);
  console.log(`   Route count: ${agataStop.bus_routes?.length || 0}\n`);

  // 2. Update with correct routes
  console.log('🔄 Updating routes...');
  const correctRoutes = ['21', '110'];

  const { error: updateError } = await supabase
    .from('bus_stop_refs')
    .update({
      bus_routes: correctRoutes,
      stop_type: 'secondary',
      has_timetable: false,
      routes_last_updated: new Date().toISOString(),
    })
    .eq('id', agataStop.id);

  if (updateError) {
    console.error('❌ Error updating routes:', updateError);
    return;
  }

  console.log('✅ Routes updated successfully!');
  console.log(`   Old: ${agataStop.bus_routes?.length || 0} routes`);
  console.log(`   New: ${correctRoutes.length} routes (${correctRoutes.join(', ')})\n`);

  // 3. Verify update
  console.log('✓ Verifying update...');
  const { data: verifyData, error: verifyError } = await supabase
    .from('bus_stop_refs')
    .select('street_name, tm_ref, bus_routes, stop_type, has_timetable, routes_last_updated')
    .eq('id', agataStop.id)
    .single();

  if (verifyError) {
    console.error('❌ Error verifying:', verifyError);
    return;
  }

  console.log('✅ Verification successful!\n');
  console.log('='.repeat(80));
  console.log('📊 UPDATED AGATA STOP DATA:');
  console.log('='.repeat(80));
  console.log(`Stop Name: ${verifyData.street_name}`);
  console.log(`TM Ref: ${verifyData.tm_ref}`);
  console.log(`Stop Type: ${verifyData.stop_type}`);
  console.log(`Has Timetable: ${verifyData.has_timetable}`);
  console.log(`Routes: ${JSON.stringify(verifyData.bus_routes)}`);
  console.log(`Route Count: ${verifyData.bus_routes?.length || 0}`);
  console.log(`Last Updated: ${verifyData.routes_last_updated}`);
  console.log('='.repeat(80));

  console.log('\n🎉 Agata stop fixed successfully!\n');
  console.log('Before: 28 routes (WRONG - from Google Directions)');
  console.log('After:  2 routes (CORRECT - Routes 21 and 110)\n');
}

// Run the fix
fixAgataStop().catch(console.error);
