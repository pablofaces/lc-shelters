/**
 * Extract Age Groups and Nationality Data from Census 2021
 * 
 * Tables to extract:
 * - T8/T9: Age group distribution by locality
 * - T15: Nationality by locality
 * 
 * Cross-check with PDF for accuracy
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('📊 Extracting Age Groups and Nationality Data from Census 2021\n');

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';
const workbook = XLSX.readFile(EXCEL_FILE);

// Initialize data structure
const localityData = {};

// ============================================
// STEP 1: Extract Age Group Distribution (T9 - Percentages)
// ============================================
console.log('🔍 STEP 1: Extracting Age Group Distribution (T9)...\n');

const ageSheet = workbook.Sheets['T9_pop_age_group_TOTAL_%'];
if (!ageSheet) {
  console.error('❌ Sheet T9_pop_age_group_TOTAL_% not found!');
  process.exit(1);
}

const ageData = XLSX.utils.sheet_to_json(ageSheet, { header: 1 });

console.log('First 15 rows of T9 (Age Groups %):');
for (let i = 0; i < 15; i++) {
  console.log(`Row ${i}:`, ageData[i]);
}

// Find the header row and data structure
console.log('\n📋 Analyzing table structure...');

// The table structure should have:
// Column 0: Locality name
// Columns for different age groups (need to identify which columns)

// Look for 2021 data columns
let headerRow = -1;
let dataStartRow = -1;

for (let i = 0; i < 10; i++) {
  const row = ageData[i];
  if (row && row.some(cell => cell && cell.toString().includes('2021'))) {
    headerRow = i;
    console.log(`Found 2021 header at row ${i}`);
    break;
  }
}

// Find where actual locality data starts
for (let i = headerRow + 1; i < ageData.length; i++) {
  const row = ageData[i];
  if (row[0] && typeof row[0] === 'string' && 
      !row[0].includes('MALTA') && 
      !row[0].includes('Total') &&
      !row[0].includes('District')) {
    dataStartRow = i;
    console.log(`Data starts at row ${i}: ${row[0]}`);
    break;
  }
}

console.log('\n📊 Extracting age group percentages for 2021...');

// Extract age groups (we need to identify the correct columns)
// Typical age groups: 0-14, 15-24, 25-44, 45-64, 65+
// Or more granular: 0-4, 5-9, 10-14, 15-19, 20-24, etc.

for (let i = dataStartRow; i < ageData.length; i++) {
  const row = ageData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('MALTA') || locality.includes('Total') || locality.includes('District')) continue;
  
  // Initialize locality data
  if (!localityData[locality]) {
    localityData[locality] = {
      locality: locality,
      age_0_14: null,
      age_15_24: null,
      age_25_44: null,
      age_45_64: null,
      age_65_plus: null,
      maltese_pct: null,
      foreign_pct: null,
      male_pct: null,
      female_pct: null
    };
  }
  
  // We need to identify which columns contain which age groups
  // This requires examining the header row
  // For now, let's print the row to see the structure
  if (i < dataStartRow + 5) {
    console.log(`${locality}:`, row.slice(1, 10));
  }
}

console.log(`\n✅ Found ${Object.keys(localityData).length} localities in T9`);

// ============================================
// STEP 2: Extract Nationality Distribution (T15)
// ============================================
console.log('\n\n🔍 STEP 2: Extracting Nationality Distribution (T15)...\n');

const natSheet = workbook.Sheets['T15_pop_nationality_locality'];
if (!natSheet) {
  console.error('❌ Sheet T15_pop_nationality_locality not found!');
  process.exit(1);
}

const natData = XLSX.utils.sheet_to_json(natSheet, { header: 1 });

console.log('First 15 rows of T15 (Nationality):');
for (let i = 0; i < 15; i++) {
  console.log(`Row ${i}:`, natData[i]);
}

// Find 2021 data
let natHeaderRow = -1;
let natDataStartRow = -1;

for (let i = 0; i < 10; i++) {
  const row = natData[i];
  if (row && row.some(cell => cell && cell.toString().includes('2021'))) {
    natHeaderRow = i;
    console.log(`\nFound 2021 header at row ${i}`);
    break;
  }
}

for (let i = natHeaderRow + 1; i < natData.length; i++) {
  const row = natData[i];
  if (row[0] && typeof row[0] === 'string' && 
      !row[0].includes('MALTA') && 
      !row[0].includes('Total') &&
      !row[0].includes('District')) {
    natDataStartRow = i;
    console.log(`Data starts at row ${i}: ${row[0]}`);
    break;
  }
}

console.log('\n📊 Extracting nationality percentages for 2021...');

for (let i = natDataStartRow; i < natData.length && i < natDataStartRow + 5; i++) {
  const row = natData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  
  console.log(`${locality}:`, row.slice(1, 10));
}

// ============================================
// STEP 3: Extract Gender Distribution (T4)
// ============================================
console.log('\n\n🔍 STEP 3: Extracting Gender Distribution (T4)...\n');

const genderSheet = workbook.Sheets['T4_pop_sex_locality'];
const genderData = XLSX.utils.sheet_to_json(genderSheet, { header: 1 });

console.log('Gender data structure (row 7-12):');
for (let i = 7; i < 12; i++) {
  const row = genderData[i];
  const locality = row[0];
  const males2021 = row[7];    // 2021 Males
  const females2021 = row[8];  // 2021 Females
  const total2021 = row[9];    // 2021 Total
  
  if (locality && typeof locality === 'string' && total2021) {
    const malePct = ((males2021 / total2021) * 100).toFixed(1);
    const femalePct = ((females2021 / total2021) * 100).toFixed(1);
    
    console.log(`${locality}: ${malePct}% male, ${femalePct}% female`);
    
    if (localityData[locality]) {
      localityData[locality].male_pct = malePct;
      localityData[locality].female_pct = femalePct;
    }
  }
}

// ============================================
// STEP 4: Summary and Next Steps
// ============================================
console.log('\n\n' + '='.repeat(70));
console.log('EXTRACTION SUMMARY');
console.log('='.repeat(70));

console.log(`\nLocalities found: ${Object.keys(localityData).length}`);

console.log('\n⚠️  IMPORTANT: Manual Column Mapping Required');
console.log('\nThe Excel tables have complex structures with multiple columns.');
console.log('We need to manually identify which columns contain:');
console.log('  - Age groups (0-14, 15-24, 25-44, 45-64, 65+)');
console.log('  - Nationality (Maltese %, Foreign %)');
console.log('\nPlease review the output above to identify the correct columns,');
console.log('then we can create a precise extraction script.');

console.log('\n📋 Next Steps:');
console.log('1. Review table structures above');
console.log('2. Identify correct column indices for each data point');
console.log('3. Create precise extraction script with column mapping');
console.log('4. Cross-check against PDF');
console.log('5. Generate final CSV');
