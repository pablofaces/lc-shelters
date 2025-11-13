/**
 * Generate SQL UPDATE statements for demographics data
 */

import fs from 'fs';

const csvContent = fs.readFileSync('nso_demographics_68_localities_FINAL.csv', 'utf-8');
const lines = csvContent.split('\n');

const sqlStatements = [];

sqlStatements.push('-- Update NSO Locality Data with Demographics');
sqlStatements.push('-- Age Groups, Nationality, and Gender from Census 2021\n');

for (let i = 1; i < lines.length; i++) {
  if (!lines[i].trim()) continue;
  
  const parts = lines[i].split(',');
  const locality = parts[0].replace(/"/g, '');
  const age_0_14 = parts[1];
  const age_15_24 = parts[2];
  const age_25_44 = parts[3];
  const age_45_64 = parts[4];
  const age_65_plus = parts[5];
  const maltese = parts[6];
  const foreign = parts[7];
  const male = parts[8];
  const female = parts[9];
  
  const sql = `UPDATE nso_locality_data SET 
  age_0_14_pct = ${age_0_14}, 
  age_15_24_pct = ${age_15_24}, 
  age_25_44_pct = ${age_25_44}, 
  age_45_64_pct = ${age_45_64}, 
  age_65_plus_pct = ${age_65_plus}, 
  maltese_pct = ${maltese}, 
  foreign_pct = ${foreign}, 
  male_pct = ${male}, 
  female_pct = ${female}
WHERE locality = '${locality.replace(/'/g, "''")}';`;
  
  sqlStatements.push(sql);
}

sqlStatements.push('\n-- Update timestamps');
sqlStatements.push('UPDATE nso_locality_data SET last_updated = NOW(), updated_at = NOW();');

const sqlContent = sqlStatements.join('\n\n');
fs.writeFileSync('update_nso_demographics.sql', sqlContent);

console.log('✅ Generated update_nso_demographics.sql');
console.log(`   ${lines.length - 1} UPDATE statements created`);
