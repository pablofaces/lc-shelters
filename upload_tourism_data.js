/**
 * Upload Tourism Data to Database
 * Updates nso_locality_data with tourism capacity and seasonal data
 */

import fs from 'fs';
import { parse } from 'csv-parse/sync';

console.log('📤 Uploading Tourism Data to Database\n');

// Read the CSV
const csvContent = fs.readFileSync('tourism_data_for_upload.csv', 'utf-8');
const data = parse(csvContent, {
  columns: true,
  skip_empty_lines: true
});

console.log(`✅ Loaded ${data.length} localities from CSV\n`);

// Generate SQL UPDATE statements
const sqlStatements = [];

data.forEach((row, index) => {
  const locality = row.locality.replace(/'/g, "''"); // Escape quotes
  
  // Build monthly_tourists JSON
  const monthlyTourists = {
    january: parseInt(row.jan),
    february: parseInt(row.feb),
    march: parseInt(row.mar),
    april: parseInt(row.apr),
    may: parseInt(row.may),
    june: parseInt(row.jun),
    july: parseInt(row.jul),
    august: parseInt(row.aug),
    september: parseInt(row.sep),
    october: parseInt(row.oct),
    november: parseInt(row.nov),
    december: parseInt(row.dec)
  };
  
  // Build seasonal_indices JSON (calculate from monthly tourists and capacity)
  const capacity = parseInt(row.total_capacity);
  const avgOccupancy = 0.65; // Base occupancy
  const seasonalIndices = {};
  
  Object.keys(monthlyTourists).forEach(month => {
    const tourists = monthlyTourists[month];
    const impliedOccupancy = tourists / capacity;
    const index = impliedOccupancy / avgOccupancy;
    seasonalIndices[month] = parseFloat(index.toFixed(2));
  });
  
  const sql = `
UPDATE nso_locality_data SET
  locality_type = '${row.locality_type}',
  airbnb_capacity = ${row.airbnb_capacity},
  hotel_capacity = ${row.hotel_capacity},
  total_tourist_capacity = ${row.total_capacity},
  annual_avg_tourists = ${row.annual_avg_tourists},
  peak_month = '${row.peak_month}',
  low_month = '${row.low_month}',
  monthly_tourists = '${JSON.stringify(monthlyTourists)}'::jsonb,
  seasonal_indices = '${JSON.stringify(seasonalIndices)}'::jsonb,
  updated_at = NOW()
WHERE locality = '${locality}';`;
  
  sqlStatements.push(sql);
  
  // Show progress
  if ((index + 1) % 10 === 0) {
    console.log(`  Generated SQL for ${index + 1}/${data.length} localities...`);
  }
});

console.log(`\n✅ Generated ${sqlStatements.length} UPDATE statements\n`);

// Save to file
const fullSQL = sqlStatements.join('\n\n');
fs.writeFileSync('upload_tourism_data.sql', fullSQL);

console.log('✅ Saved to upload_tourism_data.sql');

// Also save in batches for easier execution
const batchSize = 10;
const batches = [];

for (let i = 0; i < sqlStatements.length; i += batchSize) {
  const batch = sqlStatements.slice(i, i + batchSize);
  batches.push(batch.join('\n\n'));
}

console.log(`✅ Created ${batches.length} batches of ${batchSize} statements each\n`);

// Save first batch as example
fs.writeFileSync('upload_tourism_batch1.sql', batches[0]);
console.log('✅ Saved first batch to upload_tourism_batch1.sql');

// Show sample
console.log('\n' + '='.repeat(70));
console.log('SAMPLE UPDATE STATEMENT');
console.log('='.repeat(70));
console.log(sqlStatements[0]);

console.log('\n' + '='.repeat(70));
console.log('SUMMARY');
console.log('='.repeat(70));
console.log(`\nTotal localities: ${data.length}`);
console.log(`SQL statements: ${sqlStatements.length}`);
console.log(`Batches: ${batches.length}`);
console.log(`\nFiles created:`);
console.log(`  - upload_tourism_data.sql (all statements)`);
console.log(`  - upload_tourism_batch1.sql (first 10)`);

console.log('\n\n🎯 READY TO UPLOAD!');
console.log('\nYou can now run these SQL statements in Supabase');
console.log('Or I can execute them via the MCP connection');
