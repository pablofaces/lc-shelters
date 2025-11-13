/**
 * Analyze Airbnb Data - Simple CSV parsing
 */

import fs from 'fs';

console.log('📊 Analyzing Airbnb Malta Data\n');

// Simple CSV parser
function parseCSV(content) {
  const lines = content.split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  
  const data = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    // Simple split (doesn't handle commas in quotes perfectly, but good enough)
    const values = lines[i].split(',');
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index]?.trim().replace(/"/g, '');
    });
    data.push(row);
  }
  
  return data;
}

console.log('📖 Reading first 1000 lines of airbnb_listings.csv...');
const content = fs.readFileSync('airbnb_listings.csv', 'utf-8');
const lines = content.split('\n').slice(0, 1001).join('\n'); // First 1000 rows

const listings = parseCSV(lines);
console.log(`✅ Loaded ${listings.length} sample listings\n`);

// Show headers
console.log('📋 Available Fields:');
console.log('='.repeat(70));
const headers = Object.keys(listings[0]);
console.log(headers.join(', '));

// Show sample
console.log('\n\n📋 Sample Listing:');
console.log('='.repeat(70));
const sample = listings[0];
const importantFields = [
  'id', 'name', 'neighbourhood_cleansed',
  'latitude', 'longitude',
  'room_type', 'accommodates',
  'price', 'number_of_reviews'
];

importantFields.forEach(field => {
  console.log(`${field}: ${sample[field]}`);
});

// Count by neighbourhood
console.log('\n\n📍 Listings by Neighbourhood (sample):');
console.log('='.repeat(70));
const byNeighbourhood = {};
listings.forEach(l => {
  const n = l.neighbourhood_cleansed || 'Unknown';
  byNeighbourhood[n] = (byNeighbourhood[n] || 0) + 1;
});

Object.entries(byNeighbourhood)
  .sort((a, b) => b[1] - a[1])
  .forEach(([name, count]) => {
    console.log(`${name}: ${count} listings`);
  });

console.log('\n✅ Analysis complete');
console.log('\nNext: Map these neighbourhoods to our 68 NSO localities');
