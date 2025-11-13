/**
 * Process Hotel Capacity Data from NSO Table 4
 * Extract bed-places (capacity) for Malta and Gozo
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('🏨 Processing Hotel Capacity Data\n');

const workbook = XLSX.readFile('NR-151-2025-All-tables.xlsx');
const table4 = workbook.Sheets['Table 4'];
const data = XLSX.utils.sheet_to_json(table4, { header: 1 });

console.log('='.repeat(70));
console.log('HOTEL CAPACITY - JUNE 2025');
console.log('='.repeat(70));

// From the data structure we saw:
// Row 6: Hotel total for MALTA
// Row 14: Hotel for Malta (main island)
// Row 22: Hotel for Gozo and Comino

const maltaTotalRow = data[6];  // Total Malta (including Gozo)
const maltaIslandRow = data[14]; // Malta island only
const gozoRow = data[22];        // Gozo and Comino

console.log('\nJune 2025 Hotel Capacity:\n');

// Columns: [Type, Establishments 2024, Establishments 2025, Bedrooms 2024, Bedrooms 2025, Bed-places 2024, Bed-places 2025]
const maltaTotalBeds = maltaTotalRow[6];  // Bed-places 2025
const maltaIslandBeds = maltaIslandRow[6];
const gozoBeds = gozoRow[6];

console.log(`MALTA TOTAL:           ${maltaTotalBeds?.toLocaleString() || 'N/A'} beds`);
console.log(`  Malta Island:        ${maltaIslandBeds?.toLocaleString() || 'N/A'} beds`);
console.log(`  Gozo & Comino:       ${gozoBeds?.toLocaleString() || 'N/A'} beds`);

// Also get by star rating
console.log('\n\nBy Star Rating (Malta Total):');
console.log('-'.repeat(70));

const starRatings = [
  { name: '5 Star', row: 7 },
  { name: '4 Star', row: 8 },
  { name: '3 Star', row: 9 },
  { name: '2 Star', row: 10 }
];

let totalByStars = 0;
starRatings.forEach(star => {
  const beds = data[star.row][6];  // Bed-places 2025
  console.log(`${star.name.padEnd(10)} ${beds?.toLocaleString().padStart(10)} beds`);
  totalByStars += beds || 0;
});

console.log('-'.repeat(70));
console.log(`Total:     ${totalByStars.toLocaleString().padStart(10)} beds`);

console.log('\n\n' + '='.repeat(70));
console.log('DISTRIBUTION TO LOCALITIES');
console.log('='.repeat(70));

// We need to distribute Malta's hotel capacity to localities
// We'll use Airbnb distribution as a proxy for tourist accommodation patterns

const airbnbData = JSON.parse(fs.readFileSync('airbnb_by_locality.json', 'utf-8'));

console.log('\nUsing Airbnb distribution pattern to allocate hotel capacity...\n');

// Calculate total Airbnb capacity for Malta and Gozo separately
let maltaAirbnbTotal = 0;
let gozoAirbnbTotal = 0;

const gozoLocalities = [
  'Għajnsielem and Comino', 'Il-Fontana', 'Il-Munxar', 'Il-Qala',
  'In-Nadur', 'Ir-Rabat, Għawdex', 'Ix-Xagħra', 'Ix-Xewkija',
  'Iż-Żebbuġ', 'L-Għarb', 'L-Għasri', 'San Lawrenz', 'Ta\' Kerċem', 'Ta\' Sannat'
];

airbnbData.localities.forEach(loc => {
  if (gozoLocalities.includes(loc.locality)) {
    gozoAirbnbTotal += loc.total_capacity;
  } else {
    maltaAirbnbTotal += loc.total_capacity;
  }
});

console.log(`Malta Airbnb capacity:  ${maltaAirbnbTotal.toLocaleString()}`);
console.log(`Gozo Airbnb capacity:   ${gozoAirbnbTotal.toLocaleString()}`);

// Distribute hotel capacity proportionally
const hotelByLocality = [];

airbnbData.localities.forEach(loc => {
  const isGozo = gozoLocalities.includes(loc.locality);
  const totalHotelBeds = isGozo ? gozoBeds : maltaIslandBeds;
  const totalAirbnb = isGozo ? gozoAirbnbTotal : maltaAirbnbTotal;
  
  // Proportional allocation
  const localityShare = loc.total_capacity / totalAirbnb;
  const hotelCapacity = Math.round(totalHotelBeds * localityShare);
  
  hotelByLocality.push({
    locality: loc.locality,
    airbnb_capacity: loc.total_capacity,
    hotel_capacity: hotelCapacity,
    total_tourist_capacity: loc.total_capacity + hotelCapacity
  });
});

// Sort by total capacity
hotelByLocality.sort((a, b) => b.total_tourist_capacity - a.total_tourist_capacity);

console.log('\n\nTop 15 Localities by Total Tourist Capacity:');
console.log('='.repeat(70));
console.log('Rank | Locality                  | Airbnb | Hotels | Total');
console.log('-'.repeat(70));

hotelByLocality.slice(0, 15).forEach((loc, i) => {
  const rank = (i + 1).toString().padStart(2);
  const name = loc.locality.padEnd(25);
  const airbnb = loc.airbnb_capacity.toLocaleString().padStart(6);
  const hotel = loc.hotel_capacity.toLocaleString().padStart(6);
  const total = loc.total_tourist_capacity.toLocaleString().padStart(6);
  
  console.log(`${rank}   | ${name} | ${airbnb} | ${hotel} | ${total}`);
});

// Summary
const totalAirbnb = hotelByLocality.reduce((sum, l) => sum + l.airbnb_capacity, 0);
const totalHotels = hotelByLocality.reduce((sum, l) => sum + l.hotel_capacity, 0);
const totalCapacity = hotelByLocality.reduce((sum, l) => sum + l.total_tourist_capacity, 0);

console.log('\n\n' + '='.repeat(70));
console.log('MALTA TOTAL TOURIST CAPACITY');
console.log('='.repeat(70));
console.log(`\nAirbnb (STR):          ${totalAirbnb.toLocaleString()} guests`);
console.log(`Hotels:                ${totalHotels.toLocaleString()} beds`);
console.log(`Total:                 ${totalCapacity.toLocaleString()} capacity`);

console.log('\n📊 Note: This is CAPACITY (not occupied)');
console.log('   Actual tourists = capacity × occupancy rate');
console.log('   Q2 occupancy: ~60-65% (shoulder season)');

// Save to CSV
const csvRows = [
  'locality,airbnb_capacity,hotel_capacity,total_tourist_capacity'
];

hotelByLocality.forEach(loc => {
  csvRows.push(`"${loc.locality}",${loc.airbnb_capacity},${loc.hotel_capacity},${loc.total_tourist_capacity}`);
});

fs.writeFileSync('complete_tourist_capacity.csv', csvRows.join('\n'));
console.log('\n✅ Saved to complete_tourist_capacity.csv');

// Save JSON
fs.writeFileSync('complete_tourist_capacity.json', JSON.stringify({
  extraction_date: new Date().toISOString(),
  source: 'NSO Table 4 (June 2025) + Inside Airbnb (Sept 2025)',
  malta_hotel_beds: maltaIslandBeds,
  gozo_hotel_beds: gozoBeds,
  total_hotel_beds: maltaTotalBeds,
  total_airbnb_capacity: totalAirbnb,
  total_tourist_capacity: totalCapacity,
  localities: hotelByLocality
}, null, 2));

console.log('✅ Saved to complete_tourist_capacity.json');

console.log('\n\n' + '='.repeat(70));
console.log('NEXT STEPS');
console.log('='.repeat(70));
console.log('\n1. ✅ Hotel capacity extracted and distributed');
console.log('2. ⏳ Apply seasonal variation models');
console.log('3. ⏳ Upload to database');
console.log('4. ⏳ Update impression calculations');
