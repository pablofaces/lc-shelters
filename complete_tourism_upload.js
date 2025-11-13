/**
 * Complete Tourism Data Upload
 * Uploads all 68 localities to database via Supabase MCP
 */

import fs from 'fs';
import { parse } from 'csv-parse/sync';

console.log('🚀 Complete Tourism Data Upload\n');

// Read CSV
const csvContent = fs.readFileSync('tourism_data_for_upload.csv', 'utf-8');
const data = parse(csvContent, {
  columns: true,
  skip_empty_lines: true
});

console.log(`📊 Total localities to upload: ${data.length}\n`);

// Generate single transaction SQL
const updates = [];

data.forEach((row) => {
  const locality = row.locality.replace(/'/g, "''");
  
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
  
  const capacity = parseInt(row.total_capacity);
  const avgOccupancy = 0.65;
  const seasonalIndices = {};
  
  Object.keys(monthlyTourists).forEach(month => {
    const tourists = monthlyTourists[month];
    const impliedOccupancy = tourists / capacity;
    const index = impliedOccupancy / avgOccupancy;
    seasonalIndices[month] = parseFloat(index.toFixed(2));
  });
  
  updates.push(`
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
WHERE locality = '${locality}';`);
});

// Create transaction SQL
const transactionSQL = `
BEGIN;

${updates.join('\n\n')}

COMMIT;
`;

fs.writeFileSync('complete_tourism_upload.sql', transactionSQL);

console.log('✅ Generated complete upload SQL');
console.log(`   Total updates: ${updates.length}`);
console.log(`   File: complete_tourism_upload.sql`);

console.log('\n📊 Summary by Locality Type:');
const byType = {};
data.forEach(row => {
  byType[row.locality_type] = (byType[row.locality_type] || 0) + 1;
});

Object.entries(byType).forEach(([type, count]) => {
  console.log(`   ${type}: ${count} localities`);
});

console.log('\n✅ Ready to upload all 68 localities!');
console.log('\nThis SQL file can be executed via Supabase MCP or directly in Supabase SQL editor');
