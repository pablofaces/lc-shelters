/**
 * Map Airbnb Listings to NSO Localities using GPS Coordinates
 * 
 * Strategy:
 * 1. Load our 68 NSO localities from database
 * 2. For each Airbnb listing, find nearest locality using lat/long
 * 3. Calculate distance and assign to closest locality
 * 4. Generate capacity summary by locality
 */

import fs from 'fs';
import { parse } from 'csv-parse/sync';

console.log('🗺️  Mapping Airbnb Listings to NSO Localities\n');

// Haversine distance formula (km between two lat/long points)
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// NSO Locality coordinates (approximate centers)
// These are the 68 localities we have in our database
const NSO_LOCALITIES = {
  'Birkirkara': { lat: 35.8972, lon: 14.4611 },
  'Birżebbuġa': { lat: 35.8258, lon: 14.5272 },
  'Bormla': { lat: 35.8878, lon: 14.5197 },
  'Floriana': { lat: 35.8939, lon: 14.5058 },
  'Għajnsielem and Comino': { lat: 36.0272, lon: 14.2828 },
  'Il-Birgu': { lat: 35.8872, lon: 14.5219 },
  'Il-Fgura': { lat: 35.8719, lon: 14.5136 },
  'Il-Fontana': { lat: 36.0356, lon: 14.2361 },
  'Il-Gudja': { lat: 35.8494, lon: 14.5033 },
  'Il-Gżira': { lat: 35.9056, lon: 14.4958 },
  'Il-Kalkara': { lat: 35.8889, lon: 14.5322 },
  'Il-Marsa': { lat: 35.8797, lon: 14.4964 },
  'Il-Mellieħa': { lat: 35.9564, lon: 14.3625 },
  'Il-Mosta': { lat: 35.9092, lon: 14.4256 },
  'Il-Munxar': { lat: 36.0294, lon: 14.2331 },
  'Il-Qala': { lat: 36.0364, lon: 14.3097 },
  'Il-Qrendi': { lat: 35.8350, lon: 14.4564 },
  'Il-Ħamrun': { lat: 35.8850, lon: 14.4889 },
  'In-Nadur': { lat: 36.0381, lon: 14.2939 },
  'In-Naxxar': { lat: 35.9136, lon: 14.4436 },
  'Ir-Rabat': { lat: 35.8819, lon: 14.3989 },
  'Ir-Rabat, Għawdex': { lat: 36.0444, lon: 14.2394 },
  'Is-Siġġiewi': { lat: 35.8553, lon: 14.4364 },
  'Is-Swieqi': { lat: 35.9239, lon: 14.4806 },
  'Ix-Xagħra': { lat: 36.0506, lon: 14.2647 },
  'Ix-Xewkija': { lat: 36.0328, lon: 14.2578 },
  'Ix-Xgħajra': { lat: 35.8869, lon: 14.5472 },
  'Iż-Żebbuġ': { lat: 36.0717, lon: 14.2403 },
  'Iż-Żejtun': { lat: 35.8558, lon: 14.5331 },
  'Iż-Żurrieq': { lat: 35.8311, lon: 14.4756 },
  'L-Għarb': { lat: 36.0631, lon: 14.2094 },
  'L-Għasri': { lat: 36.0686, lon: 14.2269 },
  'L-Iklin': { lat: 35.9094, lon: 14.4556 },
  'L-Imdina': { lat: 35.8867, lon: 14.4031 },
  'L-Imqabba': { lat: 35.8456, lon: 14.4672 },
  'L-Imsida': { lat: 35.8989, lon: 14.4878 },
  'L-Imtarfa': { lat: 35.8931, lon: 14.3972 },
  'L-Imġarr': { lat: 35.9208, lon: 14.3644 },
  'L-Isla': { lat: 35.8872, lon: 14.5133 },
  'Marsaskala': { lat: 35.8619, lon: 14.5656 },
  'Marsaxlokk': { lat: 35.8417, lon: 14.5431 },
  'Pembroke': { lat: 35.9308, lon: 14.4764 },
  'Raħal Ġdid': { lat: 35.8789, lon: 14.4781 },
  'San Lawrenz': { lat: 36.0553, lon: 14.2036 },
  'San Pawl Il-Baħar': { lat: 35.9503, lon: 14.4158 },
  'San Ġiljan': { lat: 35.9186, lon: 14.4906 },
  'San Ġwann': { lat: 35.9089, lon: 14.4758 },
  'Santa Luċija': { lat: 35.8625, lon: 14.5092 },
  'Santa Venera': { lat: 35.8906, lon: 14.4753 },
  'Ta\' Kerċem': { lat: 36.0422, lon: 14.2256 },
  'Ta\' Sannat': { lat: 36.0264, lon: 14.2508 },
  'Ta\' Xbiex': { lat: 35.8997, lon: 14.4953 },
  'Tal-Pieta\'': { lat: 35.8942, lon: 14.4953 },
  'Tas-Sliema': { lat: 35.9122, lon: 14.5031 },
  'Valletta': { lat: 35.8989, lon: 14.5136 },
  'Ħ\'Attard': { lat: 35.8894, lon: 14.4422 },
  'Ħad-Dingli': { lat: 35.8614, lon: 14.3828 },
  'Ħal Balzan': { lat: 35.8997, lon: 14.4553 },
  'Ħal Għargħur': { lat: 35.9239, lon: 14.4536 },
  'Ħal Għaxaq': { lat: 35.8508, lon: 14.5158 },
  'Ħal Kirkop': { lat: 35.8428, lon: 14.4850 },
  'Ħal Lija': { lat: 35.9006, lon: 14.4472 },
  'Ħal Luqa': { lat: 35.8592, lon: 14.4886 },
  'Ħal Qormi': { lat: 35.8764, lon: 14.4722 },
  'Ħal Safi': { lat: 35.8311, lon: 14.4872 },
  'Ħal Tarxien': { lat: 35.8667, lon: 14.5150 },
  'Ħaż-Żabbar': { lat: 35.8761, lon: 14.5397 },
  'Ħaż-Żebbuġ': { lat: 35.8719, lon: 14.4414 }
};

console.log(`📍 Loaded ${Object.keys(NSO_LOCALITIES).length} NSO localities\n`);

// Read Airbnb listings
console.log('📖 Reading Airbnb listings...');
const listingsContent = fs.readFileSync('airbnb_listings.csv', 'utf-8');
const listings = parse(listingsContent, {
  columns: true,
  skip_empty_lines: true
});

console.log(`✅ Loaded ${listings.length.toLocaleString()} Airbnb listings\n`);

// Map each listing to nearest locality
console.log('🗺️  Mapping listings to localities...\n');

const localityCapacity = {};
Object.keys(NSO_LOCALITIES).forEach(locality => {
  localityCapacity[locality] = {
    listings: 0,
    total_capacity: 0,
    entire_home: 0,
    private_room: 0,
    shared_room: 0,
    hotel_room: 0,
    avg_price: 0,
    total_price: 0,
    with_reviews: 0,
    total_reviews: 0
  };
});

let mapped = 0;
let unmapped = 0;

listings.forEach((listing, index) => {
  const lat = parseFloat(listing.latitude);
  const lon = parseFloat(listing.longitude);
  
  if (isNaN(lat) || isNaN(lon)) {
    unmapped++;
    return;
  }
  
  // Find nearest locality
  let nearestLocality = null;
  let minDistance = Infinity;
  
  Object.entries(NSO_LOCALITIES).forEach(([locality, coords]) => {
    const distance = getDistance(lat, lon, coords.lat, coords.lon);
    if (distance < minDistance) {
      minDistance = distance;
      nearestLocality = locality;
    }
  });
  
  if (nearestLocality && minDistance < 10) { // Within 10km (reasonable for Malta)
    const data = localityCapacity[nearestLocality];
    data.listings++;
    data.total_capacity += parseInt(listing.accommodates) || 0;
    
    // Room type
    const roomType = listing.room_type;
    if (roomType === 'Entire home/apt') data.entire_home++;
    else if (roomType === 'Private room') data.private_room++;
    else if (roomType === 'Shared room') data.shared_room++;
    else if (roomType === 'Hotel room') data.hotel_room++;
    
    // Price
    const price = parseFloat(listing.price?.replace(/[$,]/g, '') || 0);
    if (price > 0) {
      data.total_price += price;
    }
    
    // Reviews
    const reviews = parseInt(listing.number_of_reviews) || 0;
    if (reviews > 0) {
      data.with_reviews++;
      data.total_reviews += reviews;
    }
    
    mapped++;
  } else {
    unmapped++;
  }
  
  // Progress indicator
  if ((index + 1) % 1000 === 0) {
    console.log(`  Processed ${(index + 1).toLocaleString()} listings...`);
  }
});

console.log(`\n✅ Mapping complete!`);
console.log(`   Mapped: ${mapped.toLocaleString()} listings`);
console.log(`   Unmapped: ${unmapped.toLocaleString()} listings`);

// Calculate averages
Object.values(localityCapacity).forEach(data => {
  if (data.listings > 0) {
    data.avg_price = (data.total_price / data.listings).toFixed(2);
  }
});

// Sort by capacity
const sortedLocalities = Object.entries(localityCapacity)
  .filter(([_, data]) => data.listings > 0)
  .sort((a, b) => b[1].total_capacity - a[1].total_capacity);

console.log('\n\n📊 Top 20 Localities by Airbnb Capacity:');
console.log('='.repeat(70));

sortedLocalities.slice(0, 20).forEach(([locality, data], index) => {
  console.log(`\n${index + 1}. ${locality}:`);
  console.log(`   Listings: ${data.listings}`);
  console.log(`   Capacity: ${data.total_capacity} guests`);
  console.log(`   Avg Price: $${data.avg_price}/night`);
  console.log(`   Room Types: Entire(${data.entire_home}) Private(${data.private_room}) Shared(${data.shared_room})`);
  console.log(`   Reviews: ${data.total_reviews.toLocaleString()} total`);
});

// Save to JSON
const output = {
  mapping_date: new Date().toISOString(),
  total_listings: listings.length,
  mapped_listings: mapped,
  unmapped_listings: unmapped,
  localities: sortedLocalities.map(([locality, data]) => ({
    locality,
    ...data
  }))
};

fs.writeFileSync('airbnb_by_locality.json', JSON.stringify(output, null, 2));
console.log('\n\n✅ Saved mapping to airbnb_by_locality.json');

// Generate CSV for database upload
const csvRows = [
  'locality,airbnb_listings,airbnb_capacity,entire_home,private_room,avg_price,total_reviews'
];

sortedLocalities.forEach(([locality, data]) => {
  csvRows.push(
    `"${locality}",${data.listings},${data.total_capacity},${data.entire_home},${data.private_room},${data.avg_price},${data.total_reviews}`
  );
});

fs.writeFileSync('airbnb_by_locality.csv', csvRows.join('\n'));
console.log('✅ Saved CSV to airbnb_by_locality.csv');

console.log('\n' + '='.repeat(70));
console.log('SUMMARY');
console.log('='.repeat(70));
console.log(`\nTotal Airbnb Capacity: ${sortedLocalities.reduce((sum, [_, d]) => sum + d.total_capacity, 0).toLocaleString()} guests`);
console.log(`Localities with Airbnb: ${sortedLocalities.length} of 68`);
console.log(`Mapping Success Rate: ${(mapped/listings.length*100).toFixed(1)}%`);

console.log('\n✅ Next: Extract NSO hotel data and calculate total tourist capacity');
