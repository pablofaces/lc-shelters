/**
 * Extract Household Data from Census 2021 Excel
 * 
 * The Census Excel file should contain household statistics by locality
 */

import XLSX from 'xlsx';

console.log('🏠 Extracting Household Data from Census 2021\n');

const workbook = XLSX.readFile('Preliminary_report_Tables-Census_2021-2.xlsx');

console.log('📋 Available Sheets:');
console.log('='.repeat(70));
workbook.SheetNames.forEach((name, index) => {
  console.log(`${index + 1}. ${name}`);
});

console.log('\n\n🔍 Searching for Household Data...\n');

// Search each sheet for household-related data
workbook.SheetNames.forEach((sheetName, index) => {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  // Check if this sheet contains household data
  const sheetText = JSON.stringify(data.slice(0, 10)).toLowerCase();
  
  if (sheetText.includes('household') || sheetText.includes('dwelling')) {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`✅ FOUND: ${sheetName}`);
    console.log('='.repeat(70));
    
    // Show first 15 rows
    console.log('\nFirst 15 rows:');
    data.slice(0, 15).forEach((row, i) => {
      if (row && row.length > 0) {
        console.log(`Row ${i}:`, row.slice(0, 8));
      }
    });
  }
});

console.log('\n\n' + '='.repeat(70));
console.log('SEARCH COMPLETE');
console.log('='.repeat(70));
console.log('\nLooking for tables with:');
console.log('  - Number of households per locality');
console.log('  - Household size');
console.log('  - Dwelling types');
console.log('  - Persons per household');
