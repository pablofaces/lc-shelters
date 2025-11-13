/**
 * Verify NSO Data Accuracy
 * 
 * Cross-check extracted data against original Census 2021 Excel file
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('🔍 Verifying NSO Data Accuracy\n');

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';
const CSV_FILE = 'nso_complete_demographics_2021.csv';

// Read Excel file
const workbook = XLSX.readFile(EXCEL_FILE);

// Read our CSV
const csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
const csvLines = csvContent.split('\n');
const extractedData = {};

for (let i = 1; i < csvLines.length; i++) {
  if (!csvLines[i].trim()) continue;
  const match = csvLines[i].match(/"([^"]+)",(\d+),([^,]*),([^,]*)/);
  if (match) {
    extractedData[match[1]] = {
      population: parseInt(match[2]),
      density: parseFloat(match[3]) || null,
      age: parseFloat(match[4]) || null
    };
  }
}

console.log(`📊 Loaded ${Object.keys(extractedData).length} localities from CSV\n`);

// Verify Population (Table T4)
console.log('=' .repeat(70));
console.log('VERIFICATION: Population Data (Table T4)');
console.log('='.repeat(70));

const popSheet = workbook.Sheets['T4_pop_sex_locality'];
const popData = XLSX.utils.sheet_to_json(popSheet, { header: 1 });

const testLocalities = [
  'Valletta', 'Birkirkara', 'Il-Mosta', 'Tas-Sliema', 
  'San Ġiljan', 'L-Imdina', 'San Pawl Il-Baħar'
];

let popMatches = 0;
let popTotal = 0;

for (let i = 7; i < popData.length; i++) {
  const row = popData[i];
  const locality = row[0];
  const population2021 = row[8]; // Column 9 = 2021 Total
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('Total') || locality.includes('TOTAL')) continue;
  if (!population2021 || typeof population2021 !== 'number') continue;
  
  popTotal++;
  
  const extracted = extractedData[locality];
  if (extracted) {
    const excelPop = Math.round(population2021);
    const csvPop = extracted.population;
    const match = excelPop === csvPop;
    
    if (testLocalities.includes(locality) || !match) {
      console.log(`${match ? '✅' : '❌'} ${locality}:`);
      console.log(`   Excel: ${excelPop.toLocaleString()}`);
      console.log(`   CSV:   ${csvPop.toLocaleString()}`);
      if (!match) console.log(`   DIFF:  ${csvPop - excelPop}`);
    }
    
    if (match) popMatches++;
  }
}

console.log(`\n📊 Population Accuracy: ${popMatches}/${popTotal} (${(popMatches/popTotal*100).toFixed(1)}%)`);

// Verify Median Age (Table T10)
console.log('\n' + '='.repeat(70));
console.log('VERIFICATION: Median Age Data (Table T10)');
console.log('='.repeat(70));

const ageSheet = workbook.Sheets['T10_average_age_locality'];
const ageData = XLSX.utils.sheet_to_json(ageSheet, { header: 1 });

let ageMatches = 0;
let ageTotal = 0;

for (let i = 5; i < ageData.length; i++) {
  const row = ageData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('Total') || locality.includes('TOTAL')) continue;
  
  // 2021 Total age is in last column
  const age2021 = row[row.length - 1];
  if (!age2021 || typeof age2021 !== 'number') continue;
  
  ageTotal++;
  
  const extracted = extractedData[locality];
  if (extracted && extracted.age) {
    const excelAge = parseFloat(age2021.toFixed(1));
    const csvAge = extracted.age;
    const match = Math.abs(excelAge - csvAge) < 0.2; // Allow 0.2 year difference due to rounding
    
    if (testLocalities.includes(locality) || !match) {
      console.log(`${match ? '✅' : '❌'} ${locality}:`);
      console.log(`   Excel: ${excelAge}`);
      console.log(`   CSV:   ${csvAge}`);
      if (!match) console.log(`   DIFF:  ${(csvAge - excelAge).toFixed(2)}`);
    }
    
    if (match) ageMatches++;
  }
}

console.log(`\n📊 Median Age Accuracy: ${ageMatches}/${ageTotal} (${(ageMatches/ageTotal*100).toFixed(1)}%)`);

// Verify Density (Table T6)
console.log('\n' + '='.repeat(70));
console.log('VERIFICATION: Population Density (Table T6)');
console.log('='.repeat(70));

const densitySheet = workbook.Sheets['T6_pop_density'];
const densityData = XLSX.utils.sheet_to_json(densitySheet, { header: 1 });

let densityMatches = 0;
let densityTotal = 0;

for (let i = 5; i < densityData.length; i++) {
  const row = densityData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('MALTA') || locality.includes('Total')) continue;
  
  // 2021 density is in column 11 (index 10) - "Population per km2"
  const density2021 = row[10];
  if (!density2021 || typeof density2021 !== 'number') continue;
  
  densityTotal++;
  
  const extracted = extractedData[locality];
  if (extracted && extracted.density) {
    const excelDensity = Math.round(density2021);
    const csvDensity = Math.round(extracted.density);
    const match = Math.abs(excelDensity - csvDensity) <= 1; // Allow 1 unit difference due to rounding
    
    if (testLocalities.includes(locality) || !match) {
      console.log(`${match ? '✅' : '❌'} ${locality}:`);
      console.log(`   Excel: ${excelDensity} per km²`);
      console.log(`   CSV:   ${csvDensity} per km²`);
      if (!match) console.log(`   DIFF:  ${csvDensity - excelDensity}`);
    }
    
    if (match) densityMatches++;
  }
}

console.log(`\n📊 Density Accuracy: ${densityMatches}/${densityTotal} (${(densityMatches/densityTotal*100).toFixed(1)}%)`);

// Final Summary
console.log('\n' + '='.repeat(70));
console.log('FINAL VERIFICATION SUMMARY');
console.log('='.repeat(70));

const overallAccuracy = ((popMatches + ageMatches + densityMatches) / (popTotal + ageTotal + densityTotal) * 100).toFixed(1);

console.log(`Population:  ${popMatches}/${popTotal} correct (${(popMatches/popTotal*100).toFixed(1)}%)`);
console.log(`Median Age:  ${ageMatches}/${ageTotal} correct (${(ageMatches/ageTotal*100).toFixed(1)}%)`);
console.log(`Density:     ${densityMatches}/${densityTotal} correct (${(densityMatches/densityTotal*100).toFixed(1)}%)`);
console.log(`\nOVERALL ACCURACY: ${overallAccuracy}%`);

if (parseFloat(overallAccuracy) >= 99.0) {
  console.log('\n✅ DATA VERIFIED - READY FOR PRODUCTION!');
  console.log('All extracted data matches Census 2021 Excel file.');
} else if (parseFloat(overallAccuracy) >= 95.0) {
  console.log('\n⚠️  DATA MOSTLY ACCURATE - Minor discrepancies found');
  console.log('Review differences above before uploading.');
} else {
  console.log('\n❌ DATA VERIFICATION FAILED - Significant errors found');
  console.log('DO NOT upload until errors are resolved.');
}
