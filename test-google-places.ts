/**
 * Test Google Places API Key
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testGooglePlacesAPI() {
  console.log('🧪 Testing Google Places API Key');
  console.log('═'.repeat(60));

  // Test with a real Valletta bus stop
  const testStop = {
    site_id: '94ba7715-c2cd-4cfc-a142-fb8e3df1b958',
    latitude: 35.8939030,
    longitude: 14.5121960,
    stop_name: 'Lascaris'
  };

  console.log('\n📍 Test Stop:', testStop.stop_name);
  console.log('   Location:', testStop.latitude, testStop.longitude);
  console.log('\n⏳ Calling Edge Function...\n');

  try {
    const { data, error } = await supabase.functions.invoke('google-places-enrich', {
      body: testStop
    });

    console.log('═'.repeat(60));
    console.log('📊 RESULT:');
    console.log('═'.repeat(60));

    if (error) {
      console.log('❌ Edge Function Error:', error);
      return;
    }

    if (!data) {
      console.log('❌ No data returned');
      return;
    }

    console.log('\nResponse:', JSON.stringify(data, null, 2));

    if (data.success === false) {
      console.log('\n❌ API KEY STATUS: NOT CONFIGURED or INVALID');
      console.log('\nError:', data.error);
      console.log('\nMessage:', data.message);
      
      if (data.error === 'Google Places API key not configured') {
        console.log('\n📋 TO FIX:');
        console.log('1. Go to: https://console.cloud.google.com/');
        console.log('2. Enable Places API');
        console.log('3. Create API Key');
        console.log('4. Add to Supabase:');
        console.log('   https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/settings/functions');
        console.log('   Name: GOOGLE_PLACES_API_KEY');
        console.log('   Value: your_api_key');
      }
    } else if (data.success === true) {
      console.log('\n✅ API KEY STATUS: CONFIGURED and WORKING!');
      console.log('\n📊 Enrichment Data:');
      console.log('   Place ID:', data.data?.place_id || 'Not found');
      console.log('   Has Photo:', data.data?.has_photo || false);
      console.log('   Rating:', data.data?.rating || 'N/A');
      console.log('   Reviews:', data.data?.reviews_count || 0);
      
      if (data.data?.place_id) {
        console.log('\n✅ Google Places is working! Ready to enrich all stops.');
      } else {
        console.log('\n⚠️  API key works but stop not found in Google Places (normal)');
      }
    }

  } catch (error) {
    console.log('❌ Exception:', error);
  }

  console.log('\n' + '═'.repeat(60));
}

testGooglePlacesAPI();
