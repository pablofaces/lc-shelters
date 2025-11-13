/**
 * Find which localities are causing the discrepancies
 */

import XLSX from 'xlsx';
import fs from 'fs';

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';
const CSV_FILE = 'nso_complete_demographics_2021.csv';

// Read Excel
const workbook = XLSX.readFile(EXCEL_FILE);

// Read CSV
const csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
const csvLines = csvContent.split('\n');
const csvLocalities = new Set();

for (let i = 1; i < csvLines.length; i++) {
  if (!csvLines[i].trim()) continue;
  const match = csvLines[i].match(/"([^"]+)"/);
  if (match) csvLocalities.add(match[1]);
}

console.log(`CSV has ${csvLocalities.size} localities\n`);

// Get localities from each Excel table
const popSheet = workbook.Sheets['T4_pop_sex_locality'];
const popData = XLSX.utils.sheet_to_json(popSheet, { header: 1 });
const popLocalities = new Set();

for (let i = 7; i < popData.length; i++) {
  const locality = popData[i][0];
  if (locality && typeof locality === 'string' && !locality.includes('Total') && !locality.includes('TOTAL') && !locality.includes('District')) {
    if (popData[i][8] && typeof popData[i][8] === 'number') {
      popLocalities.add(locality);
    }
  }
}

console.log(`Table T4 (Population) has ${popLocalities.size} localities\n`);

// Check differences
console.log('Localities in CSV but NOT in T4:');
for (const loc of csvLocalities) {
  if (!popLocalities.has(loc)) {
    console.log(`  - ${loc}`);
  }
}

console.log('\nLocalities in T4 but NOT in CSV:');
for (const loc of popLocalities) {
  if (!csvLocalities.has(loc)) {
    console.log(`  - ${loc}`);
  }
}

// Check age table
const ageSheet = workbook.Sheets['T10_average_age_locality'];
const ageData = XLSX.utils.sheet_to_json(ageSheet, { header: 1 });
const ageLocalities = new Set();

for (let i = 5; i < ageData.length; i++) {
  const locality = ageData[i][0];
  if (locality && typeof locality === 'string' && !locality.includes('Total') && !locality.includes('TOTAL') && !locality.includes('District')) {
    const age = ageData[i][ageData[i].length - 1];
    if (age && typeof age === 'number') {
      ageLocalities.add(locality);
    }
  }
}

console.log(`\n\nTable T10 (Age) has ${ageLocalities.size} localities\n`);

console.log('Localities in CSV but NOT in T10:');
for (const loc of csvLocalities) {
  if (!ageLocalities.has(loc)) {
    console.log(`  - ${loc}`);
  }
}

// Check density table
const densitySheet = workbook.Sheets['T6_pop_density'];
const densityData = XLSX.utils.sheet_to_json(densitySheet, { header: 1 });
const densityLocalities = new Set();

for (let i = 5; i < densityData.length; i++) {
  const locality = densityData[i][0];
  if (locality && typeof locality === 'string' && !locality.includes('MALTA') && !locality.includes('Total') && !locality.includes('District')) {
    const density = densityData[i][10];
    if (density && typeof density === 'number') {
      densityLocalities.add(locality);
    }
  }
}

console.log(`\n\nTable T6 (Density) has ${densityLocalities.size} localities\n`);

console.log('Localities in CSV but NOT in T6:');
for (const loc of csvLocalities) {
  if (!densityLocalities.has(loc)) {
    console.log(`  - ${loc}`);
  }
}

console.log('\n\n' + '='.repeat(70));
console.log('SUMMARY');
console.log('='.repeat(70));
console.log(`CSV: ${csvLocalities.size} localities`);
console.log(`T4 (Population): ${popLocalities.size} localities`);
console.log(`T10 (Age): ${ageLocalities.size} localities`);
console.log(`T6 (Density): ${densityLocalities.size} localities`);

console.log('\nThe discrepancy is because:');
console.log('- Some localities in CSV are DISTRICTS (not individual localities)');
console.log('- Districts appear in some tables but not others');
console.log('- We should ONLY include individual localities, not districts');
