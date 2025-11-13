/**
 * NSO Excel to CSV Converter
 * 
 * Converts NSO Malta Census 2021 Excel file to the required CSV format
 * for importing into the system.
 * 
 * Usage:
 * 1. Install dependencies: npm install xlsx
 * 2. Place Preliminary_report_Tables-Census_2021-2.xlsx in project root
 * 3. Run: node convert_nso_excel.js
 * 4. Output: nso_data_converted.csv
 */

import XLSX from 'xlsx';
import fs from 'fs';

// Read the Excel file
console.log('Reading Excel file...');
const workbook = XLSX.readFile('Preliminary_report_Tables-Census_2021-2.xlsx');

console.log('Available sheets:', workbook.SheetNames);
console.log('');

// Function to extract locality data from a sheet
function extractLocalityData(sheetName) {
  console.log(`Processing sheet: ${sheetName}`);
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  // Display first few rows to understand structure
  console.log('First 5 rows:');
  data.slice(0, 5).forEach((row, idx) => {
    console.log(`Row ${idx}:`, row);
  });
  console.log('');
  
  return data;
}

// Process all sheets
const allSheetsData = {};
workbook.SheetNames.forEach(sheetName => {
  allSheetsData[sheetName] = extractLocalityData(sheetName);
});

// Create mapping structure
const localityMap = new Map();

// Function to find and extract locality data
function findLocalityColumn(data) {
  // Look for common locality indicators
  const localityKeywords = ['locality', 'local council', 'district', 'region', 'area'];
  
  for (let i = 0; i < Math.min(10, data.length); i++) {
    const row = data[i];
    for (let j = 0; j < row.length; j++) {
      const cell = String(row[j]).toLowerCase();
      if (localityKeywords.some(keyword => cell.includes(keyword))) {
        console.log(`Found locality column at row ${i}, col ${j}: "${row[j]}"`);
        return { headerRow: i, localityCol: j };
      }
    }
  }
  return null;
}

// Process each sheet to extract locality data
console.log('='.repeat(60));
console.log('ANALYZING SHEETS FOR LOCALITY DATA');
console.log('='.repeat(60));

workbook.SheetNames.forEach(sheetName => {
  const data = allSheetsData[sheetName];
  const localityInfo = findLocalityColumn(data);
  
  if (localityInfo) {
    console.log(`\n✓ Sheet "${sheetName}" contains locality data`);
    console.log(`  Header row: ${localityInfo.headerRow}`);
    console.log(`  Locality column: ${localityInfo.localityCol}`);
    
    // Extract headers
    const headers = data[localityInfo.headerRow];
    console.log(`  Columns:`, headers);
    
    // Extract data rows (skip header)
    const dataRows = data.slice(localityInfo.headerRow + 1);
    console.log(`  Data rows: ${dataRows.length}`);
    
    // Sample first few localities
    console.log(`  Sample localities:`);
    dataRows.slice(0, 5).forEach(row => {
      const locality = row[localityInfo.localityCol];
      if (locality && String(locality).trim()) {
        console.log(`    - ${locality}`);
        
        // Store in map
        if (!localityMap.has(locality)) {
          localityMap.set(locality, {});
        }
        
        // Store all data for this locality
        headers.forEach((header, idx) => {
          if (header && row[idx] !== undefined) {
            localityMap.get(locality)[header] = row[idx];
          }
        });
      }
    });
  } else {
    console.log(`\n✗ Sheet "${sheetName}" - no locality data found`);
  }
});

console.log('\n' + '='.repeat(60));
console.log(`FOUND ${localityMap.size} LOCALITIES`);
console.log('='.repeat(60));

// Display all found localities
console.log('\nLocalities found:');
Array.from(localityMap.keys()).forEach(locality => {
  console.log(`  - ${locality}`);
});

// Create CSV output
console.log('\n' + '='.repeat(60));
console.log('CREATING CSV OUTPUT');
console.log('='.repeat(60));

const csvHeaders = [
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
];

const csvRows = [csvHeaders.join(',')];

// Map NSO data to our template
localityMap.forEach((data, locality) => {
  const row = [
    locality,
    data['Population'] || data['Total'] || '',
    '', // population_density - calculate if area available
    '', // median_age - extract if available
    data['Households'] || data['Private households'] || '',
    '', // median_income - not in census
    '', // employment_rate - may be in separate sheet
    '', // business_count - not in census
    '', // retail_establishments - not in census
    '', // commercial_establishments - not in census
    '', // annual_tourists - not in census
    '', // hotel_capacity - not in census
    '', // tourism_intensity_score - not in census
    '', // daily_commuters - not in census
    '', // public_transport_usage - not in census
    '2021', // data_year
    'Census 2021 data'
  ];
  
  csvRows.push(row.join(','));
});

// Write CSV file
const csvContent = csvRows.join('\n');
fs.writeFileSync('nso_data_converted.csv', csvContent);

console.log('\n✓ CSV file created: nso_data_converted.csv');
console.log(`✓ ${localityMap.size} localities exported`);
console.log('\nNext steps:');
console.log('1. Review nso_data_converted.csv');
console.log('2. Fill in missing fields if needed');
console.log('3. Upload to Settings → Data Management → NSO Statistics');
