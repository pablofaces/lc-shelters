/**
 * CRITICAL INSIGHT: NSO vs. Airbnb Data Types
 * 
 * NSO Data = ACTUAL GUESTS (who stayed)
 * Airbnb Data = CAPACITY (how many CAN stay)
 * 
 * Validation: guests = capacity × occupancy
 */

import fs from 'fs';

console.log('🔍 CAPACITY vs. GUESTS VALIDATION\n');
console.log('='.repeat(70));

// OUR DATA (Inside Airbnb)
const ourData = {
  airbnb_capacity: 52278,
  total_str_capacity: 78435, // With Booking.com + others
  multiplier: 1.5
};

// NSO DATA (Q2/2025)
const nsoData = {
  q2_monthly_guests: 31682,
  april_guests: 28545,
  may_guests: 33576,
  june_guests: 32926
};

console.log('OUR DATA (Inside Airbnb - September 2025):');
console.log(`  Airbnb Listings:     12,570`);
console.log(`  Airbnb Capacity:     ${ourData.airbnb_capacity.toLocaleString()} guests`);
console.log(`  Total STR (×1.5):    ${ourData.total_str_capacity.toLocaleString()} guests`);

console.log(`\nNSO DATA (Q2/2025 - Actual Guests):`)
console.log(`  April 2025:          ${nsoData.april_guests.toLocaleString()} guests`);
console.log(`  May 2025:            ${nsoData.may_guests.toLocaleString()} guests`);
console.log(`  June 2025:           ${nsoData.june_guests.toLocaleString()} guests`);
console.log(`  Q2 Average:          ${nsoData.q2_monthly_guests.toLocaleString()} guests/month`);

console.log('\n' + '='.repeat(70));
console.log('VALIDATION CALCULATION');
console.log('='.repeat(70));

// Calculate implied occupancy from NSO data
// Formula: occupancy = (monthly_guests × avg_stay) / (capacity × days_in_month)

const avgStay = 5.2; // NSO average for Malta
const daysInMonth = 30;

console.log(`\nAssumptions:`);
console.log(`  Average stay:        ${avgStay} nights (NSO official)`);
console.log(`  Days in month:       ${daysInMonth}`);

// Test different capacity scenarios
console.log(`\n📊 Implied Occupancy Rates:\n`);

const scenarios = [
  { name: 'Airbnb Only', capacity: ourData.airbnb_capacity },
  { name: 'Total STR (×1.5)', capacity: ourData.total_str_capacity },
  { name: 'Conservative (×1.3)', capacity: Math.round(ourData.airbnb_capacity * 1.3) },
  { name: 'Aggressive (×1.7)', capacity: Math.round(ourData.airbnb_capacity * 1.7) }
];

scenarios.forEach(scenario => {
  // occupancy = (guests × avg_stay) / (capacity × days)
  const occupancy = (nsoData.q2_monthly_guests * avgStay) / (scenario.capacity * daysInMonth);
  const occupancyPct = (occupancy * 100).toFixed(1);
  
  const status = occupancy >= 0.3 && occupancy <= 0.95 ? '✅' : '⚠️';
  
  console.log(`${scenario.name.padEnd(25)} (${scenario.capacity.toLocaleString().padStart(7)} capacity):`);
  console.log(`  Implied Occupancy:   ${occupancyPct}% ${status}`);
  console.log('');
});

console.log('='.repeat(70));
console.log('INTERPRETATION');
console.log('='.repeat(70));

// Calculate what makes sense
const targetOccupancy = 0.55; // Reasonable Q2 occupancy (shoulder season)
const impliedCapacity = (nsoData.q2_monthly_guests * avgStay) / (daysInMonth * targetOccupancy);

console.log(`\nIf we assume ${(targetOccupancy*100).toFixed(0)}% occupancy in Q2 (shoulder season):`);
console.log(`  Implied STR Capacity: ${Math.round(impliedCapacity).toLocaleString()} guests`);

const ourCapacityRatio = ourData.total_str_capacity / impliedCapacity;
console.log(`\nOur Estimate vs. Implied:`);
console.log(`  Our Total STR:       ${ourData.total_str_capacity.toLocaleString()}`);
console.log(`  NSO Implied:         ${Math.round(impliedCapacity).toLocaleString()}`);
console.log(`  Ratio:               ${ourCapacityRatio.toFixed(2)}x`);

if (ourCapacityRatio > 2) {
  console.log(`  Assessment:          ⚠️  Our estimate may be TOO HIGH`);
  console.log(`  Recommendation:      Use more conservative multiplier (×1.2-1.3)`);
} else if (ourCapacityRatio < 0.8) {
  console.log(`  Assessment:          ⚠️  Our estimate may be TOO LOW`);
  console.log(`  Recommendation:      Increase multiplier`);
} else {
  console.log(`  Assessment:          ✅ Reasonable alignment`);
}

console.log('\n' + '='.repeat(70));
console.log('RECOMMENDED ADJUSTMENT');
console.log('='.repeat(70));

// Calculate optimal multiplier
const optimalMultiplier = impliedCapacity / ourData.airbnb_capacity;

console.log(`\nBased on NSO validation:`);
console.log(`  Optimal Multiplier:  ×${optimalMultiplier.toFixed(2)}`);
console.log(`  Current Multiplier:  ×${ourData.multiplier.toFixed(2)}`);

if (Math.abs(optimalMultiplier - ourData.multiplier) < 0.2) {
  console.log(`  Status:              ✅ Current multiplier is GOOD`);
} else {
  console.log(`  Status:              ⚠️  Consider adjusting to ×${optimalMultiplier.toFixed(2)}`);
}

// Adjusted capacity
const adjustedSTR = Math.round(ourData.airbnb_capacity * optimalMultiplier);
console.log(`\nAdjusted Total STR:    ${adjustedSTR.toLocaleString()} guests`);

// Save validation results
const validationResults = {
  validation_date: new Date().toISOString(),
  nso_data: {
    source: 'Q2/2025 Official Statistics',
    monthly_guests: nsoData.q2_monthly_guests,
    period: 'April-June 2025'
  },
  airbnb_data: {
    source: 'Inside Airbnb September 2025',
    capacity: ourData.airbnb_capacity,
    listings: 12570
  },
  validation: {
    assumed_occupancy: targetOccupancy,
    assumed_avg_stay: avgStay,
    nso_implied_capacity: Math.round(impliedCapacity),
    optimal_multiplier: parseFloat(optimalMultiplier.toFixed(2)),
    recommended_str_capacity: adjustedSTR
  },
  confidence: Math.abs(optimalMultiplier - ourData.multiplier) < 0.2 ? 'HIGH' : 'MEDIUM'
};

fs.writeFileSync('nso_airbnb_validation.json', JSON.stringify(validationResults, null, 2));
console.log('\n✅ Validation results saved to nso_airbnb_validation.json');

console.log('\n' + '='.repeat(70));
console.log('NEXT STEPS');
console.log('='.repeat(70));
console.log('\n1. Extract hotel capacity from NSO Table 4');
console.log('2. Extract occupancy rates from NSO Table 3');
console.log('3. Use validated STR capacity');
console.log('4. Calculate total tourist capacity by locality');
console.log('5. Apply seasonal models');
console.log('6. Upload to database');
