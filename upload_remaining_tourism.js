/**
 * Upload Remaining Tourism Data
 * Creates optimized batches for MCP upload
 */

import fs from 'fs';
import { parse } from 'csv-parse/sync';

console.log('📤 Creating Optimized Upload Batches\n');

const csvContent = fs.readFileSync('tourism_data_for_upload.csv', 'utf-8');
const data = parse(csvContent, {
  columns: true,
  skip_empty_lines: true
});

// Check which are already uploaded
const uploaded = ['Tas-Sliema', 'San Pawl Il-Baħar', 'San Ġiljan', 'Il-Gżira', 'Il-Mellieħa', 'Valletta', 'Is-Swieqi', 'Marsaskala'];

const remaining = data.filter(row => !uploaded.includes(row.locality));

console.log(`✅ Already uploaded: ${uploaded.length}`);
console.log(`⏳ Remaining: ${remaining.length}\n`);

// Create batches of 10
const batchSize = 10;
const batches = [];

for (let i = 0; i < remaining.length; i += batchSize) {
  const batch = remaining.slice(i, i + batchSize);
  batches.push(batch);
}

console.log(`📦 Created ${batches.length} batches of up to ${batchSize} localities each\n`);

// Generate SQL for each batch
batches.forEach((batch, batchIndex) => {
  const updates = batch.map(row => {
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
    
    return `UPDATE nso_locality_data SET locality_type = '${row.locality_type}', airbnb_capacity = ${row.airbnb_capacity}, hotel_capacity = ${row.hotel_capacity}, total_tourist_capacity = ${row.total_capacity}, annual_avg_tourists = ${row.annual_avg_tourists}, peak_month = '${row.peak_month}', low_month = '${row.low_month}', monthly_tourists = '${JSON.stringify(monthlyTourists)}'::jsonb, seasonal_indices = '${JSON.stringify(seasonalIndices)}'::jsonb, updated_at = NOW() WHERE locality = '${locality}';`;
  });
  
  const batchSQL = updates.join('\n\n') + '\n\nSELECT COUNT(*) as updated FROM nso_locality_data WHERE monthly_tourists IS NOT NULL;';
  
  fs.writeFileSync(`upload_batch_${batchIndex + 1}.sql`, batchSQL);
  
  console.log(`✅ Batch ${batchIndex + 1}: ${batch.length} localities`);
  batch.forEach(row => console.log(`   - ${row.locality}`));
  console.log('');
});

console.log(`\n📁 Generated ${batches.length} SQL batch files`);
console.log('\nFiles created:');
batches.forEach((_, i) => {
  console.log(`  - upload_batch_${i + 1}.sql`);
});

console.log('\n🚀 Ready to upload remaining batches via MCP!');
