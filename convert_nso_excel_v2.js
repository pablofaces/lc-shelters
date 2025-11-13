/**
 * NSO Excel to CSV Converter - Version 2
 * 
 * Specifically targets Census 2021 locality data tables
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('Reading Census 2021 Excel file...\n');
const workbook = XLSX.readFile('Preliminary_report_Tables-Census_2021-2.xlsx');

// Target the population by locality sheet (most complete data)
const targetSheets = [
  'T4_pop_sex_locality',  // Population by sex and locality 2021
  'T10_average_age_locality', // Average age by locality
  'T6_pop_density' // Population density
];

const localityData = new Map();

// Process T4 - Population by sex and locality (2021 data)
console.log('Processing T4_pop_sex_locality (Population 2021)...');
const t4Sheet = workbook.Sheets['T4_pop_sex_locality'];
const t4Data = XLSX.utils.sheet_to_json(t4Sheet, { header: 1, defval: '' });

// Find the 2021 columns (should be near the end)
// Structure: Locality | 2005 data | 2011 data | 2021 data
// We want row with actual locality names (starts after "Malta" and "Gozo and Comino")

let startRow = -1;
for (let i = 0; i < t4Data.length; i++) {
  const row = t4Data[i];
  const firstCell = String(row[0] || '').trim();
  
  // Skip headers and summary rows
  if (firstCell && 
      firstCell !== 'MALTA' && 
      firstCell !== 'Malta' && 
      firstCell !== 'Gozo and Comino' &&
      !firstCell.includes('TABLE') &&
      !firstCell.includes('2005') &&
      !firstCell.includes('2011') &&
      !firstCell.includes('2021') &&
      !firstCell.includes('Males') &&
      !firstCell.includes('Females') &&
      !firstCell.includes('Total') &&
      !firstCell.includes('Number') &&
      !firstCell.includes('%')) {
    startRow = i;
    break;
  }
}

console.log(`Found locality data starting at row ${startRow}`);
console.log('Sample localities:');

// Extract locality data (2021 is in the last columns)
for (let i = startRow; i < t4Data.length && i < startRow + 70; i++) {
  const row = t4Data[i];
  const locality = String(row[0] || '').trim();
  
  if (!locality || locality === 'MALTA' || locality === 'Malta' || locality === 'Gozo and Comino') {
    continue;
  }
  
  // 2021 data is typically in the last 3 columns (Males, Females, Total)
  // We want the Total column
  const population = row[row.length - 1] || row[row.length - 3] || '';
  
  if (locality && population) {
    if (i < startRow + 10) {
      console.log(`  - ${locality}: ${population}`);
    }
    
    localityData.set(locality, {
      population: population,
      data_year: 2021
    });
  }
}

console.log(`\nFound ${localityData.size} localities with population data\n`);

// Process T10 - Average age
console.log('Processing T10_average_age_locality (Average Age)...');
const t10Sheet = workbook.Sheets['T10_average_age_locality'];
const t10Data = XLSX.utils.sheet_to_json(t10Sheet, { header: 1, defval: '' });

// Find locality rows
startRow = -1;
for (let i = 0; i < t10Data.length; i++) {
  const row = t10Data[i];
  const firstCell = String(row[0] || '').trim();
  
  if (firstCell && 
      firstCell !== 'MALTA' && 
      firstCell !== 'Malta' && 
      firstCell !== 'Gozo and Comino' &&
      !firstCell.includes('TABLE') &&
      !firstCell.includes('2011') &&
      !firstCell.includes('2021')) {
    startRow = i;
    break;
  }
}

for (let i = startRow; i < t10Data.length && i < startRow + 70; i++) {
  const row = t10Data[i];
  const locality = String(row[0] || '').trim();
  
  if (!locality || locality === 'MALTA' || locality === 'Malta' || locality === 'Gozo and Comino') {
    continue;
  }
  
  // 2021 average age is in the last column
  const avgAge = row[row.length - 1];
  
  if (locality && avgAge && localityData.has(locality)) {
    localityData.get(locality).median_age = Math.round(avgAge);
  }
}

console.log(`Updated ${localityData.size} localities with age data\n`);

// Create CSV
console.log('Creating CSV output...');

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

// Sort localities alphabetically
const sortedLocalities = Array.from(localityData.entries()).sort((a, b) => 
  a[0].localeCompare(b[0])
);

sortedLocalities.forEach(([locality, data]) => {
  const row = [
    locality,
    data.population || '',
    '', // population_density
    data.median_age || '',
    '', // households
    '', // median_income
    '', // employment_rate
    '', // business_count
    '', // retail_establishments
    '', // commercial_establishments
    '', // annual_tourists
    '', // hotel_capacity
    '', // tourism_intensity_score
    '', // daily_commuters
    '', // public_transport_usage
    data.data_year || '2021',
    'Census 2021 - NSO Malta'
  ];
  
  csvRows.push(row.map(v => `"${v}"`).join(','));
});

const csvContent = csvRows.join('\n');
fs.writeFileSync('nso_census_2021.csv', csvContent);

console.log(`\n✓ CSV file created: nso_census_2021.csv`);
console.log(`✓ ${localityData.size} localities exported`);
console.log('\nSample data:');
sortedLocalities.slice(0, 5).forEach(([locality, data]) => {
  console.log(`  ${locality}: Pop ${data.population}, Age ${data.median_age || 'N/A'}`);
});

console.log('\nNext steps:');
console.log('1. Review nso_census_2021.csv');
console.log('2. Upload to Settings → Data Management → NSO Statistics');
console.log('3. See confidence scores improve!');
