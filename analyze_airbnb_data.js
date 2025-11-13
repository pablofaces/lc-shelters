/**
 * Analyze Airbnb Data and Map to Localities
 * 
 * Step 1: Understand the data structure
 * Step 2: Map listings to our 68 localities using coordinates
 * Step 3: Calculate capacity by locality
 */

import fs from 'fs';
import { parse } from 'csv-parse/sync';

console.log('📊 Analyzing Airbnb Malta Data\n');

// Read listings file
console.log('📖 Reading airbnb_listings.csv...');
const listingsContent = fs.readFileSync('airbnb_listings.csv', 'utf-8');

// Parse CSV (first 100 rows to analyze structure)
const allListings = parse(listingsContent, {
  columns: true,
  skip_empty_lines: true
});

console.log(`✅ Loaded ${allListings.length.toLocaleString()} Airbnb listings\n`);

// Analyze first listing to see structure
console.log('📋 Sample Listing Structure:');
console.log('='.repeat(70));
const sample = allListings[0];
const relevantFields = [
  'id', 'name', 'host_id', 'host_name',
  'neighbourhood', 'neighbourhood_cleansed',
  'latitude', 'longitude',
  'room_type', 'accommodates', 'bedrooms', 'beds',
  'price', 'minimum_nights', 'maximum_nights',
  'number_of_reviews', 'last_review',
  'reviews_per_month', 'calculated_host_listings_count',
  'availability_365'
];

relevantFields.forEach(field => {
  if (sample[field] !== undefined) {
    console.log(`${field}: ${sample[field]}`);
  }
});

// Analyze neighbourhoods
console.log('\n\n📍 Neighbourhoods in Airbnb Data:');
console.log('='.repeat(70));
const neighbourhoods = {};
allListings.forEach(listing => {
  const neighbourhood = listing.neighbourhood_cleansed || listing.neighbourhood || 'Unknown';
  if (!neighbourhoods[neighbourhood]) {
    neighbourhoods[neighbourhood] = {
      count: 0,
      total_capacity: 0,
      room_types: {}
    };
  }
  neighbourhoods[neighbourhood].count++;
  neighbourhoods[neighbourhood].total_capacity += parseInt(listing.accommodates) || 0;
  
  const roomType = listing.room_type || 'Unknown';
  neighbourhoods[neighbourhood].room_types[roomType] = 
    (neighbourhoods[neighbourhood].room_types[roomType] || 0) + 1;
});

// Sort by count
const sortedNeighbourhoods = Object.entries(neighbourhoods)
  .sort((a, b) => b[1].count - a[1].count);

console.log(`Total neighbourhoods: ${sortedNeighbourhoods.length}\n`);
sortedNeighbourhoods.forEach(([name, data]) => {
  console.log(`${name}:`);
  console.log(`  Listings: ${data.count}`);
  console.log(`  Total Capacity: ${data.total_capacity} guests`);
  console.log(`  Room Types:`, data.room_types);
  console.log('');
});

// Overall statistics
console.log('\n📊 Overall Statistics:');
console.log('='.repeat(70));

const stats = {
  total_listings: allListings.length,
  total_capacity: allListings.reduce((sum, l) => sum + (parseInt(l.accommodates) || 0), 0),
  entire_home: allListings.filter(l => l.room_type === 'Entire home/apt').length,
  private_room: allListings.filter(l => l.room_type === 'Private room').length,
  shared_room: allListings.filter(l => l.room_type === 'Shared room').length,
  hotel_room: allListings.filter(l => l.room_type === 'Hotel room').length,
  avg_accommodates: 0,
  avg_price: 0,
  with_reviews: allListings.filter(l => parseInt(l.number_of_reviews) > 0).length
};

stats.avg_accommodates = (stats.total_capacity / stats.total_listings).toFixed(2);

// Calculate average price (remove $ and convert)
const prices = allListings
  .map(l => parseFloat(l.price?.replace(/[$,]/g, '') || 0))
  .filter(p => p > 0);
stats.avg_price = (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2);

console.log(`Total Listings: ${stats.total_listings.toLocaleString()}`);
console.log(`Total Capacity: ${stats.total_capacity.toLocaleString()} guests`);
console.log(`Average Capacity per Listing: ${stats.avg_accommodates} guests`);
console.log(`Average Price: $${stats.avg_price}/night`);
console.log(`\nRoom Types:`);
console.log(`  Entire home/apt: ${stats.entire_home} (${(stats.entire_home/stats.total_listings*100).toFixed(1)}%)`);
console.log(`  Private room: ${stats.private_room} (${(stats.private_room/stats.total_listings*100).toFixed(1)}%)`);
console.log(`  Shared room: ${stats.shared_room} (${(stats.shared_room/stats.total_listings*100).toFixed(1)}%)`);
console.log(`  Hotel room: ${stats.hotel_room} (${(stats.hotel_room/stats.total_listings*100).toFixed(1)}%)`);
console.log(`\nWith Reviews: ${stats.with_reviews} (${(stats.with_reviews/stats.total_listings*100).toFixed(1)}%)`);

// Save summary
const summary = {
  data_date: '2025-09-26',
  total_listings: stats.total_listings,
  total_capacity: stats.total_capacity,
  neighbourhoods: sortedNeighbourhoods.map(([name, data]) => ({
    name,
    listings: data.count,
    capacity: data.total_capacity,
    room_types: data.room_types
  })),
  statistics: stats
};

fs.writeFileSync('airbnb_analysis_summary.json', JSON.stringify(summary, null, 2));
console.log('\n✅ Saved analysis to airbnb_analysis_summary.json');

console.log('\n' + '='.repeat(70));
console.log('NEXT STEPS');
console.log('='.repeat(70));
console.log('\n1. Map Airbnb neighbourhoods to our 68 NSO localities');
console.log('2. Use lat/long coordinates for precise mapping');
console.log('3. Calculate capacity per locality');
console.log('4. Apply STR multipliers (Booking.com, etc.)');
console.log('5. Validate against NSO tourism data');
