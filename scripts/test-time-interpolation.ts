/**
 * Test Time Interpolation
 * Demonstrates how time estimation works for Agata stop
 */

import { calculateEstimatedTimes, calculateDistance } from './time-interpolation';

// Example: Route 21 with Agata as secondary stop
const route21Stops = [
  {
    stopId: '1168',
    name: 'Savoy',
    lat: 35.9088,
    lng: 14.5008,
    stopType: 'major' as const,
    hasTimetable: true,
    sequence: 1,
  },
  {
    stopId: '1169',
    name: 'Huber',
    lat: 35.909,
    lng: 14.501,
    stopType: 'major' as const,
    hasTimetable: true,
    sequence: 2,
  },
  {
    stopId: '6383',
    name: 'Agata',
    lat: 35.9092,
    lng: 14.5012,
    stopType: 'secondary' as const,
    hasTimetable: false,
    sequence: 3,
  },
  {
    stopId: '1171',
    name: 'Howard',
    lat: 35.9095,
    lng: 14.5015,
    stopType: 'major' as const,
    hasTimetable: true,
    sequence: 4,
  },
  {
    stopId: '1045',
    name: 'Torri',
    lat: 35.9098,
    lng: 14.5018,
    stopType: 'major' as const,
    hasTimetable: true,
    sequence: 5,
  },
];

// Example timetables for major stops
const timetables = new Map<string, string[]>([
  ['1168', ['11:00', '11:20', '11:40', '12:00', '12:20']], // Savoy
  ['1169', ['11:01', '11:21', '11:41', '12:01', '12:21']], // Huber
  ['1171', ['11:02', '11:22', '11:42', '12:02', '12:22']], // Howard
  ['1045', ['11:04', '11:24', '11:44', '12:04', '12:24']], // Torri
]);

console.log('🧪 Testing Time Interpolation for Agata Stop\n');
console.log('='.repeat(80));

// Find Agata stop
const agataStop = route21Stops.find((s) => s.stopId === '6383')!;

console.log('\n📍 Stop Information:');
console.log(`   Name: ${agataStop.name}`);
console.log(`   Stop ID: ${agataStop.stopId}`);
console.log(`   Type: ${agataStop.stopType}`);
console.log(`   Has Timetable: ${agataStop.hasTimetable}`);
console.log(`   Position: ${agataStop.lat}, ${agataStop.lng}`);

// Calculate distances
const huber = route21Stops.find((s) => s.stopId === '1169')!;
const howard = route21Stops.find((s) => s.stopId === '1171')!;

const distHuberToAgata = calculateDistance(huber.lat, huber.lng, agataStop.lat, agataStop.lng);
const distAgataToHoward = calculateDistance(
  agataStop.lat,
  agataStop.lng,
  howard.lat,
  howard.lng
);
const distHuberToHoward = calculateDistance(huber.lat, huber.lng, howard.lat, howard.lng);

console.log('\n📏 Distances:');
console.log(`   Huber → Agata: ${distHuberToAgata.toFixed(1)} meters`);
console.log(`   Agata → Howard: ${distAgataToHoward.toFixed(1)} meters`);
console.log(`   Huber → Howard: ${distHuberToHoward.toFixed(1)} meters (total)`);
console.log(
  `   Agata position: ${((distHuberToAgata / distHuberToHoward) * 100).toFixed(1)}% of the way`
);

// Calculate estimated times
console.log('\n⏱️  Calculating Estimated Times...\n');

const estimatedTimes = calculateEstimatedTimes('21', agataStop, route21Stops, timetables);

console.log('='.repeat(80));
console.log('📊 RESULTS:\n');

if (estimatedTimes.length === 0) {
  console.log('❌ No estimated times could be calculated');
} else {
  console.log(`✅ Successfully calculated ${estimatedTimes.length} time slots\n`);

  // Display results
  console.log('Estimated Timetable for Agata (Stop 6383) - Route 21:\n');

  estimatedTimes.forEach((entry, index) => {
    const confidenceIcon =
      entry.confidence === 'high' ? '✓' : entry.confidence === 'medium' ? '⚠️' : '❌';

    console.log(`${index + 1}. ${entry.time} ${confidenceIcon} (${entry.confidence} confidence)`);

    if (entry.metadata) {
      console.log(`   Speed: ${entry.metadata.speed} m/s`);
      console.log(`   Time from ${entry.metadata.basedOn.previous.name}: ${entry.metadata.timeFromPrev}s`);
      console.log(`   Time to ${entry.metadata.basedOn.next.name}: ${entry.metadata.timeToNext}s`);
    }

    if (entry.warnings.length > 0) {
      console.log(`   Warnings: ${entry.warnings.join(', ')}`);
    }

    console.log('');
  });

  // Summary statistics
  const highConfidence = estimatedTimes.filter((t) => t.confidence === 'high').length;
  const mediumConfidence = estimatedTimes.filter((t) => t.confidence === 'medium').length;
  const lowConfidence = estimatedTimes.filter((t) => t.confidence === 'low').length;

  console.log('='.repeat(80));
  console.log('📈 Confidence Summary:');
  console.log(`   High: ${highConfidence} (±30 seconds)`);
  console.log(`   Medium: ${mediumConfidence} (±1-2 minutes)`);
  console.log(`   Low: ${lowConfidence} (±2-5 minutes)`);

  if (estimatedTimes[0]?.metadata) {
    const avgSpeed = estimatedTimes.reduce((sum, t) => sum + (t.metadata?.speed || 0), 0) / estimatedTimes.length;
    console.log(`\n   Average Speed: ${avgSpeed.toFixed(2)} m/s (${(avgSpeed * 3.6).toFixed(1)} km/h)`);
  }
}

console.log('\n' + '='.repeat(80));
console.log('✅ Test Complete!\n');
