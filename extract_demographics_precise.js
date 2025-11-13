/**
 * PRECISE Extraction of Age Groups and Nationality
 * 
 * Column mappings identified:
 * 
 * T9 (Age Groups %):
 * - Col 0: Locality
 * - Col 1: 0-14%
 * - Col 2: 15-24%
 * - Col 3: 25-34%
 * - Col 4: 35-44%
 * - Col 5: 45-54%
 * - Col 6: 55-64%
 * - Col 7: 65+%
 * 
 * T15 (Nationality 2021):
 * - Col 0: Locality
 * - Col 4: Maltese (count)
 * - Col 5: Non-Maltese (count)
 * - Col 6: Total (count)
 * 
 * T4 (Gender 2021):
 * - Col 0: Locality
 * - Col 7: Males
 * - Col 8: Females
 * - Col 9: Total
 */

import XLSX from 'xlsx';
import fs from 'fs';

console.log('📊 PRECISE Extraction of Demographics from Census 2021\n');

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';
const workbook = XLSX.readFile(EXCEL_FILE);

const localityData = {};

// ============================================
// STEP 1: Extract Age Groups (T9)
// ============================================
console.log('🔍 STEP 1: Extracting Age Group Distribution (T9)...\n');

const ageSheet = workbook.Sheets['T9_pop_age_group_TOTAL_%'];
const ageData = XLSX.utils.sheet_to_json(ageSheet, { header: 1 });

// Data starts at row 3 (after MALTA, Malta, Gozo and Comino)
// We want individual localities only
for (let i = 7; i < ageData.length; i++) {
  const row = ageData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('MALTA') || locality.includes('District')) continue;
  
  // Skip regional aggregates
  if (locality === 'Malta' || locality === 'Gozo and Comino') continue;
  
  const age_0_14 = row[1];
  const age_15_24 = row[2];
  const age_25_34 = row[3];
  const age_35_44 = row[4];
  const age_45_54 = row[5];
  const age_55_64 = row[6];
  const age_65_plus = row[7];
  
  // Skip if no data
  if (!age_0_14 || typeof age_0_14 !== 'number') continue;
  
  // Combine age groups into standard buckets
  const age_25_44 = age_25_34 + age_35_44;  // 25-44
  const age_45_64 = age_45_54 + age_55_64;  // 45-64
  
  localityData[locality] = {
    locality: locality,
    age_0_14_pct: age_0_14.toFixed(2),
    age_15_24_pct: age_15_24.toFixed(2),
    age_25_44_pct: age_25_44.toFixed(2),
    age_45_64_pct: age_45_64.toFixed(2),
    age_65_plus_pct: age_65_plus.toFixed(2),
    maltese_pct: null,
    foreign_pct: null,
    male_pct: null,
    female_pct: null
  };
  
  console.log(`${locality}:`);
  console.log(`  0-14: ${age_0_14.toFixed(1)}%`);
  console.log(`  15-24: ${age_15_24.toFixed(1)}%`);
  console.log(`  25-44: ${age_25_44.toFixed(1)}%`);
  console.log(`  45-64: ${age_45_64.toFixed(1)}%`);
  console.log(`  65+: ${age_65_plus.toFixed(1)}%`);
}

console.log(`\n✅ Extracted age groups for ${Object.keys(localityData).length} localities`);

// ============================================
// STEP 2: Extract Nationality (T15)
// ============================================
console.log('\n\n🔍 STEP 2: Extracting Nationality Distribution (T15)...\n');

const natSheet = workbook.Sheets['T15_pop_nationality_locality'];
const natData = XLSX.utils.sheet_to_json(natSheet, { header: 1 });

// Data starts at row 9 (after headers and aggregates)
for (let i = 9; i < natData.length; i++) {
  const row = natData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('MALTA') || locality.includes('District')) continue;
  if (locality === 'Malta' || locality === 'Gozo and Comino') continue;
  
  const maltese2021 = row[4];      // 2021 Maltese
  const nonMaltese2021 = row[5];   // 2021 Non-Maltese
  const total2021 = row[6];        // 2021 Total
  
  if (!maltese2021 || typeof maltese2021 !== 'number') continue;
  
  const maltesePct = ((maltese2021 / total2021) * 100).toFixed(2);
  const foreignPct = ((nonMaltese2021 / total2021) * 100).toFixed(2);
  
  if (localityData[locality]) {
    localityData[locality].maltese_pct = maltesePct;
    localityData[locality].foreign_pct = foreignPct;
    
    console.log(`${locality}: ${maltesePct}% Maltese, ${foreignPct}% Foreign`);
  } else {
    console.log(`⚠️  ${locality} found in T15 but not in T9`);
  }
}

console.log(`\n✅ Extracted nationality for ${Object.values(localityData).filter(d => d.maltese_pct).length} localities`);

// ============================================
// STEP 3: Extract Gender (T4)
// ============================================
console.log('\n\n🔍 STEP 3: Extracting Gender Distribution (T4)...\n');

const genderSheet = workbook.Sheets['T4_pop_sex_locality'];
const genderData = XLSX.utils.sheet_to_json(genderSheet, { header: 1 });

// Data starts at row 9 (after headers and aggregates)
for (let i = 9; i < genderData.length; i++) {
  const row = genderData[i];
  const locality = row[0];
  
  if (!locality || typeof locality !== 'string') continue;
  if (locality.includes('MALTA') || locality.includes('District')) continue;
  if (locality === 'Malta' || locality === 'Gozo and Comino') continue;
  
  const males2021 = row[7];    // 2021 Males
  const females2021 = row[8];  // 2021 Females
  const total2021 = row[9];    // 2021 Total
  
  if (!males2021 || typeof males2021 !== 'number') continue;
  
  const malePct = ((males2021 / total2021) * 100).toFixed(2);
  const femalePct = ((females2021 / total2021) * 100).toFixed(2);
  
  if (localityData[locality]) {
    localityData[locality].male_pct = malePct;
    localityData[locality].female_pct = femalePct;
    
    console.log(`${locality}: ${malePct}% Male, ${femalePct}% Female`);
  } else {
    console.log(`⚠️  ${locality} found in T4 but not in T9`);
  }
}

console.log(`\n✅ Extracted gender for ${Object.values(localityData).filter(d => d.male_pct).length} localities`);

// ============================================
// STEP 4: Generate CSV
// ============================================
console.log('\n\n📝 Generating CSV file...\n');

const csvRows = [];
csvRows.push([
  'locality',
  'age_0_14_pct',
  'age_15_24_pct',
  'age_25_44_pct',
  'age_45_64_pct',
  'age_65_plus_pct',
  'maltese_pct',
  'foreign_pct',
  'male_pct',
  'female_pct'
].join(','));

const sortedLocalities = Object.keys(localityData).sort();

for (const locality of sortedLocalities) {
  const d = localityData[locality];
  
  const row = [
    `"${d.locality}"`,
    d.age_0_14_pct || '',
    d.age_15_24_pct || '',
    d.age_25_44_pct || '',
    d.age_45_64_pct || '',
    d.age_65_plus_pct || '',
    d.maltese_pct || '',
    d.foreign_pct || '',
    d.male_pct || '',
    d.female_pct || ''
  ];
  
  csvRows.push(row.join(','));
}

const csvContent = csvRows.join('\n');
fs.writeFileSync('nso_demographics_age_nationality_gender.csv', csvContent);

console.log(`✅ Generated nso_demographics_age_nationality_gender.csv with ${sortedLocalities.length} localities`);

// ============================================
// STEP 5: Summary Statistics
// ============================================
console.log('\n\n' + '='.repeat(70));
console.log('EXTRACTION SUMMARY');
console.log('='.repeat(70));

const stats = {
  total: sortedLocalities.length,
  withAge: Object.values(localityData).filter(d => d.age_0_14_pct).length,
  withNationality: Object.values(localityData).filter(d => d.maltese_pct).length,
  withGender: Object.values(localityData).filter(d => d.male_pct).length
};

console.log(`\nTotal Localities: ${stats.total}`);
console.log(`With Age Groups: ${stats.withAge} (${(stats.withAge/stats.total*100).toFixed(1)}%)`);
console.log(`With Nationality: ${stats.withNationality} (${(stats.withNationality/stats.total*100).toFixed(1)}%)`);
console.log(`With Gender: ${stats.withGender} (${(stats.withGender/stats.total*100).toFixed(1)}%)`);

console.log('\n📋 Sample Data (first 5 localities):');
console.log('-'.repeat(70));
sortedLocalities.slice(0, 5).forEach(locality => {
  const d = localityData[locality];
  console.log(`\n${locality}:`);
  console.log(`  Age 0-14: ${d.age_0_14_pct}%`);
  console.log(`  Age 25-44: ${d.age_25_44_pct}%`);
  console.log(`  Age 65+: ${d.age_65_plus_pct}%`);
  console.log(`  Maltese: ${d.maltese_pct}%`);
  console.log(`  Foreign: ${d.foreign_pct}%`);
  console.log(`  Male: ${d.male_pct}%`);
});

console.log('\n' + '='.repeat(70));
console.log('✅ EXTRACTION COMPLETE!');
console.log('='.repeat(70));
console.log('\nNext step: Cross-check against PDF and upload to database');
