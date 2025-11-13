/**
 * Generate all remaining SQL updates
 */

import fs from 'fs';

const csvContent = fs.readFileSync('nso_demographics_68_localities_FINAL.csv', 'utf-8');
const lines = csvContent.split('\n');

const updates = [];

for (let i = 21; i < lines.length; i++) {  // Start from line 21 (skipping first 20)
  if (!lines[i].trim()) continue;
  
  const parts = lines[i].split(',');
  const locality = parts[0].replace(/"/g, '').replace(/'/g, "''");  // Escape quotes
  
  const sql = `UPDATE nso_locality_data SET age_0_14_pct=${parts[1]},age_15_24_pct=${parts[2]},age_25_44_pct=${parts[3]},age_45_64_pct=${parts[4]},age_65_plus_pct=${parts[5]},maltese_pct=${parts[6]},foreign_pct=${parts[7]},male_pct=${parts[8]},female_pct=${parts[9]} WHERE locality='${locality}';`;
  
  updates.push(sql);
}

console.log(updates.join('\n'));
console.log(`\n-- Total: ${updates.length} updates`);
