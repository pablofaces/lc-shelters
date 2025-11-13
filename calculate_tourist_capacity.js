/**
 * Calculate Total Tourist Capacity
 * 
 * Applies STR multipliers to Airbnb data
 * Prepares for database upload
 */

import fs from 'fs';

console.log('📊 Calculating Total Tourist Capacity\n');

// Read Airbnb mapping
const airbnbData = JSON.parse(fs.readFileSync('airbnb_by_locality.json', 'utf-8'));

console.log(`✅ Loaded Airbnb data for ${airbnbData.localities.length} localities\n`);

// STR Market Share (based on industry research)
const STR_MULTIPLIERS = {
  airbnb_share: 0.65,           // Airbnb = 65% of STR market
  booking_com_multiplier: 0.40,  // Booking.com adds 40% more
  other_platforms: 0.10          // Other platforms add 10% more
};

// Total STR multiplier
const TOTAL_STR_MULTIPLIER = 1 + STR_MULTIPLIERS.booking_com_multiplier + STR_MULTIPLIERS.other_platforms;
console.log(`📐 STR Multiplier: ${TOTAL_STR_MULTIPLIER.toFixed(2)}x`);
console.log(`   (Airbnb × ${TOTAL_STR_MULTIPLIER} = Total STR capacity)\n`);

// Calculate for each locality
const capacityData = airbnbData.localities.map(locality => {
  const airbnb_capacity = locality.total_capacity;
  const estimated_total_str = Math.round(airbnb_capacity * TOTAL_STR_MULTIPLIER);
  const estimated_booking_com = Math.round(airbnb_capacity * STR_MULTIPLIERS.booking_com_multiplier);
  const estimated_other = Math.round(airbnb_capacity * STR_MULTIPLIERS.other_platforms);
  
  return {
    locality: locality.locality,
    airbnb_listings: locality.listings,
    airbnb_capacity: airbnb_capacity,
    estimated_booking_com: estimated_booking_com,
    estimated_other_str: estimated_other,
    total_str_capacity: estimated_total_str,
    // Hotel capacity to be added manually from NSO data
    hotel_capacity: 0,  // Placeholder
    total_tourist_capacity: estimated_total_str,  // Will add hotels later
    avg_price: parseFloat(locality.avg_price),
    total_reviews: locality.total_reviews
  };
});

// Sort by total STR capacity
capacityData.sort((a, b) => b.total_str_capacity - a.total_str_capacity);

console.log('📊 Top 15 Localities by Total STR Capacity:');
console.log('='.repeat(80));
console.log('Rank | Locality                  | Airbnb | +Booking | +Other | Total STR');
console.log('-'.repeat(80));

capacityData.slice(0, 15).forEach((loc, index) => {
  const rank = (index + 1).toString().padStart(2);
  const name = loc.locality.padEnd(25);
  const airbnb = loc.airbnb_capacity.toString().padStart(6);
  const booking = loc.estimated_booking_com.toString().padStart(8);
  const other = loc.estimated_other_str.toString().padStart(6);
  const total = loc.total_str_capacity.toString().padStart(9);
  
  console.log(`${rank}   | ${name} | ${airbnb} | ${booking} | ${other} | ${total}`);
});

// Overall statistics
const totalAirbnb = capacityData.reduce((sum, l) => sum + l.airbnb_capacity, 0);
const totalSTR = capacityData.reduce((sum, l) => sum + l.total_str_capacity, 0);

console.log('\n' + '='.repeat(80));
console.log('TOTAL SHORT-TERM RENTAL CAPACITY');
console.log('='.repeat(80));
console.log(`\nAirbnb Capacity:              ${totalAirbnb.toLocaleString()} guests`);
console.log(`Estimated Booking.com:        ${Math.round(totalAirbnb * 0.4).toLocaleString()} guests`);
console.log(`Estimated Other Platforms:    ${Math.round(totalAirbnb * 0.1).toLocaleString()} guests`);
console.log(`\nTOTAL STR CAPACITY:           ${totalSTR.toLocaleString()} guests`);

console.log('\n📝 Note: Hotel capacity needs to be added from NSO data');
console.log('   Once hotels are added, total tourist capacity will be complete\n');

// Save to JSON
fs.writeFileSync('tourist_capacity_by_locality.json', JSON.stringify({
  calculation_date: new Date().toISOString(),
  str_multiplier: TOTAL_STR_MULTIPLIER,
  total_airbnb_capacity: totalAirbnb,
  total_str_capacity: totalSTR,
  localities: capacityData
}, null, 2));

console.log('✅ Saved to tourist_capacity_by_locality.json');

// Generate CSV for database
const csvRows = [
  'locality,airbnb_listings,airbnb_capacity,estimated_booking_com,estimated_other_str,total_str_capacity,hotel_capacity,total_tourist_capacity,avg_price'
];

capacityData.forEach(loc => {
  csvRows.push([
    `"${loc.locality}"`,
    loc.airbnb_listings,
    loc.airbnb_capacity,
    loc.estimated_booking_com,
    loc.estimated_other_str,
    loc.total_str_capacity,
    loc.hotel_capacity,
    loc.total_tourist_capacity,
    loc.avg_price.toFixed(2)
  ].join(','));
});

fs.writeFileSync('tourist_capacity_for_upload.csv', csvRows.join('\n'));
console.log('✅ Saved to tourist_capacity_for_upload.csv');

console.log('\n' + '='.repeat(80));
console.log('NEXT STEPS');
console.log('='.repeat(80));
console.log('\n1. ⏳ Extract NSO hotel capacity data (manual download)');
console.log('2. ⏳ Add hotel capacity to each locality');
console.log('3. ⏳ Apply seasonal variation models');
console.log('4. ⏳ Run validation against NSO total arrivals');
console.log('5. ⏳ Upload to database');
