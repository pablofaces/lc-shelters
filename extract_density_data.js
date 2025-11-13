/**
 * Extract Population Density from T6_pop_density sheet
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('📊 Extracting Population Density from Census 2021\n');

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';
const workbook = XLSX.readFile(EXCEL_FILE);

// Read T6_pop_density sheet
const densitySheet = workbook.Sheets['T6_pop_density'];
if (!densitySheet) {
  console.error('❌ Sheet T6_pop_density not found!');
  process.exit(1);
}

const densityData = XLSX.utils.sheet_to_json(densitySheet, { header: 1 });

console.log('📋 Population Density Sheet Data:\n');
console.log('First 20 rows:');
for (let i = 0; i < 20; i++) {
  console.log(`Row ${i}:`, densityData[i]);
}

// Extract density data
const localityDensity = {};

for (let i = 5; i < densityData.length; i++) {
  const row = densityData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('MALTA') || locality.includes('Total')) continue;
  
  // Look for density value (usually in later columns for 2021)
  // Try last few columns
  for (let col = row.length - 1; col >= 1; col--) {
    const value = row[col];
    if (typeof value === 'number' && value > 0 && value < 50000) {
      localityDensity[locality] = value;
      console.log(`${locality}: ${value} per km²`);
      break;
    }
  }
}

console.log(`\n✅ Extracted density for ${Object.keys(localityDensity).length} localities`);

// Save to JSON for merging
fs.writeFileSync('density_data.json', JSON.stringify(localityDensity, null, 2));
console.log('✅ Saved to density_data.json');
