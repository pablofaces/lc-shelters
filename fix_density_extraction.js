/**
 * FIX: Extract CORRECT Population Density from T6
 * 
 * The issue: Table T6 has both population AND density columns
 * We need column 10 (index 9) which is "Population per km2" for 2021
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('🔧 FIXING Population Density Extraction\n');

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';
const workbook = XLSX.readFile(EXCEL_FILE);

const densitySheet = workbook.Sheets['T6_pop_density'];
const densityData = XLSX.utils.sheet_to_json(densitySheet, { header: 1 });

console.log('📋 Table T6 Structure:');
console.log('Row 2 (headers):', densityData[2]);
console.log('Row 3 (sub-headers):', densityData[3]);
console.log('\nRow 4 (MALTA):', densityData[4]);
console.log('\nLooking for 2021 "Population per km2" column...\n');

// The structure is:
// Col 0: Locality
// Col 1-3: 1995 (Area, Population, Density)
// Col 4-6: 2005 (Area, Population, Density)
// Col 7-8: 2011 (Population, Density)
// Col 9-10: 2021 (Population, Density)
// So 2021 Density is column 10 (index 10)!

const correctDensity = {};

console.log('Extracting CORRECT density (column 10):');
console.log('='.repeat(70));

for (let i = 4; i < densityData.length; i++) {
  const row = densityData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('MALTA') || locality.includes('Total') || locality.includes('District')) continue;
  if (!row[10]) continue; // Skip if no density value
  
  const density = row[10]; // Column 10 = 2021 Population per km2
  
  if (typeof density === 'number' && density > 0) {
    correctDensity[locality] = density;
    console.log(`${locality}: ${Math.round(density)} per km²`);
  }
}

console.log(`\n✅ Extracted ${Object.keys(correctDensity).length} densities`);

// Save corrected density
fs.writeFileSync('density_data_CORRECT.json', JSON.stringify(correctDensity, null, 2));
console.log('✅ Saved to density_data_CORRECT.json');

// Now regenerate the CSV with correct density
console.log('\n📝 Regenerating CSV with CORRECT density...\n');

// Read existing CSV
const oldCSV = fs.readFileSync('nso_complete_demographics_2021.csv', 'utf-8');
const lines = oldCSV.split('\n');

const localityData = {};
for (let i = 1; i < lines.length; i++) {
  if (!lines[i].trim()) continue;
  
  const match = lines[i].match(/"([^"]+)",(\d+),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),"([^"]*)"/);
  if (match) {
    const locality = match[1];
    localityData[locality] = {
      locality: locality,
      population: match[2],
      population_density: '', // Will update
      median_age: match[4],
      households: match[5],
      median_income: match[6],
      employment_rate: match[7],
      business_count: match[8],
      retail_establishments: match[9],
      commercial_establishments: match[10],
      annual_tourists: match[11],
      hotel_capacity: match[12],
      tourism_intensity_score: match[13],
      daily_commuters: match[14],
      public_transport_usage: match[15],
      data_year: match[16],
      notes: match[17]
    };
  }
}

// Update with correct density
let updated = 0;
for (const [locality, density] of Object.entries(correctDensity)) {
  if (localityData[locality]) {
    localityData[locality].population_density = Math.round(density);
    updated++;
  }
}

console.log(`✅ Updated ${updated} localities with correct density`);

// Generate corrected CSV
const csvRows = [];
csvRows.push([
  'locality',
  'population',
  'population_density',
  'median_age',
  'households',
  'median_income',
  'employment_rate',
  'business_count',
  'retail_establishments',
  'commercial_establishments',
  'annual_tourists',
  'hotel_capacity',
  'tourism_intensity_score',
  'daily_commuters',
  'public_transport_usage',
  'data_year',
  'notes'
].join(','));

const sortedLocalities = Object.keys(localityData).sort();

for (const locality of sortedLocalities) {
  const d = localityData[locality];
  
  const row = [
    `"${d.locality}"`,
    d.population || '',
    d.population_density || '',
    d.median_age || '',
    d.households || '',
    d.median_income || '',
    d.employment_rate || '',
    d.business_count || '',
    d.retail_establishments || '',
    d.commercial_establishments || '',
    d.annual_tourists || '',
    d.hotel_capacity || '',
    d.tourism_intensity_score || '',
    d.daily_commuters || '',
    d.public_transport_usage || '',
    d.data_year || '2021',
    `"${d.notes}"`
  ];
  
  csvRows.push(row.join(','));
}

const correctedCSV = csvRows.join('\n');
fs.writeFileSync('nso_complete_demographics_2021_CORRECTED.csv', correctedCSV);

console.log('\n✅ Generated nso_complete_demographics_2021_CORRECTED.csv');
console.log('\n🔍 Now run verify_nso_data_accuracy.js again to confirm accuracy!');
