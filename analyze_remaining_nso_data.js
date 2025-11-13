/**
 * Analyze Remaining NSO Data Available in Census 2021
 * 
 * Check what other useful data we can extract
 */

import XLSX from 'xlsx';

const EXCEL_FILE = 'Preliminary_report_Tables-Census_2021-2.xlsx';
const workbook = XLSX.readFile(EXCEL_FILE);

console.log('📊 Census 2021 Excel File - Available Tables\n');
console.log('='.repeat(70));

const tables = [
  { name: 'T1_censal_pop_counts', description: 'Historical population counts', useful: 'Low - we have 2021 data' },
  { name: 'T2_pop_and_sex_ratio', description: 'Sex ratio by locality', useful: 'Medium - demographic targeting' },
  { name: 'T3_pop_by_locality', description: 'Population by locality', useful: 'Low - already have this' },
  { name: 'T4_pop_sex_locality', description: 'Population by sex and locality', useful: 'Medium - gender demographics' },
  { name: 'T5_pop_sex_locality%', description: 'Population % by sex', useful: 'Low - calculated from T4' },
  { name: 'T6_pop_density', description: 'Population density', useful: 'Low - already extracted' },
  { name: 'T7_Euro_densities', description: 'European density comparisons', useful: 'Low - not relevant' },
  { name: 'T8_pop_age_group_TOTAL_COUNTS', description: 'Age group distribution (total)', useful: 'HIGH - age demographics' },
  { name: 'T9_pop_age_group_TOTAL_%', description: 'Age group %', useful: 'HIGH - age targeting' },
  { name: 'T10_average_age_locality', description: 'Average age', useful: 'Low - already extracted' },
  { name: 'T11_old_dep_ratio', description: 'Old age dependency ratio', useful: 'Low - not relevant for ads' },
  { name: 'T12_old_dep_ratio_loc', description: 'Old age dependency by locality', useful: 'Low - not relevant' },
  { name: 'T13_nat_sex_age', description: 'Nationality by sex and age', useful: 'Medium - expat targeting' },
  { name: 'T14_nat_sex_district', description: 'Nationality by district', useful: 'Medium - expat areas' },
  { name: 'T15_pop_nationality_locality', description: 'Nationality by locality', useful: 'HIGH - expat demographics' },
  { name: 'T16_inst_sex_age', description: 'Institutional population', useful: 'Low - not relevant' },
  { name: 'T17_inst_sex_locality', description: 'Institutional by locality', useful: 'Low - not relevant' },
  { name: 'T18_inst_age_sex_type', description: 'Institutional by type', useful: 'Low - not relevant' },
  { name: 'T19_inst_residents_distr_ty', description: 'Institutional residents', useful: 'Low - not relevant' }
];

console.log('\n🎯 HIGH VALUE TABLES (Should Extract):\n');
tables.filter(t => t.useful.startsWith('HIGH')).forEach(t => {
  console.log(`✅ ${t.name}`);
  console.log(`   ${t.description}`);
  console.log(`   Value: ${t.useful}\n`);
});

console.log('\n📊 MEDIUM VALUE TABLES (Consider Extracting):\n');
tables.filter(t => t.useful.startsWith('Medium')).forEach(t => {
  console.log(`⚠️  ${t.name}`);
  console.log(`   ${t.description}`);
  console.log(`   Value: ${t.useful}\n`);
});

console.log('\n' + '='.repeat(70));
console.log('RECOMMENDED EXTRACTIONS');
console.log('='.repeat(70));

console.log('\n1. AGE GROUP DISTRIBUTION (T8/T9) - HIGH PRIORITY');
console.log('   Why: Demographic targeting for ads');
console.log('   Data: % of population in age groups (0-14, 15-24, 25-44, 45-64, 65+)');
console.log('   Use: Age-specific CPM multipliers');
console.log('   Example: Young adults (18-34) = +20% CPM for certain products');

console.log('\n2. NATIONALITY BY LOCALITY (T15) - HIGH PRIORITY');
console.log('   Why: Expat vs. local demographics');
console.log('   Data: % Maltese vs. foreign nationals by locality');
console.log('   Use: Language targeting, expat-focused campaigns');
console.log('   Example: Sliema/St. Julians = high expat % = English ads premium');

console.log('\n3. GENDER DISTRIBUTION (T4) - MEDIUM PRIORITY');
console.log('   Why: Gender-based targeting');
console.log('   Data: Male/Female ratio by locality');
console.log('   Use: Gender-specific ad campaigns');
console.log('   Example: Female-majority areas = beauty/fashion ads');

console.log('\n4. NATIONALITY BY DISTRICT (T14) - MEDIUM PRIORITY');
console.log('   Why: Identify expat hotspots');
console.log('   Data: Foreign nationals by district');
console.log('   Use: International brand targeting');

console.log('\n' + '='.repeat(70));
console.log('IMPACT ON CPM CALCULATIONS');
console.log('='.repeat(70));

console.log('\nCurrent Formula:');
console.log('  CPM = BASE_CPM × pedestrianFlow × locationTier');

console.log('\nWith Age Groups:');
console.log('  ageFactor = (young_adults% × 1.2) + (seniors% × 0.8)');
console.log('  CPM = BASE_CPM × pedestrianFlow × locationTier × ageFactor');

console.log('\nWith Nationality:');
console.log('  expatFactor = (foreign% × 1.15) + (maltese% × 1.0)');
console.log('  CPM = BASE_CPM × pedestrianFlow × locationTier × ageFactor × expatFactor');

console.log('\nWith Gender:');
console.log('  genderFactor = product_specific (cosmetics = female%, sports = male%)');
console.log('  CPM = BASE_CPM × pedestrianFlow × locationTier × ageFactor × expatFactor × genderFactor');

console.log('\n' + '='.repeat(70));
console.log('NEXT STEPS');
console.log('='.repeat(70));

console.log('\n1. Extract T8/T9 (Age Groups) - 30 minutes');
console.log('2. Extract T15 (Nationality) - 30 minutes');
console.log('3. Extract T4 (Gender) - 20 minutes');
console.log('4. Update database schema - 20 minutes');
console.log('5. Update calculation algorithms - 1 hour');
console.log('\nTotal time: ~3 hours');
console.log('Value: Significantly more accurate CPM calculations');
