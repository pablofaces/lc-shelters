/**
 * Merge Demographics with Existing NSO Data
 * Keep only the 68 individual localities (remove districts)
 */

import fs from 'fs';

console.log('🔧 Merging Demographics with Existing NSO Data\n');

// Read the demographics we just extracted
const demographicsCSV = fs.readFileSync('nso_demographics_age_nationality_gender.csv', 'utf-8');
const demoLines = demographicsCSV.split('\n');

// Read the existing NSO data (68 localities)
const existingCSV = fs.readFileSync('nso_localities_only_2021.csv', 'utf-8');
const existingLines = existingCSV.split('\n');

// Get list of existing localities
const existingLocalities = new Set();
for (let i = 1; i < existingLines.length; i++) {
  if (!existingLines[i].trim()) continue;
  const match = existingLines[i].match(/"([^"]+)"/);
  if (match) existingLocalities.add(match[1]);
}

console.log(`Existing localities: ${existingLocalities.size}`);

// Parse demographics
const demographics = {};
for (let i = 1; i < demoLines.length; i++) {
  if (!demoLines[i].trim()) continue;
  
  const match = demoLines[i].match(/"([^"]+)",([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),([^,]*)/);
  if (match) {
    const locality = match[1];
    demographics[locality] = {
      age_0_14_pct: match[2],
      age_15_24_pct: match[3],
      age_25_44_pct: match[4],
      age_45_64_pct: match[5],
      age_65_plus_pct: match[6],
      maltese_pct: match[7],
      foreign_pct: match[8],
      male_pct: match[9],
      female_pct: match[10]
    };
  }
}

console.log(`Demographics extracted: ${Object.keys(demographics).length}`);

// Merge and create final CSV
const finalRows = [];
finalRows.push([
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

let matched = 0;
let missing = 0;

const sortedLocalities = Array.from(existingLocalities).sort();

for (const locality of sortedLocalities) {
  const demo = demographics[locality];
  
  if (demo) {
    const row = [
      `"${locality}"`,
      demo.age_0_14_pct || '',
      demo.age_15_24_pct || '',
      demo.age_25_44_pct || '',
      demo.age_45_64_pct || '',
      demo.age_65_plus_pct || '',
      demo.maltese_pct || '',
      demo.foreign_pct || '',
      demo.male_pct || '',
      demo.female_pct || ''
    ];
    finalRows.push(row.join(','));
    matched++;
  } else {
    console.log(`⚠️  Missing demographics for: ${locality}`);
    missing++;
  }
}

const finalCSV = finalRows.join('\n');
fs.writeFileSync('nso_demographics_68_localities_FINAL.csv', finalCSV);

console.log(`\n✅ Generated nso_demographics_68_localities_FINAL.csv`);
console.log(`   Matched: ${matched} localities`);
console.log(`   Missing: ${missing} localities`);

// Show sample
console.log('\n📋 Sample Data (first 5):');
console.log('-'.repeat(70));
sortedLocalities.slice(0, 5).forEach(locality => {
  const demo = demographics[locality];
  if (demo) {
    console.log(`\n${locality}:`);
    console.log(`  Age 25-44: ${demo.age_25_44_pct}%`);
    console.log(`  Foreign: ${demo.foreign_pct}%`);
    console.log(`  Male: ${demo.male_pct}%`);
  }
});

console.log('\n✅ Ready to upload to database!');
