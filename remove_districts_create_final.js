/**
 * Remove Districts and Create Final Locality-Only CSV
 * 
 * Districts to remove:
 * - Northern
 * - Northern Harbour
 * - South Eastern  
 * - Southern Harbour
 * - Western
 * - Malta (country level)
 * - Gozo and Comino (region level)
 */

import fs from 'fs';

console.log('🔧 Removing Districts, Keeping Only Individual Localities\n');

const CSV_FILE = 'nso_complete_demographics_2021.csv';
const csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
const lines = csvContent.split('\n');

const DISTRICTS_TO_REMOVE = [
  'Northern',
  'Northern Harbour',
  'Northern Harbour District',
  'South Eastern',
  'South Eastern District',
  'Southern Harbour',
  'Southern Harbour District',
  'Western',
  'Western District',
  'Malta',
  'Gozo and Comino'
];

const header = lines[0];
const localities = [];

for (let i = 1; i < lines.length; i++) {
  if (!lines[i].trim()) continue;
  
  const match = lines[i].match(/"([^"]+)"/);
  if (match) {
    const locality = match[1];
    
    // Skip if it's a district
    if (DISTRICTS_TO_REMOVE.includes(locality)) {
      console.log(`❌ Removing district: ${locality}`);
      continue;
    }
    
    localities.push(lines[i]);
  }
}

// Create final CSV
const finalCSV = [header, ...localities].join('\n');
fs.writeFileSync('nso_localities_only_2021.csv', finalCSV);

console.log(`\n✅ Created nso_localities_only_2021.csv with ${localities.length} individual localities`);
console.log('\nRemoved:');
console.log('- 5 regional districts');
console.log('- 2 country/region aggregates');
console.log(`\nFinal count: ${localities.length} individual localities (towns/villages)`);
