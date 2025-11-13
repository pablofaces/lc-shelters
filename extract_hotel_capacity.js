/**
 * Extract Hotel Capacity from NSO Excel
 * File: NR-151-2025-All-tables.xlsx
 * Table 4: Number of establishments, bedrooms, and bed-places
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('🏨 Extracting Hotel Capacity from NSO Data\n');

const workbook = XLSX.readFile('NR-151-2025-All-tables.xlsx');

console.log('📋 Available Tables:');
workbook.SheetNames.forEach((name, i) => {
  console.log(`  ${i + 1}. ${name}`);
});

// Table 4 should have capacity data
console.log('\n\n📊 Analyzing Table 4: Capacity Data\n');
console.log('='.repeat(70));

const table4 = workbook.Sheets['Table 4'];
const data = XLSX.utils.sheet_to_json(table4, { header: 1 });

console.log('First 30 rows of Table 4:\n');
data.slice(0, 30).forEach((row, i) => {
  if (row && row.length > 0) {
    console.log(`Row ${i}:`, row.slice(0, 8));
  }
});

console.log('\n\n' + '='.repeat(70));
console.log('LOOKING FOR:');
console.log('='.repeat(70));
console.log('- Number of hotel establishments');
console.log('- Number of bedrooms/rooms');
console.log('- Number of bed-places (capacity)');
console.log('- By region or locality (if available)');
console.log('- Q2/2025 data (April-June)');

// Try to identify the structure
console.log('\n\nAnalyzing data structure...\n');

// Look for capacity-related keywords
let capacityRows = [];
data.forEach((row, idx) => {
  if (row && row.length > 0) {
    const rowText = row.join(' ').toLowerCase();
    if (rowText.includes('bed') || rowText.includes('room') || rowText.includes('establishment')) {
      capacityRows.push({ index: idx, row: row });
    }
  }
});

console.log(`Found ${capacityRows.length} rows with capacity-related data\n`);

if (capacityRows.length > 0) {
  console.log('Sample capacity rows:');
  capacityRows.slice(0, 10).forEach(item => {
    console.log(`  Row ${item.index}:`, item.row.slice(0, 6));
  });
}

console.log('\n\n' + '='.repeat(70));
console.log('NEXT STEPS');
console.log('='.repeat(70));
console.log('\n1. Identify the correct rows for hotel capacity');
console.log('2. Extract Q2/2025 data (April-June average)');
console.log('3. Determine if data is by region or Malta total');
console.log('4. Calculate total hotel capacity');
console.log('5. Distribute to localities (if only regional data available)');
