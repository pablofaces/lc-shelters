/**
 * Upload Demographics to Database in Batches
 */

import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'YOUR_KEY_HERE';

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('📊 Uploading Demographics to Database\n');

// Read CSV
const csvContent = fs.readFileSync('nso_demographics_68_localities_FINAL.csv', 'utf-8');
const lines = csvContent.split('\n');

let updated = 0;
let errors = 0;

for (let i = 1; i < lines.length; i++) {
  if (!lines[i].trim()) continue;
  
  const parts = lines[i].split(',');
  const locality = parts[0].replace(/"/g, '');
  
  const { data, error } = await supabase
    .from('nso_locality_data')
    .update({
      age_0_14_pct: parseFloat(parts[1]),
      age_15_24_pct: parseFloat(parts[2]),
      age_25_44_pct: parseFloat(parts[3]),
      age_45_64_pct: parseFloat(parts[4]),
      age_65_plus_pct: parseFloat(parts[5]),
      maltese_pct: parseFloat(parts[6]),
      foreign_pct: parseFloat(parts[7]),
      male_pct: parseFloat(parts[8]),
      female_pct: parseFloat(parts[9]),
      last_updated: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('locality', locality);
  
  if (error) {
    console.log(`❌ Error updating ${locality}:`, error.message);
    errors++;
  } else {
    console.log(`✅ Updated ${locality}`);
    updated++;
  }
}

console.log(`\n📊 Upload Complete:`);
console.log(`   Updated: ${updated}`);
console.log(`   Errors: ${errors}`);
