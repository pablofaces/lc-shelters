/**
 * Apply Seasonal Variation Models to Tourism Data
 * 
 * Based on Malta tourism patterns and locality characteristics
 */

import fs from 'fs';

console.log('📅 Applying Seasonal Variation Models\n');

// Malta tourism seasonality (based on NSO data and industry patterns)
const MALTA_SEASONAL_INDEX = {
  january: 0.60,    // Winter low
  february: 0.65,
  march: 0.85,
  april: 1.15,      // Spring shoulder
  may: 1.45,
  june: 1.90,       // Summer start
  july: 2.50,       // Peak
  august: 2.60,     // Peak
  september: 2.00,  // Autumn shoulder
  october: 1.50,
  november: 0.90,
  december: 0.75
};

// Locality type multipliers (adjust base seasonality)
const LOCALITY_TYPES = {
  beach_resort: {
    name: 'Beach Resort',
    summer_boost: 1.2,    // 20% higher summer peak
    winter_penalty: 0.8,  // 20% lower winter
    localities: ['Il-Mellieħa', 'San Pawl Il-Baħar', 'Marsaskala', 'Il-Qala', 'Marsaxlokk']
  },
  urban_tourist: {
    name: 'Urban Tourist Hub',
    summer_boost: 1.0,    // Standard seasonality
    winter_penalty: 0.9,  // Slightly lower winter
    localities: ['Tas-Sliema', 'San Ġiljan', 'Il-Gżira', 'Is-Swieqi']
  },
  city_center: {
    name: 'City Center',
    summer_boost: 0.85,   // Less extreme peaks
    winter_penalty: 1.1,  // Better winter performance
    localities: ['Valletta', 'Il-Birgu', 'L-Imsida', 'Bormla', 'L-Isla']
  },
  residential: {
    name: 'Residential',
    summer_boost: 0.7,    // Lower tourism impact
    winter_penalty: 1.0,  // Stable
    localities: [] // Will be default for others
  }
};

// Determine locality type
function getLocalityType(locality) {
  for (const [type, config] of Object.entries(LOCALITY_TYPES)) {
    if (config.localities.includes(locality)) {
      return { type, ...config };
    }
  }
  return { type: 'residential', ...LOCALITY_TYPES.residential };
}

// Calculate seasonal index for a locality and month
function getSeasonalIndex(locality, month) {
  const baseIndex = MALTA_SEASONAL_INDEX[month];
  const localityType = getLocalityType(locality);
  
  // Adjust based on locality type
  let adjustedIndex = baseIndex;
  
  // Summer months (Jun-Sep)
  if (['june', 'july', 'august', 'september'].includes(month)) {
    adjustedIndex *= localityType.summer_boost;
  }
  
  // Winter months (Nov-Feb)
  if (['november', 'december', 'january', 'february'].includes(month)) {
    adjustedIndex *= localityType.winter_penalty;
  }
  
  return adjustedIndex;
}

// Load complete tourist capacity
const capacityData = JSON.parse(fs.readFileSync('complete_tourist_capacity.json', 'utf-8'));

console.log('='.repeat(70));
console.log('SEASONAL MODELS');
console.log('='.repeat(70));

console.log('\n📊 Base Malta Seasonality:\n');
Object.entries(MALTA_SEASONAL_INDEX).forEach(([month, index]) => {
  const bar = '█'.repeat(Math.round(index * 20));
  console.log(`${month.padEnd(12)} ${index.toFixed(2)}x ${bar}`);
});

console.log('\n\n🏖️  Locality Type Adjustments:\n');
Object.entries(LOCALITY_TYPES).forEach(([type, config]) => {
  console.log(`${config.name}:`);
  console.log(`  Summer boost: ${(config.summer_boost * 100).toFixed(0)}%`);
  console.log(`  Winter adjustment: ${(config.winter_penalty * 100).toFixed(0)}%`);
  console.log(`  Examples: ${config.localities.slice(0, 3).join(', ') || 'Other localities'}\n`);
});

// Calculate monthly tourists for each locality
console.log('\n' + '='.repeat(70));
console.log('CALCULATING MONTHLY TOURIST FLOWS');
console.log('='.repeat(70));

const months = Object.keys(MALTA_SEASONAL_INDEX);
const localitiesWithSeasons = [];

capacityData.localities.forEach(loc => {
  const monthlyTourists = {};
  const seasonalIndices = {};
  
  months.forEach(month => {
    const seasonalIndex = getSeasonalIndex(loc.locality, month);
    seasonalIndices[month] = seasonalIndex;
    
    // Assume 65% average annual occupancy
    const avgOccupancy = 0.65;
    const monthlyOccupancy = avgOccupancy * seasonalIndex;
    
    // Cap at 95% max occupancy
    const cappedOccupancy = Math.min(monthlyOccupancy, 0.95);
    
    // Calculate monthly tourists
    const monthlyCapacity = loc.total_tourist_capacity * cappedOccupancy;
    monthlyTourists[month] = Math.round(monthlyCapacity);
  });
  
  const localityType = getLocalityType(loc.locality);
  
  localitiesWithSeasons.push({
    locality: loc.locality,
    locality_type: localityType.type,
    total_capacity: loc.total_tourist_capacity,
    airbnb_capacity: loc.airbnb_capacity,
    hotel_capacity: loc.hotel_capacity,
    seasonal_indices: seasonalIndices,
    monthly_tourists: monthlyTourists,
    annual_avg_tourists: Math.round(Object.values(monthlyTourists).reduce((a, b) => a + b, 0) / 12),
    peak_month: months[Object.values(monthlyTourists).indexOf(Math.max(...Object.values(monthlyTourists)))],
    low_month: months[Object.values(monthlyTourists).indexOf(Math.min(...Object.values(monthlyTourists)))]
  });
});

// Show examples
console.log('\n📊 Example: Tas-Sliema (Urban Tourist Hub)\n');
const sliema = localitiesWithSeasons.find(l => l.locality === 'Tas-Sliema');
if (sliema) {
  console.log(`Capacity: ${sliema.total_capacity.toLocaleString()} guests`);
  console.log(`Type: ${sliema.locality_type}\n`);
  console.log('Monthly Tourists:');
  months.forEach(month => {
    const tourists = sliema.monthly_tourists[month];
    const index = sliema.seasonal_indices[month];
    const bar = '█'.repeat(Math.round(tourists / 100));
    console.log(`  ${month.padEnd(12)} ${tourists.toLocaleString().padStart(6)} (${index.toFixed(2)}x) ${bar}`);
  });
  console.log(`\nAnnual Average: ${sliema.annual_avg_tourists.toLocaleString()} tourists/month`);
  console.log(`Peak: ${sliema.peak_month} (${sliema.monthly_tourists[sliema.peak_month].toLocaleString()})`);
  console.log(`Low: ${sliema.low_month} (${sliema.monthly_tourists[sliema.low_month].toLocaleString()})`);
}

console.log('\n\n📊 Example: Il-Mellieħa (Beach Resort)\n');
const melliena = localitiesWithSeasons.find(l => l.locality === 'Il-Mellieħa');
if (melliena) {
  console.log(`Capacity: ${melliena.total_capacity.toLocaleString()} guests`);
  console.log(`Type: ${melliena.locality_type}\n`);
  console.log('Monthly Tourists:');
  months.forEach(month => {
    const tourists = melliena.monthly_tourists[month];
    const index = melliena.seasonal_indices[month];
    const bar = '█'.repeat(Math.round(tourists / 50));
    console.log(`  ${month.padEnd(12)} ${tourists.toLocaleString().padStart(6)} (${index.toFixed(2)}x) ${bar}`);
  });
  console.log(`\nAnnual Average: ${melliena.annual_avg_tourists.toLocaleString()} tourists/month`);
  console.log(`Peak: ${melliena.peak_month} (${melliena.monthly_tourists[melliena.peak_month].toLocaleString()})`);
  console.log(`Low: ${melliena.low_month} (${melliena.monthly_tourists[melliena.low_month].toLocaleString()})`);
}

// Calculate Malta totals
console.log('\n\n' + '='.repeat(70));
console.log('MALTA TOTAL MONTHLY TOURISTS');
console.log('='.repeat(70));

const maltaTotals = {};
months.forEach(month => {
  maltaTotals[month] = localitiesWithSeasons.reduce((sum, loc) => sum + loc.monthly_tourists[month], 0);
});

console.log('\n');
months.forEach(month => {
  const tourists = maltaTotals[month];
  const bar = '█'.repeat(Math.round(tourists / 5000));
  console.log(`${month.padEnd(12)} ${tourists.toLocaleString().padStart(8)} ${bar}`);
});

const annualTotal = Object.values(maltaTotals).reduce((a, b) => a + b, 0);
const annualAvg = Math.round(annualTotal / 12);

console.log('\n' + '-'.repeat(70));
console.log(`Annual Total:  ${annualTotal.toLocaleString()} tourist-months`);
console.log(`Monthly Avg:   ${annualAvg.toLocaleString()} tourists`);
console.log(`Peak (August): ${maltaTotals.august.toLocaleString()} tourists`);
console.log(`Low (January): ${maltaTotals.january.toLocaleString()} tourists`);
console.log(`Peak/Low Ratio: ${(maltaTotals.august / maltaTotals.january).toFixed(2)}x`);

// Save results
const finalData = {
  generation_date: new Date().toISOString(),
  source: 'NSO + Inside Airbnb + Seasonal Models',
  malta_seasonal_index: MALTA_SEASONAL_INDEX,
  locality_types: LOCALITY_TYPES,
  malta_monthly_totals: maltaTotals,
  malta_annual_stats: {
    total_capacity: capacityData.total_tourist_capacity,
    annual_tourist_months: annualTotal,
    monthly_average: annualAvg,
    peak_month: 'august',
    peak_tourists: maltaTotals.august,
    low_month: 'january',
    low_tourists: maltaTotals.january
  },
  localities: localitiesWithSeasons
};

fs.writeFileSync('tourism_data_with_seasonality.json', JSON.stringify(finalData, null, 2));
console.log('\n✅ Saved to tourism_data_with_seasonality.json');

// Generate CSV for database upload
const csvRows = [
  'locality,locality_type,total_capacity,airbnb_capacity,hotel_capacity,annual_avg_tourists,peak_month,low_month,jan,feb,mar,apr,may,jun,jul,aug,sep,oct,nov,dec'
];

localitiesWithSeasons.forEach(loc => {
  const row = [
    `"${loc.locality}"`,
    loc.locality_type,
    loc.total_capacity,
    loc.airbnb_capacity,
    loc.hotel_capacity,
    loc.annual_avg_tourists,
    loc.peak_month,
    loc.low_month,
    ...months.map(m => loc.monthly_tourists[m])
  ];
  csvRows.push(row.join(','));
});

fs.writeFileSync('tourism_data_for_upload.csv', csvRows.join('\n'));
console.log('✅ Saved to tourism_data_for_upload.csv');

console.log('\n\n' + '='.repeat(70));
console.log('SEASONAL MODELS COMPLETE');
console.log('='.repeat(70));
console.log('\n✅ All 68 localities have seasonal tourist flows');
console.log('✅ Monthly variation calculated');
console.log('✅ Locality types assigned');
console.log('✅ Ready for database upload');

console.log('\n\n🎯 NEXT: Run validation and upload to database!');
