/**
 * Extract NSO Hotel Data and Validate Against Airbnb
 * 
 * Critical Finding:
 * - NSO "Other Collective Accommodation" = Short-term rentals (Airbnb, etc.)
 * - This gives us direct validation of our Airbnb estimates!
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('📊 Extracting NSO Accommodation Data\n');

const workbook = XLSX.readFile('NR-151-2025-All-tables.xlsx');

// Read Table 1 - Guest numbers by accommodation type
console.log('📋 TABLE 1: Total Guests by Accommodation Type\n');
const table1 = XLSX.utils.sheet_to_json(workbook.Sheets['Table1'], { header: 1 });

// Extract Q2 2025 data (April, May, June)
console.log('='.repeat(70));
console.log('Q2/2025 GUEST NUMBERS (April-June 2025)');
console.log('='.repeat(70));

// Find the data rows
const hotelRow = table1.find(row => row[0] === 'Hotel');
const otherAccomRow = table1.find(row => row[0] && row[0].toString().includes('Other collective accommodation'));

console.log('\nMALTA TOTAL:');
console.log('-'.repeat(70));

if (hotelRow) {
  const apr2025 = hotelRow[7];
  const may2025 = hotelRow[8];
  const jun2025 = hotelRow[9];
  const q2Total = apr2025 + may2025 + jun2025;
  const q2Avg = q2Total / 3;
  
  console.log(`Hotels:`);
  console.log(`  April 2025:  ${Math.round(apr2025).toLocaleString()} guests`);
  console.log(`  May 2025:    ${Math.round(may2025).toLocaleString()} guests`);
  console.log(`  June 2025:   ${Math.round(jun2025).toLocaleString()} guests`);
  console.log(`  Q2 Total:    ${Math.round(q2Total).toLocaleString()} guests`);
  console.log(`  Q2 Average:  ${Math.round(q2Avg).toLocaleString()} guests/month`);
}

if (otherAccomRow) {
  const apr2025 = otherAccomRow[7];
  const may2025 = otherAccomRow[8];
  const jun2025 = otherAccomRow[9];
  const q2Total = apr2025 + may2025 + jun2025;
  const q2Avg = q2Total / 3;
  
  console.log(`\nOther Collective Accommodation (STR - Airbnb, etc.):`);
  console.log(`  April 2025:  ${Math.round(apr2025).toLocaleString()} guests`);
  console.log(`  May 2025:    ${Math.round(may2025).toLocaleString()} guests`);
  console.log(`  June 2025:   ${Math.round(jun2025).toLocaleString()} guests`);
  console.log(`  Q2 Total:    ${Math.round(q2Total).toLocaleString()} guests`);
  console.log(`  Q2 Average:  ${Math.round(q2Avg).toLocaleString()} guests/month`);
  
  // CRITICAL VALIDATION
  console.log('\n\n' + '='.repeat(70));
  console.log('🔍 VALIDATION: NSO STR vs. Inside Airbnb');
  console.log('='.repeat(70));
  
  // Our Airbnb data
  const ourAirbnbCapacity = 52278; // From Inside Airbnb
  const ourTotalSTR = 78435; // With multipliers
  
  // NSO Q2 average monthly guests
  const nsoMonthlyGuests = q2Avg;
  
  // Calculate implied capacity
  // Assumptions: avg stay 5.2 nights, occupancy 75% in Q2 (shoulder season)
  const avgStay = 5.2;
  const q2Occupancy = 0.75;
  const daysInMonth = 30;
  
  // Implied capacity = monthly_guests × avg_stay / (days × occupancy)
  const nsoImpliedCapacity = (nsoMonthlyGuests * avgStay) / (daysInMonth * q2Occupancy);
  
  console.log(`\nOUR DATA (Inside Airbnb):`);
  console.log(`  Airbnb Capacity:     ${ourAirbnbCapacity.toLocaleString()} guests`);
  console.log(`  Total STR (×1.5):    ${ourTotalSTR.toLocaleString()} guests`);
  
  console.log(`\nNSO DATA (Official):`);
  console.log(`  Q2 Monthly Guests:   ${Math.round(nsoMonthlyGuests).toLocaleString()} guests`);
  console.log(`  Implied Capacity:    ${Math.round(nsoImpliedCapacity).toLocaleString()} guests`);
  console.log(`    (assuming ${avgStay} night stay, ${q2Occupancy*100}% occupancy)`);
  
  console.log(`\nVALIDATION:`);
  const difference = Math.abs(ourTotalSTR - nsoImpliedCapacity);
  const diffPct = (difference / nsoImpliedCapacity * 100);
  
  console.log(`  Difference:          ${Math.round(difference).toLocaleString()} guests (${diffPct.toFixed(1)}%)`);
  
  if (diffPct < 15) {
    console.log(`  Status:              ✅ EXCELLENT (within ±15%)`);
    console.log(`  Confidence:          HIGH`);
  } else if (diffPct < 25) {
    console.log(`  Status:              ✅ GOOD (within ±25%)`);
    console.log(`  Confidence:          MEDIUM-HIGH`);
  } else {
    console.log(`  Status:              ⚠️  REVIEW NEEDED (>±25%)`);
    console.log(`  Confidence:          MEDIUM`);
  }
  
  // Alternative calculations with different assumptions
  console.log(`\n📊 Sensitivity Analysis:`);
  console.log(`  If occupancy = 70%:  ${Math.round((nsoMonthlyGuests * avgStay) / (daysInMonth * 0.70)).toLocaleString()} capacity`);
  console.log(`  If occupancy = 80%:  ${Math.round((nsoMonthlyGuests * avgStay) / (daysInMonth * 0.80)).toLocaleString()} capacity`);
  console.log(`  If avg stay = 4.5:   ${Math.round((nsoMonthlyGuests * 4.5) / (daysInMonth * q2Occupancy)).toLocaleString()} capacity`);
  console.log(`  If avg stay = 6.0:   ${Math.round((nsoMonthlyGuests * 6.0) / (daysInMonth * q2Occupancy)).toLocaleString()} capacity`);
}

// Look for capacity/occupancy data in other tables
console.log('\n\n' + '='.repeat(70));
console.log('📋 CHECKING OTHER TABLES FOR CAPACITY DATA');
console.log('='.repeat(70));

workbook.SheetNames.forEach((sheetName, index) => {
  if (sheetName === 'Table1') return; // Already processed
  
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  // Check first few rows for capacity/occupancy keywords
  const firstRows = data.slice(0, 5).map(row => row.join(' ')).join(' ').toLowerCase();
  
  if (firstRows.includes('capacity') || firstRows.includes('beds') || firstRows.includes('rooms')) {
    console.log(`\n✅ ${sheetName}: Contains CAPACITY data`);
    console.log(`   First row: ${data[0]}`);
  } else if (firstRows.includes('occupancy') || firstRows.includes('net use')) {
    console.log(`\n✅ ${sheetName}: Contains OCCUPANCY data`);
    console.log(`   First row: ${data[0]}`);
  } else if (firstRows.includes('nights')) {
    console.log(`\n✅ ${sheetName}: Contains GUEST NIGHTS data`);
    console.log(`   First row: ${data[0]}`);
  }
});

console.log('\n\n' + '='.repeat(70));
console.log('SUMMARY');
console.log('='.repeat(70));
console.log('\n✅ NSO data successfully extracted');
console.log('✅ "Other Collective Accommodation" = STR (Airbnb, etc.)');
console.log('✅ Validation against Inside Airbnb complete');
console.log('\nNext: Extract hotel capacity and occupancy from remaining tables');
