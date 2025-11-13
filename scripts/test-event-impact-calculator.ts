/**
 * Test Event Impact Calculator
 * Demonstrates impact calculation with sample event
 */

import { eventImpactCalculator } from '../src/services/EventImpactCalculator';

async function testImpactCalculator() {
  console.log('🎯 EVENT IMPACT CALCULATOR - TEST\n');
  console.log('='.repeat(60));
  
  // Example: Calculate impacts for a sample event
  // You would replace this with an actual event ID from your database
  
  console.log('\n📊 SAMPLE CALCULATION:\n');
  
  // Sample event data (for demonstration)
  const sampleEvent = {
    name: 'Malta Jazz Festival',
    locality: 'Valletta',
    lat: 35.8989,
    lng: 14.5146,
    impact_radius_meters: 1000,
    impact_multiplier: 2.0,
    expected_attendance: 15000
  };
  
  console.log('Event Details:');
  console.log(`  Name: ${sampleEvent.name}`);
  console.log(`  Location: ${sampleEvent.locality}`);
  console.log(`  Coordinates: ${sampleEvent.lat}, ${sampleEvent.lng}`);
  console.log(`  Impact Radius: ${sampleEvent.impact_radius_meters}m`);
  console.log(`  Impact Multiplier: ${sampleEvent.impact_multiplier}x`);
  console.log(`  Expected Attendance: ${sampleEvent.expected_attendance.toLocaleString()}`);
  
  console.log('\n' + '='.repeat(60));
  console.log('\n📐 IMPACT CALCULATION FORMULA:\n');
  
  console.log('1. Distance Calculation:');
  console.log('   - Uses Haversine formula for accuracy');
  console.log('   - Checks if stop is within impact radius\n');
  
  console.log('2. Distance Decay:');
  console.log('   - Linear decay from center to edge');
  console.log('   - Formula: 1 - (distance / radius)');
  console.log('   - Closer stops = higher impact\n');
  
  console.log('3. Attendance Factor:');
  console.log('   - Based on expected attendance');
  console.log('   - Formula: log10(attendance) / 5');
  console.log('   - More attendees = higher impact\n');
  
  console.log('4. Final Impact Score:');
  console.log('   - Formula: 1.0 + (multiplier - 1.0) × decay × attendance');
  console.log('   - Converted to percentage boost\n');
  
  console.log('5. Minimum Threshold:');
  console.log('   - Only impacts >5% are saved');
  console.log('   - Avoids cluttering with negligible impacts\n');
  
  console.log('='.repeat(60));
  console.log('\n💡 EXAMPLE CALCULATIONS:\n');
  
  // Example calculations at different distances
  const examples = [
    { distance: 0, label: 'At event location' },
    { distance: 250, label: '250m away (1/4 radius)' },
    { distance: 500, label: '500m away (1/2 radius)' },
    { distance: 750, label: '750m away (3/4 radius)' },
    { distance: 1000, label: '1000m away (edge)' }
  ];
  
  const attendanceFactor = Math.log10(sampleEvent.expected_attendance) / 5;
  
  for (const example of examples) {
    const distanceDecay = 1 - (example.distance / sampleEvent.impact_radius_meters);
    const impactScore = 1.0 + ((sampleEvent.impact_multiplier - 1.0) * distanceDecay * attendanceFactor);
    const boostPct = Math.round((impactScore - 1.0) * 100);
    
    console.log(`${example.label}:`);
    console.log(`  Distance Decay: ${(distanceDecay * 100).toFixed(0)}%`);
    console.log(`  Impact Score: ${impactScore.toFixed(2)}x`);
    console.log(`  Impression Boost: +${boostPct}%`);
    console.log();
  }
  
  console.log('='.repeat(60));
  console.log('\n🎯 TO USE WITH REAL DATA:\n');
  
  console.log('1. Import an event via CSV or manual entry');
  console.log('2. Approve the event (status = approved)');
  console.log('3. Run: eventImpactCalculator.calculateEventImpacts(eventId)');
  console.log('4. Impacts will be saved to event_stop_impacts table');
  console.log('5. Use impacts in impression calculations\n');
  
  console.log('Example code:');
  console.log('```typescript');
  console.log('const result = await eventImpactCalculator.calculateEventImpacts(eventId);');
  console.log('console.log(`Affected ${result.total_stops_affected} stops`);');
  console.log('console.log(`Average boost: ${result.average_impact_score.toFixed(2)}x`);');
  console.log('```\n');
  
  console.log('='.repeat(60));
  console.log('\n✅ TEST COMPLETE\n');
}

// Run test
testImpactCalculator().catch(console.error);
