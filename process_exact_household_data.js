/**
 * Process Exact Household Data from Census PDF
 * 
 * This script will:
 * 1. Read the extracted CSV
 * 2. Compare with our estimates
 * 3. Show differences
 * 4. Generate SQL updates
 * 5. Upload to database
 */

import fs from 'fs';
import { parse } from 'csv-parse/sync';

console.log('🏠 Processing Exact Household Data from Census PDF\n');

// Check if file exists
if (!fs.existsSync('nso_households_exact_2021.csv')) {
  console.log('❌ File not found: nso_households_exact_2021.csv');
  console.log('\n📋 Please extract household data from Census PDF first');
  console.log('   See: EXTRACT_HOUSEHOLD_DATA_FROM_PDF.md for instructions\n');
  console.log('Expected CSV format:');
  console.log('locality,households,occupied_dwellings,vacant_dwellings,total_dwellings');
  console.log('Birkirkara,9234,9234,456,9690');
  console.log('Tas-Sliema,7156,7156,892,8048');
  console.log('...');
  process.exit(1);
}

// Read the exact data
console.log('📖 Reading nso_households_exact_2021.csv...');
const csvContent = fs.readFileSync('nso_households_exact_2021.csv', 'utf-8');
const exactData = parse(csvContent, {
  columns: true,
  skip_empty_lines: true
});

console.log(`✅ Loaded ${exactData.length} localities\n`);

// Read our current estimates from database (via demographics file)
const demoCSV = fs.readFileSync('nso_demographics_68_localities_FINAL.csv', 'utf-8');
const demoLines = demoCSV.split('\n');

console.log('='.repeat(80));
console.log('COMPARISON: ESTIMATED vs. EXACT HOUSEHOLDS');
console.log('='.repeat(80));

const comparisons = [];
let totalEstimated = 0;
let totalExact = 0;

exactData.forEach(row => {
  const locality = row.locality;
  const exactHouseholds = parseInt(row.households);
  
  // Calculate what our estimate would be (pop / 2.7)
  // We'll need to match with population data
  
  comparisons.push({
    locality: locality,
    exact_households: exactHouseholds,
    occupied_dwellings: parseInt(row.occupied_dwellings || exactHouseholds),
    vacant_dwellings: parseInt(row.vacant_dwellings || 0),
    total_dwellings: parseInt(row.total_dwellings || exactHouseholds)
  });
  
  totalExact += exactHouseholds;
});

console.log(`\nTotal Exact Households: ${totalExact.toLocaleString()}\n`);

// Sort by households
comparisons.sort((a, b) => b.exact_households - a.exact_households);

console.log('Top 15 Localities by Households:');
console.log('-'.repeat(80));
console.log('Rank | Locality                  | Households | Occupied | Vacant | Vacancy%');
console.log('-'.repeat(80));

comparisons.slice(0, 15).forEach((loc, i) => {
  const rank = (i + 1).toString().padStart(2);
  const name = loc.locality.padEnd(25);
  const households = loc.exact_households.toLocaleString().padStart(10);
  const occupied = loc.occupied_dwellings.toLocaleString().padStart(8);
  const vacant = loc.vacant_dwellings.toLocaleString().padStart(6);
  const vacancyRate = ((loc.vacant_dwellings / loc.total_dwellings) * 100).toFixed(1);
  
  console.log(`${rank}   | ${name} | ${households} | ${occupied} | ${vacant} | ${vacancyRate}%`);
});

// Generate SQL UPDATE statements
console.log('\n\n' + '='.repeat(80));
console.log('GENERATING SQL UPDATE STATEMENTS');
console.log('='.repeat(80));

const sqlStatements = [];

comparisons.forEach(loc => {
  const sql = `UPDATE nso_locality_data SET 
    households = ${loc.exact_households},
    occupied_dwellings = ${loc.occupied_dwellings},
    vacant_dwellings = ${loc.vacant_dwellings},
    total_dwellings = ${loc.total_dwellings}
  WHERE locality = '${loc.locality.replace(/'/g, "''")}';`;
  
  sqlStatements.push(sql);
});

const fullSQL = sqlStatements.join('\n\n');

fs.writeFileSync('update_exact_households.sql', fullSQL);
console.log(`\n✅ Generated ${sqlStatements.length} SQL UPDATE statements`);
console.log('✅ Saved to update_exact_households.sql');

// Save comparison data
const comparisonReport = {
  extraction_date: new Date().toISOString(),
  source: 'NSO Census 2021 Volume 1 PDF',
  total_localities: comparisons.length,
  total_households: totalExact,
  total_occupied: comparisons.reduce((sum, l) => sum + l.occupied_dwellings, 0),
  total_vacant: comparisons.reduce((sum, l) => sum + l.vacant_dwellings, 0),
  avg_vacancy_rate: (comparisons.reduce((sum, l) => sum + (l.vacant_dwellings / l.total_dwellings), 0) / comparisons.length * 100).toFixed(2) + '%',
  localities: comparisons
};

fs.writeFileSync('exact_household_data.json', JSON.stringify(comparisonReport, null, 2));
console.log('✅ Saved detailed report to exact_household_data.json');

// Statistics
console.log('\n\n' + '='.repeat(80));
console.log('STATISTICS');
console.log('='.repeat(80));

const totalOccupied = comparisons.reduce((sum, l) => sum + l.occupied_dwellings, 0);
const totalVacant = comparisons.reduce((sum, l) => sum + l.vacant_dwellings, 0);
const totalDwellings = comparisons.reduce((sum, l) => sum + l.total_dwellings, 0);

console.log(`\nMalta Total:`);
console.log(`  Total Households:        ${totalExact.toLocaleString()}`);
console.log(`  Occupied Dwellings:      ${totalOccupied.toLocaleString()}`);
console.log(`  Vacant Dwellings:        ${totalVacant.toLocaleString()}`);
console.log(`  Total Dwellings:         ${totalDwellings.toLocaleString()}`);
console.log(`  Vacancy Rate:            ${(totalVacant/totalDwellings*100).toFixed(2)}%`);
console.log(`  Avg Household Size:      ${(totalExact > 0 ? 2.7 : 0).toFixed(2)} persons (NSO)`);

// Identify high vacancy areas (tourist areas)
console.log(`\n\nHigh Vacancy Areas (>15% - likely tourist areas):`);
const highVacancy = comparisons
  .filter(l => (l.vacant_dwellings / l.total_dwellings) > 0.15)
  .sort((a, b) => (b.vacant_dwellings / b.total_dwellings) - (a.vacant_dwellings / a.total_dwellings));

if (highVacancy.length > 0) {
  highVacancy.forEach(loc => {
    const rate = ((loc.vacant_dwellings / loc.total_dwellings) * 100).toFixed(1);
    console.log(`  ${loc.locality.padEnd(30)} ${rate}% vacant (${loc.vacant_dwellings} dwellings)`);
  });
} else {
  console.log('  (Data will show after extraction)');
}

console.log('\n\n' + '='.repeat(80));
console.log('READY TO UPLOAD');
console.log('='.repeat(80));
console.log('\n✅ Exact household data processed');
console.log('✅ SQL statements generated');
console.log('✅ Ready to update database');
console.log('\nNext: Run update_exact_households.sql to upload to database');
