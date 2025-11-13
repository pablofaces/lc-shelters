/**
 * Analyze NSO Hotel Data and Validate Against Airbnb
 * 
 * File: NR-151-2025-All-tables.xlsx
 * Source: NSO Collective Accommodation Establishments Q2/2025
 * 
 * Key validation:
 * - NSO "Other Collective Accommodation" = Short-term rentals
 * - Should align with our Inside Airbnb data
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('📊 Analyzing NSO Hotel & Accommodation Data\n');
console.log('File: NR-151-2025-All-tables.xlsx\n');

// Read the Excel file
const workbook = XLSX.readFile('NR-151-2025-All-tables.xlsx');

console.log('📋 Available Sheets:');
console.log('='.repeat(70));
workbook.SheetNames.forEach((name, index) => {
  console.log(`${index + 1}. ${name}`);
});

console.log('\n\n🔍 Analyzing Each Sheet...\n');

// Analyze each sheet
workbook.SheetNames.forEach((sheetName, index) => {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`SHEET ${index + 1}: ${sheetName}`);
  console.log('='.repeat(70));
  
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  // Show first 20 rows
  console.log('\nFirst 20 rows:');
  data.slice(0, 20).forEach((row, i) => {
    if (row && row.length > 0) {
      console.log(`Row ${i}:`, row.slice(0, 10)); // First 10 columns
    }
  });
  
  // Look for key terms
  const sheetText = JSON.stringify(data).toLowerCase();
  const hasHotel = sheetText.includes('hotel');
  const hasCapacity = sheetText.includes('capacity') || sheetText.includes('beds') || sheetText.includes('rooms');
  const hasOccupancy = sheetText.includes('occupancy');
  const hasOther = sheetText.includes('other') && sheetText.includes('accommodation');
  const hasLocality = sheetText.includes('locality') || sheetText.includes('region');
  
  console.log('\n📌 Key Terms Found:');
  if (hasHotel) console.log('  ✅ Hotels mentioned');
  if (hasCapacity) console.log('  ✅ Capacity/Beds/Rooms data');
  if (hasOccupancy) console.log('  ✅ Occupancy data');
  if (hasOther) console.log('  ✅ Other Collective Accommodation (STR)');
  if (hasLocality) console.log('  ✅ Locality/Region breakdown');
  
  if (!hasHotel && !hasCapacity && !hasOccupancy && !hasOther) {
    console.log('  ℹ️  Metadata or summary sheet');
  }
});

console.log('\n\n' + '='.repeat(70));
console.log('ANALYSIS COMPLETE');
console.log('='.repeat(70));
console.log('\nNext: Identify the correct tables for:');
console.log('1. Hotel capacity by locality/region');
console.log('2. Other Collective Accommodation (STR) capacity');
console.log('3. Occupancy rates');
console.log('4. Guest nights (validation)');
console.log('\nThen: Cross-validate NSO STR data with our Airbnb data');
