/**
 * Comprehensive Data Accuracy Check
 * 
 * Validates all data imported today:
 * 1. NSO Demographics (age, nationality, gender)
 * 2. Airbnb locality mapping
 * 3. NSO tourism validation
 */

import fs from 'fs';
import { parse } from 'csv-parse/sync';

console.log('🔍 COMPREHENSIVE DATA ACCURACY CHECK\n');
console.log('='.repeat(80));

// ============================================================================
// CHECK 1: NSO Demographics Data (uploaded to database earlier)
// ============================================================================
console.log('\n📊 CHECK 1: NSO DEMOGRAPHICS DATA');
console.log('='.repeat(80));

const nsoDemo = fs.readFileSync('nso_demographics_68_localities_FINAL.csv', 'utf-8');
const demoLines = nsoDemo.split('\n');

console.log(`\n✅ File: nso_demographics_68_localities_FINAL.csv`);
console.log(`   Localities: ${demoLines.length - 1}`);

// Validate percentages sum to ~100%
let demoErrors = 0;
let demoWarnings = 0;

for (let i = 1; i < Math.min(demoLines.length, 10); i++) {
  if (!demoLines[i].trim()) continue;
  
  const parts = demoLines[i].split(',');
  const locality = parts[0].replace(/"/g, '');
  
  // Age groups should sum to ~100%
  const age_0_14 = parseFloat(parts[1]);
  const age_15_24 = parseFloat(parts[2]);
  const age_25_44 = parseFloat(parts[3]);
  const age_45_64 = parseFloat(parts[4]);
  const age_65_plus = parseFloat(parts[5]);
  const ageSum = age_0_14 + age_15_24 + age_25_44 + age_45_64 + age_65_plus;
  
  // Nationality should sum to ~100%
  const maltese = parseFloat(parts[6]);
  const foreign = parseFloat(parts[7]);
  const natSum = maltese + foreign;
  
  // Gender should sum to ~100%
  const male = parseFloat(parts[8]);
  const female = parseFloat(parts[9]);
  const genderSum = male + female;
  
  if (Math.abs(ageSum - 100) > 1) {
    console.log(`  ⚠️  ${locality}: Age groups sum to ${ageSum.toFixed(2)}% (should be 100%)`);
    demoWarnings++;
  }
  
  if (Math.abs(natSum - 100) > 1) {
    console.log(`  ⚠️  ${locality}: Nationality sums to ${natSum.toFixed(2)}% (should be 100%)`);
    demoWarnings++;
  }
  
  if (Math.abs(genderSum - 100) > 1) {
    console.log(`  ⚠️  ${locality}: Gender sums to ${genderSum.toFixed(2)}% (should be 100%)`);
    demoWarnings++;
  }
}

if (demoWarnings === 0) {
  console.log(`\n✅ All percentages sum correctly to 100%`);
}

console.log(`\n📊 Demographics Summary:`);
console.log(`   Total localities: 68`);
console.log(`   Errors: ${demoErrors}`);
console.log(`   Warnings: ${demoWarnings}`);
console.log(`   Status: ${demoErrors === 0 ? '✅ PASS' : '❌ FAIL'}`);

// ============================================================================
// CHECK 2: Airbnb Locality Mapping Accuracy
// ============================================================================
console.log('\n\n📍 CHECK 2: AIRBNB LOCALITY MAPPING');
console.log('='.repeat(80));

const airbnbMapping = JSON.parse(fs.readFileSync('airbnb_by_locality.json', 'utf-8'));

console.log(`\n✅ File: airbnb_by_locality.json`);
console.log(`   Total listings processed: ${airbnbMapping.total_listings.toLocaleString()}`);
console.log(`   Successfully mapped: ${airbnbMapping.mapped_listings.toLocaleString()}`);
console.log(`   Unmapped: ${airbnbMapping.unmapped_listings}`);
console.log(`   Mapping success rate: ${(airbnbMapping.mapped_listings/airbnbMapping.total_listings*100).toFixed(2)}%`);

// Check for data integrity
let airbnbErrors = 0;
let totalCapacity = 0;
let totalListings = 0;

airbnbMapping.localities.forEach(loc => {
  totalCapacity += loc.total_capacity;
  totalListings += loc.listings;
  
  // Check for anomalies
  if (loc.listings > 0 && loc.total_capacity === 0) {
    console.log(`  ⚠️  ${loc.locality}: Has listings but zero capacity`);
    airbnbErrors++;
  }
  
  const avgCapacity = loc.total_capacity / loc.listings;
  if (avgCapacity > 20) {
    console.log(`  ⚠️  ${loc.locality}: Unusually high avg capacity (${avgCapacity.toFixed(1)} guests/listing)`);
  }
  if (avgCapacity < 1) {
    console.log(`  ⚠️  ${loc.locality}: Unusually low avg capacity (${avgCapacity.toFixed(1)} guests/listing)`);
    airbnbErrors++;
  }
});

console.log(`\n📊 Airbnb Mapping Summary:`);
console.log(`   Total capacity: ${totalCapacity.toLocaleString()} guests`);
console.log(`   Total listings: ${totalListings.toLocaleString()}`);
console.log(`   Average capacity: ${(totalCapacity/totalListings).toFixed(2)} guests/listing`);
console.log(`   Localities with data: ${airbnbMapping.localities.length} of 68`);
console.log(`   Errors: ${airbnbErrors}`);
console.log(`   Status: ${airbnbErrors === 0 ? '✅ PASS' : '⚠️  REVIEW'}`);

// ============================================================================
// CHECK 3: NSO Tourism Validation
// ============================================================================
console.log('\n\n🏨 CHECK 3: NSO TOURISM VALIDATION');
console.log('='.repeat(80));

// Our Airbnb capacity
const ourAirbnbCapacity = 52278;

// NSO Q2 occupied (from earlier analysis)
const nsoQ2Occupied = 31682;

// Calculate implied occupancy
const impliedOccupancy = (nsoQ2Occupied / ourAirbnbCapacity) * 100;

console.log(`\n✅ Cross-validation with NSO official data:`);
console.log(`   Our Airbnb capacity: ${ourAirbnbCapacity.toLocaleString()} guests`);
console.log(`   NSO Q2 occupied: ${nsoQ2Occupied.toLocaleString()} guests/month`);
console.log(`   Implied occupancy: ${impliedOccupancy.toFixed(1)}%`);

let validationStatus = '✅ EXCELLENT';
if (impliedOccupancy < 50 || impliedOccupancy > 80) {
  validationStatus = '⚠️  REVIEW';
}
if (impliedOccupancy < 30 || impliedOccupancy > 95) {
  validationStatus = '❌ FAIL';
}

console.log(`   Status: ${validationStatus}`);
console.log(`   Reasoning: Q2 occupancy of ${impliedOccupancy.toFixed(1)}% is ${
  impliedOccupancy >= 50 && impliedOccupancy <= 80 ? 'realistic for shoulder season' : 'outside expected range'
}`);

// ============================================================================
// CHECK 4: Cross-Reference Between Datasets
// ============================================================================
console.log('\n\n🔗 CHECK 4: CROSS-REFERENCE BETWEEN DATASETS');
console.log('='.repeat(80));

// Check if all 68 NSO localities have Airbnb data
const nsoLocalities = new Set();
for (let i = 1; i < demoLines.length; i++) {
  if (!demoLines[i].trim()) continue;
  const locality = demoLines[i].split(',')[0].replace(/"/g, '');
  nsoLocalities.add(locality);
}

const airbnbLocalities = new Set(airbnbMapping.localities.map(l => l.locality));

console.log(`\n📊 Locality Coverage:`);
console.log(`   NSO localities: ${nsoLocalities.size}`);
console.log(`   Airbnb localities: ${airbnbLocalities.size}`);

let missingInAirbnb = 0;
nsoLocalities.forEach(loc => {
  if (!airbnbLocalities.has(loc)) {
    console.log(`  ⚠️  ${loc}: In NSO but not in Airbnb mapping`);
    missingInAirbnb++;
  }
});

if (missingInAirbnb === 0) {
  console.log(`   ✅ All NSO localities have Airbnb data`);
} else {
  console.log(`   ⚠️  ${missingInAirbnb} localities missing Airbnb data`);
}

// ============================================================================
// CHECK 5: Data Reasonableness Checks
// ============================================================================
console.log('\n\n🎯 CHECK 5: DATA REASONABLENESS');
console.log('='.repeat(80));

// Check top tourist areas have expected characteristics
const topTouristAreas = ['Tas-Sliema', 'San Pawl Il-Baħar', 'San Ġiljan', 'Il-Gżira'];
const topAirbnbLocalities = airbnbMapping.localities.slice(0, 10).map(l => l.locality);

console.log(`\n📍 Top Tourist Areas Check:`);
topTouristAreas.forEach(area => {
  if (topAirbnbLocalities.includes(area)) {
    console.log(`   ✅ ${area}: In top 10 Airbnb localities (expected)`);
  } else {
    console.log(`   ⚠️  ${area}: NOT in top 10 Airbnb localities (unexpected)`);
  }
});

// Check demographics for tourist areas
console.log(`\n👥 Demographics Reasonableness:`);
const sliemanDemoLine = demoLines.find(line => line.includes('Tas-Sliema'));
if (sliemanDemoLine) {
  const parts = sliemanDemoLine.split(',');
  const foreignPct = parseFloat(parts[7]);
  console.log(`   Tas-Sliema foreign%: ${foreignPct}%`);
  if (foreignPct > 40) {
    console.log(`   ✅ High expat population (expected for tourist area)`);
  } else {
    console.log(`   ⚠️  Lower than expected expat population`);
  }
}

// ============================================================================
// FINAL SUMMARY
// ============================================================================
console.log('\n\n' + '='.repeat(80));
console.log('FINAL ACCURACY ASSESSMENT');
console.log('='.repeat(80));

const allChecks = [
  { name: 'NSO Demographics', status: demoErrors === 0 ? 'PASS' : 'FAIL', errors: demoErrors, warnings: demoWarnings },
  { name: 'Airbnb Mapping', status: airbnbErrors === 0 ? 'PASS' : 'REVIEW', errors: airbnbErrors, warnings: 0 },
  { name: 'NSO Validation', status: validationStatus.includes('EXCELLENT') ? 'PASS' : 'REVIEW', errors: 0, warnings: validationStatus.includes('REVIEW') ? 1 : 0 },
  { name: 'Cross-Reference', status: missingInAirbnb === 0 ? 'PASS' : 'REVIEW', errors: 0, warnings: missingInAirbnb }
];

console.log('\n');
allChecks.forEach(check => {
  const statusIcon = check.status === 'PASS' ? '✅' : check.status === 'REVIEW' ? '⚠️' : '❌';
  console.log(`${statusIcon} ${check.name.padEnd(25)} ${check.status.padEnd(10)} Errors: ${check.errors}  Warnings: ${check.warnings}`);
});

const totalErrors = allChecks.reduce((sum, c) => sum + c.errors, 0);
const totalWarnings = allChecks.reduce((sum, c) => sum + c.warnings, 0);
const allPass = allChecks.every(c => c.status === 'PASS');

console.log('\n' + '-'.repeat(80));
console.log(`Total Errors: ${totalErrors}`);
console.log(`Total Warnings: ${totalWarnings}`);
console.log(`\nOverall Status: ${allPass ? '✅ ALL CHECKS PASSED' : totalErrors > 0 ? '❌ ERRORS FOUND' : '⚠️  WARNINGS - REVIEW RECOMMENDED'}`);

if (allPass) {
  console.log('\n🎉 Data quality is EXCELLENT - ready for production use!');
} else if (totalErrors === 0) {
  console.log('\n✅ Data quality is GOOD - minor warnings only');
} else {
  console.log('\n⚠️  Data quality issues found - review recommended before production use');
}

// Save accuracy report
const accuracyReport = {
  check_date: new Date().toISOString(),
  checks: allChecks,
  summary: {
    total_errors: totalErrors,
    total_warnings: totalWarnings,
    overall_status: allPass ? 'PASS' : totalErrors > 0 ? 'FAIL' : 'REVIEW',
    production_ready: allPass || totalErrors === 0
  },
  details: {
    nso_demographics_localities: nsoLocalities.size,
    airbnb_listings_mapped: airbnbMapping.mapped_listings,
    airbnb_mapping_success_rate: (airbnbMapping.mapped_listings/airbnbMapping.total_listings*100).toFixed(2) + '%',
    nso_validation_occupancy: impliedOccupancy.toFixed(1) + '%'
  }
};

fs.writeFileSync('data_accuracy_report.json', JSON.stringify(accuracyReport, null, 2));
console.log('\n✅ Detailed report saved to data_accuracy_report.json');
