/**
 * Manual Census Data Extraction Helper
 * 
 * This script helps you identify the exact structure of the Census Excel file
 * so we can extract the ACTUAL population data correctly.
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('📊 Census Data Extraction Helper\n');
console.log('Reading Excel file...\n');

const workbook = XLSX.readFile('Preliminary_report_Tables-Census_2021-2.xlsx');

// Focus on the most important sheet: T4_pop_sex_locality
const sheetName = 'T4_pop_sex_locality';
console.log(`Analyzing sheet: ${sheetName}\n`);

const sheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

console.log('='.repeat(80));
console.log('FULL SHEET STRUCTURE - First 20 rows');
console.log('='.repeat(80));

// Display first 20 rows with ALL columns
for (let i = 0; i < Math.min(20, data.length); i++) {
  const row = data[i];
  console.log(`\nRow ${i}:`);
  
  // Show each column
  for (let j = 0; j < Math.min(15, row.length); j++) {
    const value = row[j];
    if (value !== '' && value !== null && value !== undefined) {
      console.log(`  Col ${j}: ${value}`);
    }
  }
}

console.log('\n' + '='.repeat(80));
console.log('LOOKING FOR 2021 POPULATION DATA');
console.log('='.repeat(80));

// Try to find the pattern
let headerRow = -1;
let localityCol = -1;
let pop2021Col = -1;

// Scan for header row with "2021"
for (let i = 0; i < Math.min(10, data.length); i++) {
  const row = data[i];
  for (let j = 0; j < row.length; j++) {
    const cell = String(row[j]).toLowerCase();
    if (cell.includes('2021')) {
      console.log(`\nFound "2021" at Row ${i}, Col ${j}: "${row[j]}"`);
      console.log(`Full row ${i}:`, row.slice(0, 15));
    }
  }
}

console.log('\n' + '='.repeat(80));
console.log('SAMPLE DATA ROWS (Rows 5-15)');
console.log('='.repeat(80));

for (let i = 5; i < Math.min(15, data.length); i++) {
  const row = data[i];
  const firstCell = String(row[0] || '').trim();
  
  if (firstCell && firstCell.length > 2) {
    console.log(`\nRow ${i}: ${firstCell}`);
    console.log(`  Full row:`, row.slice(0, 10));
  }
}

console.log('\n' + '='.repeat(80));
console.log('INSTRUCTIONS');
console.log('='.repeat(80));
console.log(`
Based on the output above:

1. Find the row that contains column headers (look for "2021", "Males", "Females", "Total")
2. Note the row number (e.g., Row 3)
3. Find which column has "Total" for 2021 population
4. Note the column number (e.g., Col 9)
5. Find where actual locality data starts (after headers)
6. Note the starting row (e.g., Row 8)

Then tell me:
- Header row: ?
- 2021 Total population column: ?
- Data starts at row: ?

I'll create a proper extraction script with these values!
`);

// Also try to auto-detect
console.log('\n' + '='.repeat(80));
console.log('AUTO-DETECTION ATTEMPT');
console.log('='.repeat(80));

// Look for a row with "Total" in multiple columns (likely the header)
for (let i = 0; i < Math.min(15, data.length); i++) {
  const row = data[i];
  const totalCount = row.filter(cell => 
    String(cell).toLowerCase().includes('total')
  ).length;
  
  if (totalCount >= 2) {
    console.log(`\nRow ${i} has ${totalCount} "Total" columns - likely a header row`);
    console.log('Columns:', row.slice(0, 15));
  }
}

// Look for rows with numeric values that could be population
console.log('\n\nLooking for rows with large numbers (population):');
for (let i = 5; i < Math.min(25, data.length); i++) {
  const row = data[i];
  const firstCell = String(row[0] || '').trim();
  
  // Find cells with numbers > 1000 (likely population)
  const largNumbers = [];
  for (let j = 1; j < Math.min(15, row.length); j++) {
    const val = row[j];
    if (typeof val === 'number' && val > 1000) {
      largNumbers.push({ col: j, value: val });
    }
  }
  
  if (largNumbers.length > 0 && firstCell.length > 2) {
    console.log(`\nRow ${i}: ${firstCell}`);
    console.log('  Large numbers found:', largNumbers);
  }
}
