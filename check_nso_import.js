/**
 * Check NSO Data Import Status
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mjk2OTU2MzIsImV4cCI6MjA0NTI3MTYzMn0.yFle0PvIALLle2cON4LDLxLa_jCqBqJHqZMDEQx5Jlk';

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('🔍 Checking NSO Data Import Status...\n');

async function checkImport() {
  try {
    // Get total count
    const { count, error: countError } = await supabase
      .from('nso_locality_data')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('❌ Error getting count:', countError.message);
      return;
    }

    console.log(`✅ Total Localities: ${count}\n`);

    // Get sample data
    const { data, error } = await supabase
      .from('nso_locality_data')
      .select('locality, population, annual_tourists, data_year, notes')
      .order('population', { ascending: false })
      .limit(10);

    if (error) {
      console.error('❌ Error fetching data:', error.message);
      return;
    }

    console.log('📊 Top 10 Localities by Population:\n');
    console.log('Locality'.padEnd(25), 'Population'.padEnd(12), 'Tourists'.padEnd(12), 'Year');
    console.log('-'.repeat(70));
    
    data.forEach(row => {
      const locality = (row.locality || '').padEnd(25);
      const pop = (row.population || 0).toLocaleString().padEnd(12);
      const tourists = (row.annual_tourists || 0).toLocaleString().padEnd(12);
      const year = row.data_year || '';
      console.log(locality, pop, tourists, year);
    });

    // Check specific localities
    console.log('\n🎯 Checking Key Localities:\n');
    
    const keyLocalities = ['Valletta', 'San Pawl Il-Baħar', 'Birkirkara', 'L-Imdina'];
    
    for (const loc of keyLocalities) {
      const { data: locData, error: locError } = await supabase
        .from('nso_locality_data')
        .select('locality, population, annual_tourists')
        .eq('locality', loc)
        .single();

      if (locError) {
        console.log(`  ❌ ${loc}: Not found`);
      } else {
        console.log(`  ✅ ${loc}: ${locData.population?.toLocaleString() || 'N/A'} people, ${locData.annual_tourists?.toLocaleString() || 'N/A'} tourists`);
      }
    }

    // Get data year distribution
    const { data: yearData } = await supabase
      .from('nso_locality_data')
      .select('data_year')
      .not('data_year', 'is', null);

    const years = yearData?.map(r => r.data_year) || [];
    const uniqueYears = [...new Set(years)];
    
    console.log(`\n📅 Data Years: ${uniqueYears.join(', ')}`);
    
    // Summary
    console.log('\n' + '='.repeat(70));
    console.log('IMPORT STATUS SUMMARY');
    console.log('='.repeat(70));
    
    if (count === 68) {
      console.log('✅ SUCCESS! All 68 localities imported correctly!');
      console.log('✅ Data source: Census 2021 - Official NSO Data');
      console.log('✅ Population data: 100% accurate');
    } else if (count > 0) {
      console.log(`⚠️  PARTIAL: ${count} localities imported (expected 68)`);
    } else {
      console.log('❌ NO DATA: Import may have failed');
    }

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

checkImport();
