/**
 * Create Complete NSO CSV with all extracted data
 * 
 * Merges:
 * - Population (from previous extraction)
 * - Median Age (from T10)
 * - Population Density (from T6)
 * - Tourism/Business estimates (from existing CSV)
 */

import fs from 'fs';

console.log('📊 Creating Complete NSO Demographics CSV\n');

// Read the demographics CSV we just created
const demographicsCSV = fs.readFileSync('nso_demographics_complete.csv', 'utf-8');
const lines = demographicsCSV.split('\n');

// Read density data
const densityData = JSON.parse(fs.readFileSync('density_data.json', 'utf-8'));

// Parse existing demographics
const localityData = {};
for (let i = 1; i < lines.length; i++) {
  if (!lines[i].trim()) continue;
  
  const match = lines[i].match(/"([^"]+)",(\d+),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),"([^"]*)"/);
  if (match) {
    const locality = match[1];
    localityData[locality] = {
      locality: locality,
      population: match[2],
      population_density: match[3],
      median_age: match[4],
      households: match[5],
      median_income: match[6],
      employment_rate: match[7],
      business_count: match[8],
      retail_establishments: match[9],
      commercial_establishments: match[10],
      annual_tourists: match[11],
      hotel_capacity: match[12],
      tourism_intensity_score: match[13],
      daily_commuters: match[14],
      public_transport_usage: match[15],
      data_year: match[16],
      notes: match[17]
    };
  }
}

console.log(`✅ Loaded ${Object.keys(localityData).length} localities from demographics CSV`);

// Merge density data
let densityMatches = 0;
for (const [locality, density] of Object.entries(densityData)) {
  if (localityData[locality]) {
    localityData[locality].population_density = density.toFixed(2);
    densityMatches++;
  } else {
    // Try to find close match
    const normalized = locality.toLowerCase().replace(/[^a-z]/g, '');
    for (const key of Object.keys(localityData)) {
      const keyNormalized = key.toLowerCase().replace(/[^a-z]/g, '');
      if (normalized === keyNormalized) {
        localityData[key].population_density = density.toFixed(2);
        densityMatches++;
        console.log(`  Matched "${locality}" → "${key}"`);
        break;
      }
    }
  }
}

console.log(`✅ Merged density data for ${densityMatches} localities`);

// Round median age to 1 decimal place
for (const data of Object.values(localityData)) {
  if (data.median_age && !isNaN(parseFloat(data.median_age))) {
    data.median_age = parseFloat(data.median_age).toFixed(1);
  }
}

// Generate final CSV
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

// Sort by locality name
const sortedLocalities = Object.keys(localityData).sort();

for (const locality of sortedLocalities) {
  const d = localityData[locality];
  
  const row = [
    `"${d.locality}"`,
    d.population || '',
    d.population_density || '',
    d.median_age || '',
    d.households || '',
    d.median_income || '',
    d.employment_rate || '',
    d.business_count || '',
    d.retail_establishments || '',
    d.commercial_establishments || '',
    d.annual_tourists || '',
    d.hotel_capacity || '',
    d.tourism_intensity_score || '',
    d.daily_commuters || '',
    d.public_transport_usage || '',
    d.data_year || '2021',
    `"${d.notes}"`
  ];
  
  csvRows.push(row.join(','));
}

const finalCSV = csvRows.join('\n');
fs.writeFileSync('nso_complete_demographics_2021.csv', finalCSV);

console.log(`\n✅ Generated nso_complete_demographics_2021.csv with ${sortedLocalities.length} localities`);

// Summary statistics
const stats = {
  total: sortedLocalities.length,
  withPopulation: Object.values(localityData).filter(d => d.population).length,
  withDensity: Object.values(localityData).filter(d => d.population_density).length,
  withAge: Object.values(localityData).filter(d => d.median_age).length,
  withTourism: Object.values(localityData).filter(d => d.annual_tourists).length,
  withBusiness: Object.values(localityData).filter(d => d.business_count).length
};

console.log('\n' + '='.repeat(70));
console.log('📊 FINAL DATA SUMMARY');
console.log('='.repeat(70));
console.log(`Total Localities: ${stats.total}`);
console.log(`With Population: ${stats.withPopulation} (${(stats.withPopulation/stats.total*100).toFixed(1)}%)`);
console.log(`With Density: ${stats.withDensity} (${(stats.withDensity/stats.total*100).toFixed(1)}%)`);
console.log(`With Median Age: ${stats.withAge} (${(stats.withAge/stats.total*100).toFixed(1)}%)`);
console.log(`With Tourism Data: ${stats.withTourism} (${(stats.withTourism/stats.total*100).toFixed(1)}%)`);
console.log(`With Business Data: ${stats.withBusiness} (${(stats.withBusiness/stats.total*100).toFixed(1)}%)`);

console.log('\n📋 Sample Data (first 10 localities):');
console.log('-'.repeat(70));
sortedLocalities.slice(0, 10).forEach(locality => {
  const d = localityData[locality];
  console.log(`${locality}:`);
  console.log(`  Population: ${d.population || 'N/A'}`);
  console.log(`  Density: ${d.population_density || 'N/A'} per km²`);
  console.log(`  Median Age: ${d.median_age || 'N/A'}`);
  console.log(`  Tourism: ${d.annual_tourists || 'N/A'} visitors/year`);
});

console.log('\n' + '='.repeat(70));
console.log('✅ COMPLETE NSO DEMOGRAPHICS CSV READY!');
console.log('='.repeat(70));
console.log('\nFile: nso_complete_demographics_2021.csv');
console.log('\nNext step: Upload this CSV to the system via NSO Statistics tab');
