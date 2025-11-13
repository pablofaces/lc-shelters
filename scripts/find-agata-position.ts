/**
 * Find Agata's actual position in Route 21 sequence
 * Using GPS coordinates to determine nearest stops
 */

import { calculateDistance } from './time-interpolation';

// Actual coordinates from database
const stops = [
  { name: 'Savoy', tm_ref: 'SLM 31', lat: 35.9101203, lng: 14.4978618 },
  { name: 'Savoy', tm_ref: 'SLM 24', lat: 35.910314, lng: 14.4982913 },
  { name: 'Dimech', tm_ref: 'SLM 25', lat: 35.912116, lng: 14.5007973 },
  { name: 'Huber', tm_ref: 'SLM 26', lat: 35.913285, lng: 14.501219 },
  { name: 'Agata', tm_ref: 'SLM 28', lat: 35.9096013, lng: 14.5009793 }, // TARGET
  { name: 'Howard', tm_ref: 'SLM 27', lat: 35.9158445, lng: 14.4996995 },
  { name: 'Torri', tm_ref: 'SLM 03', lat: 35.9170841, lng: 14.5008769 },
  { name: 'Torri', tm_ref: 'SLM 10', lat: 35.9172341, lng: 14.500089 },
];

const agata = stops.find((s) => s.tm_ref === 'SLM 28')!;

console.log('🔍 Finding Agata\'s Position in Route 21\n');
console.log('='.repeat(80));
console.log(`\nAgata Coordinates: ${agata.lat}, ${agata.lng}\n`);

// Calculate distances from Agata to all other stops
const distances = stops
  .filter((s) => s.tm_ref !== 'SLM 28')
  .map((stop) => ({
    ...stop,
    distance: calculateDistance(agata.lat, agata.lng, stop.lat, stop.lng),
  }))
  .sort((a, b) => a.distance - b.distance);

console.log('📏 Distances from Agata to other stops:\n');
distances.forEach((stop, index) => {
  console.log(
    `${index + 1}. ${stop.name} (${stop.tm_ref}): ${stop.distance.toFixed(1)} meters`
  );
});

console.log('\n' + '='.repeat(80));
console.log('🎯 CONCLUSION:\n');

const closest = distances.slice(0, 2);
console.log(`Agata is closest to:`);
console.log(`  1. ${closest[0].name} (${closest[0].tm_ref}): ${closest[0].distance.toFixed(1)}m`);
console.log(`  2. ${closest[1].name} (${closest[1].tm_ref}): ${closest[1].distance.toFixed(1)}m`);

console.log(`\n✅ For time interpolation, use:`);
console.log(`   Previous stop: ${closest[0].name} (${closest[0].tm_ref})`);
console.log(`   Agata: SLM 28`);
console.log(`   Next stop: ${closest[1].name} (${closest[1].tm_ref})`);

console.log('\n' + '='.repeat(80));
