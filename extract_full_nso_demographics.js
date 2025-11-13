/**
 * Extract Complete NSO Demographics from Census 2021
 * 
 * This script extracts ALL demographic data from the Census 2021 Excel file:
 * - Population (already have, but verify)
 * - Median Age (Table T10_average_age_locality)
 * - Households (need to find correct table)
 * - Area (for population density calculation)
 * - Employment data (if available)
 * - Income data (if available)
 * 
 * Output: nso_demographics_complete.csv
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('📊 Extracting Complete NSO Demographics from Census 2021\n');

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';

// Read the Excel file
console.log(`Reading ${EXCEL_FILE}...`);
const workbook = XLSX.readFile(EXCEL_FILE);

console.log('\n📋 Available Sheets:');
workbook.SheetNames.forEach((name, index) => {
  console.log(`  ${index + 1}. ${name}`);
});

// Initialize data structure
const localityData = {};

// ============================================
// STEP 1: Extract Population (T4 - verify)
// ============================================
console.log('\n\n🔍 STEP 1: Extracting Population Data (T4_pop_sex_locality)...');

const popSheet = workbook.Sheets['T4_pop_sex_locality'];
if (!popSheet) {
  console.error('❌ Sheet T4_pop_sex_locality not found!');
  process.exit(1);
}

const popData = XLSX.utils.sheet_to_json(popSheet, { header: 1 });

// Find the 2021 Total column (should be column 9, index 8)
// Data starts at row 8 (index 7)
console.log('First few rows of population data:');
for (let i = 0; i < 10; i++) {
  console.log(`Row ${i}:`, popData[i]);
}

// Extract population data (starting from row 8)
for (let i = 7; i < popData.length; i++) {
  const row = popData[i];
  const locality = row[0];
  const population2021 = row[8]; // Column 9 (index 8) = 2021 Total
  
  // Skip if not a valid locality
  if (!locality || typeof locality !== 'string' || locality.includes('Total') || locality.includes('TOTAL')) {
    continue;
  }
  
  // Skip if no population data
  if (!population2021 || typeof population2021 !== 'number') {
    continue;
  }
  
  localityData[locality] = {
    locality: locality,
    population: Math.round(population2021),
    median_age: null,
    households: null,
    area_km2: null,
    population_density: null,
    employment_rate: null,
    median_income: null
  };
}

console.log(`✅ Extracted population for ${Object.keys(localityData).length} localities`);

// ============================================
// STEP 2: Extract Median Age (T10)
// ============================================
console.log('\n\n🔍 STEP 2: Extracting Median Age (T10_average_age_locality)...');

const ageSheet = workbook.Sheets['T10_average_age_locality'];
if (!ageSheet) {
  console.log('⚠️  Sheet T10_average_age_locality not found, skipping median age');
} else {
  const ageData = XLSX.utils.sheet_to_json(ageSheet, { header: 1 });
  
  console.log('First few rows of age data:');
  for (let i = 0; i < 10; i++) {
    console.log(`Row ${i}:`, ageData[i]);
  }
  
  // Find the correct column for 2021 average age
  // Usually in the last columns
  for (let i = 5; i < ageData.length; i++) {
    const row = ageData[i];
    const locality = row[0];
    
    if (!locality || typeof locality !== 'string') continue;
    
    // Try to find matching locality
    if (localityData[locality]) {
      // Look for age value in the row (usually last few columns)
      // Try columns in reverse order
      for (let col = row.length - 1; col >= 1; col--) {
        const value = row[col];
        if (typeof value === 'number' && value > 0 && value < 100) {
          localityData[locality].median_age = value;
          break;
        }
      }
    }
  }
  
  const withAge = Object.values(localityData).filter(d => d.median_age !== null).length;
  console.log(`✅ Extracted median age for ${withAge} localities`);
}

// ============================================
// STEP 3: Look for Households Data
// ============================================
console.log('\n\n🔍 STEP 3: Searching for Households Data...');

// Common table names for households
const householdSheetNames = [
  'T5_households',
  'T5_households_locality',
  'households',
  'T6_households',
  'household_size'
];

let householdsFound = false;
for (const sheetName of householdSheetNames) {
  const sheet = workbook.Sheets[sheetName];
  if (sheet) {
    console.log(`✅ Found sheet: ${sheetName}`);
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    
    console.log('First few rows:');
    for (let i = 0; i < 10; i++) {
      console.log(`Row ${i}:`, data[i]);
    }
    
    // Try to extract households
    for (let i = 5; i < data.length; i++) {
      const row = data[i];
      const locality = row[0];
      
      if (!locality || typeof locality !== 'string') continue;
      
      if (localityData[locality]) {
        // Look for household count (usually a large number)
        for (let col = 1; col < row.length; col++) {
          const value = row[col];
          if (typeof value === 'number' && value > 100 && value < 50000) {
            localityData[locality].households = Math.round(value);
            break;
          }
        }
      }
    }
    
    householdsFound = true;
    break;
  }
}

if (!householdsFound) {
  console.log('⚠️  No household data sheet found');
  console.log('Available sheets:', workbook.SheetNames.join(', '));
}

const withHouseholds = Object.values(localityData).filter(d => d.households !== null).length;
console.log(`✅ Extracted households for ${withHouseholds} localities`);

// ============================================
// STEP 4: Calculate Population Density
// ============================================
console.log('\n\n🔍 STEP 4: Looking for Area Data (for density calculation)...');

// Area data might be in a separate sheet or we might need to use external data
const areaSheetNames = [
  'area',
  'locality_area',
  'T1_area',
  'geography'
];

let areaFound = false;
for (const sheetName of areaSheetNames) {
  const sheet = workbook.Sheets[sheetName];
  if (sheet) {
    console.log(`✅ Found sheet: ${sheetName}`);
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    
    console.log('First few rows:');
    for (let i = 0; i < 10; i++) {
      console.log(`Row ${i}:`, data[i]);
    }
    
    areaFound = true;
    break;
  }
}

if (!areaFound) {
  console.log('⚠️  No area data found in Excel file');
  console.log('Will need to add area data manually or from external source');
}

// ============================================
// STEP 5: Merge with Existing Tourism/Business Data
// ============================================
console.log('\n\n🔍 STEP 5: Merging with existing tourism/business estimates...');

// Read existing CSV if it exists
let existingData = {};
if (fs.existsSync('nso_census_2021_ACTUAL.csv')) {
  const existingCSV = fs.readFileSync('nso_census_2021_ACTUAL.csv', 'utf-8');
  const lines = existingCSV.split('\n');
  
  for (let i = 1; i < lines.length; i++) {
    const match = lines[i].match(/"([^"]+)","(\d+)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"/);
    if (match) {
      const locality = match[1];
      existingData[locality] = {
        annual_tourists: match[11] || '',
        business_count: match[9] || '',
        tourism_intensity_score: match[13] || ''
      };
    }
  }
  
  console.log(`✅ Loaded existing data for ${Object.keys(existingData).length} localities`);
}

// ============================================
// STEP 6: Generate Complete CSV
// ============================================
console.log('\n\n📝 Generating complete CSV file...');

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

// Sort localities alphabetically
const sortedLocalities = Object.keys(localityData).sort();

for (const locality of sortedLocalities) {
  const data = localityData[locality];
  const existing = existingData[locality] || {};
  
  // Calculate population density if we have area
  const density = data.area_km2 ? (data.population / data.area_km2).toFixed(2) : '';
  
  const row = [
    `"${locality}"`,
    data.population || '',
    density || '',
    data.median_age || '',
    data.households || '',
    data.median_income || '',
    data.employment_rate || '',
    existing.business_count || '',
    '', // retail_establishments
    '', // commercial_establishments
    existing.annual_tourists || '',
    '', // hotel_capacity
    existing.tourism_intensity_score || '',
    '', // daily_commuters
    '', // public_transport_usage
    '2021',
    '"Census 2021 - Official NSO Data"'
  ];
  
  csvRows.push(row.join(','));
}

const csvContent = csvRows.join('\n');
fs.writeFileSync('nso_demographics_complete.csv', csvContent);

console.log(`\n✅ Generated nso_demographics_complete.csv with ${sortedLocalities.length} localities`);

// ============================================
// STEP 7: Summary Report
// ============================================
console.log('\n\n' + '='.repeat(70));
console.log('📊 DATA EXTRACTION SUMMARY');
console.log('='.repeat(70));

const stats = {
  total: Object.keys(localityData).length,
  withPopulation: Object.values(localityData).filter(d => d.population).length,
  withAge: Object.values(localityData).filter(d => d.median_age !== null).length,
  withHouseholds: Object.values(localityData).filter(d => d.households !== null).length,
  withDensity: Object.values(localityData).filter(d => d.population_density !== null).length
};

console.log(`Total Localities: ${stats.total}`);
console.log(`With Population: ${stats.withPopulation} (${(stats.withPopulation/stats.total*100).toFixed(1)}%)`);
console.log(`With Median Age: ${stats.withAge} (${(stats.withAge/stats.total*100).toFixed(1)}%)`);
console.log(`With Households: ${stats.withHouseholds} (${(stats.withHouseholds/stats.total*100).toFixed(1)}%)`);
console.log(`With Density: ${stats.withDensity} (${(stats.withDensity/stats.total*100).toFixed(1)}%)`);

console.log('\n📋 Sample Data (first 5 localities):');
console.log('-'.repeat(70));
sortedLocalities.slice(0, 5).forEach(locality => {
  const d = localityData[locality];
  console.log(`${locality}:`);
  console.log(`  Population: ${d.population || 'N/A'}`);
  console.log(`  Median Age: ${d.median_age || 'N/A'}`);
  console.log(`  Households: ${d.households || 'N/A'}`);
  console.log(`  Density: ${d.population_density || 'N/A'}`);
});

console.log('\n' + '='.repeat(70));
console.log('✅ EXTRACTION COMPLETE!');
console.log('='.repeat(70));
console.log('\nNext steps:');
console.log('1. Review nso_demographics_complete.csv');
console.log('2. If area data is missing, we need to find it from NSO or other sources');
console.log('3. Upload the complete CSV to the system');
console.log('4. Verify data accuracy');
