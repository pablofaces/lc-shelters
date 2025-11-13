/**
 * Generate Locality Tourism Reports
 * Creates detailed reports for all 68 localities
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { 
  calculateImpressionsWithTourism, 
  getImpressionStats,
  calculateAnnualImpressions 
} from './src/calculations/impressions-with-tourism';
import { 
  calculateCPMWithTourism, 
  getCPMStats,
  calculateAnnualCPM 
} from './src/calculations/cpm-with-tourism';
import type { LocalityTourismData, Month } from './src/types/tourism';
import { getAllMonths, getMonthDisplayName } from './src/utils/seasonality';

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

interface LocalityReport {
  locality: string;
  locality_type: string;
  
  // Demographics
  population: number;
  households: number;
  
  // Tourism capacity
  airbnb_capacity: number;
  hotel_capacity: number;
  total_tourist_capacity: number;
  
  // Impressions
  impressions_peak: number;
  impressions_low: number;
  impressions_annual_avg: number;
  tourist_contribution_pct: number;
  
  // CPM
  cpm_peak: number;
  cpm_low: number;
  cpm_annual_avg: number;
  
  // Revenue potential (per 100k impressions)
  revenue_peak: number;
  revenue_low: number;
  revenue_annual_avg: number;
}

/**
 * Fetch all localities with tourism data
 */
async function fetchAllLocalities(): Promise<LocalityTourismData[]> {
  const { data, error } = await supabase
    .from('nso_locality_data')
    .select('*')
    .order('total_tourist_capacity', { ascending: false });
  
  if (error) {
    console.error('Error fetching localities:', error);
    return [];
  }
  
  return data as LocalityTourismData[];
}

/**
 * Generate report for a single locality
 */
function generateLocalityReport(locality: LocalityTourismData): LocalityReport {
  // Get impression stats
  const impressionStats = getImpressionStats(locality);
  
  // Get CPM stats
  const cpmStats = getCPMStats(locality);
  
  // Calculate revenue potential (per 100k impressions)
  const revenuePeak = (100000 / 1000) * cpmStats.peak_cpm;
  const revenueLow = (100000 / 1000) * cpmStats.low_cpm;
  const revenueAvg = (100000 / 1000) * cpmStats.annual_average;
  
  return {
    locality: locality.locality,
    locality_type: locality.locality_type,
    
    population: locality.population,
    households: locality.households,
    
    airbnb_capacity: locality.airbnb_capacity,
    hotel_capacity: locality.hotel_capacity,
    total_tourist_capacity: locality.total_tourist_capacity,
    
    impressions_peak: impressionStats.peak_impressions,
    impressions_low: impressionStats.low_impressions,
    impressions_annual_avg: impressionStats.monthly_average,
    tourist_contribution_pct: impressionStats.tourist_contribution_pct,
    
    cpm_peak: cpmStats.peak_cpm,
    cpm_low: cpmStats.low_cpm,
    cpm_annual_avg: cpmStats.annual_average,
    
    revenue_peak: revenuePeak,
    revenue_low: revenueLow,
    revenue_annual_avg: revenueAvg
  };
}

/**
 * Generate detailed markdown report for a locality
 */
function generateDetailedMarkdownReport(locality: LocalityTourismData): string {
  const annualImpressions = calculateAnnualImpressions(locality);
  const annualCPM = calculateAnnualCPM(locality);
  const impressionStats = getImpressionStats(locality);
  const cpmStats = getCPMStats(locality);
  
  let markdown = `# ${locality.locality} - Tourism Report\n\n`;
  markdown += `**Locality Type:** ${locality.locality_type}\n\n`;
  markdown += `---\n\n`;
  
  // Demographics
  markdown += `## Demographics\n\n`;
  markdown += `- **Population:** ${locality.population.toLocaleString()}\n`;
  markdown += `- **Households:** ${locality.households.toLocaleString()}\n`;
  markdown += `- **Foreign Residents:** ${locality.foreign_pct.toFixed(1)}%\n`;
  markdown += `- **Age 25-44:** ${locality.age_25_44_pct.toFixed(1)}%\n\n`;
  
  // Tourism Capacity
  markdown += `## Tourism Capacity\n\n`;
  markdown += `- **Airbnb/STR:** ${locality.airbnb_capacity.toLocaleString()} guests\n`;
  markdown += `- **Hotels:** ${locality.hotel_capacity.toLocaleString()} beds\n`;
  markdown += `- **Total Capacity:** ${locality.total_tourist_capacity.toLocaleString()} guests\n`;
  markdown += `- **Annual Avg Tourists:** ${locality.annual_avg_tourists.toLocaleString()}/month\n\n`;
  
  // Monthly Breakdown
  markdown += `## Monthly Tourist Flows\n\n`;
  markdown += `| Month | Tourists | Impressions | CPM | Revenue (per 100k) |\n`;
  markdown += `|-------|----------|-------------|-----|--------------------|\n`;
  
  getAllMonths().forEach(month => {
    const tourists = locality.monthly_tourists[month];
    const impressions = annualImpressions[month];
    const cpm = annualCPM[month];
    const revenue = (100000 / 1000) * cpm.cpm;
    
    markdown += `| ${getMonthDisplayName(month)} | ${tourists.toLocaleString()} | ${impressions.total.toLocaleString()} | €${cpm.cpm} | €${revenue.toFixed(2)} |\n`;
  });
  
  markdown += `\n`;
  
  // Statistics
  markdown += `## Annual Statistics\n\n`;
  markdown += `### Impressions\n`;
  markdown += `- **Annual Total:** ${impressionStats.annual_total.toLocaleString()}\n`;
  markdown += `- **Monthly Average:** ${impressionStats.monthly_average.toLocaleString()}\n`;
  markdown += `- **Peak (${impressionStats.peak_month}):** ${impressionStats.peak_impressions.toLocaleString()}\n`;
  markdown += `- **Low (${impressionStats.low_month}):** ${impressionStats.low_impressions.toLocaleString()}\n`;
  markdown += `- **Tourist Contribution:** ${impressionStats.tourist_contribution_pct.toFixed(1)}%\n`;
  markdown += `- **Seasonal Variation:** ${impressionStats.seasonal_variation.toFixed(2)}x\n\n`;
  
  markdown += `### CPM\n`;
  markdown += `- **Annual Average:** €${cpmStats.annual_average}\n`;
  markdown += `- **Peak (${cpmStats.peak_month}):** €${cpmStats.peak_cpm}\n`;
  markdown += `- **Low (${cpmStats.low_month}):** €${cpmStats.low_cpm}\n`;
  markdown += `- **Premium over Base:** +${cpmStats.premium_over_base}%\n`;
  markdown += `- **Seasonal Variation:** ${cpmStats.seasonal_variation}x\n\n`;
  
  // Revenue Projections
  markdown += `## Revenue Projections\n\n`;
  markdown += `**Per 100,000 Impressions:**\n`;
  markdown += `- **Peak Season:** €${((100000 / 1000) * cpmStats.peak_cpm).toFixed(2)}\n`;
  markdown += `- **Low Season:** €${((100000 / 1000) * cpmStats.low_cpm).toFixed(2)}\n`;
  markdown += `- **Annual Average:** €${((100000 / 1000) * cpmStats.annual_average).toFixed(2)}\n\n`;
  
  return markdown;
}

/**
 * Main report generation function
 */
async function generateAllReports() {
  console.log('📊 Generating Locality Tourism Reports\n');
  
  // Fetch all localities
  console.log('Fetching locality data...');
  const localities = await fetchAllLocalities();
  console.log(`✅ Loaded ${localities.length} localities\n`);
  
  // Generate summary reports
  console.log('Generating summary reports...');
  const summaryReports: LocalityReport[] = [];
  
  localities.forEach((locality, index) => {
    const report = generateLocalityReport(locality);
    summaryReports.push(report);
    
    if ((index + 1) % 10 === 0) {
      console.log(`  Processed ${index + 1}/${localities.length} localities...`);
    }
  });
  
  // Save summary CSV
  const csvHeader = Object.keys(summaryReports[0]).join(',');
  const csvRows = summaryReports.map(report => 
    Object.values(report).map(v => 
      typeof v === 'string' ? `"${v}"` : v
    ).join(',')
  );
  const csvContent = [csvHeader, ...csvRows].join('\n');
  
  fs.writeFileSync('locality_tourism_reports_summary.csv', csvContent);
  console.log('✅ Saved summary CSV: locality_tourism_reports_summary.csv\n');
  
  // Save summary JSON
  fs.writeFileSync('locality_tourism_reports_summary.json', JSON.stringify(summaryReports, null, 2));
  console.log('✅ Saved summary JSON: locality_tourism_reports_summary.json\n');
  
  // Generate detailed markdown reports for top 10 localities
  console.log('Generating detailed markdown reports for top 10 localities...');
  const top10 = localities.slice(0, 10);
  
  if (!fs.existsSync('locality_reports')) {
    fs.mkdirSync('locality_reports');
  }
  
  top10.forEach((locality, index) => {
    const markdown = generateDetailedMarkdownReport(locality);
    const filename = `locality_reports/${locality.locality.replace(/[^a-zA-Z0-9]/g, '_')}.md`;
    fs.writeFileSync(filename, markdown);
    console.log(`  ✅ ${index + 1}/10: ${locality.locality}`);
  });
  
  console.log('\n✅ All reports generated!\n');
  
  // Summary statistics
  console.log('='.repeat(80));
  console.log('SUMMARY STATISTICS');
  console.log('='.repeat(80));
  
  const totalCapacity = summaryReports.reduce((sum, r) => sum + r.total_tourist_capacity, 0);
  const avgTouristContribution = summaryReports.reduce((sum, r) => sum + r.tourist_contribution_pct, 0) / summaryReports.length;
  const avgCPM = summaryReports.reduce((sum, r) => sum + r.cpm_annual_avg, 0) / summaryReports.length;
  
  console.log(`\nTotal Localities: ${summaryReports.length}`);
  console.log(`Total Tourist Capacity: ${totalCapacity.toLocaleString()}`);
  console.log(`Average Tourist Contribution: ${avgTouristContribution.toFixed(1)}%`);
  console.log(`Average CPM: €${avgCPM.toFixed(2)}`);
  
  console.log('\nTop 5 by Tourist Capacity:');
  summaryReports.slice(0, 5).forEach((report, index) => {
    console.log(`  ${index + 1}. ${report.locality}: ${report.total_tourist_capacity.toLocaleString()} capacity`);
  });
  
  console.log('\nFiles Generated:');
  console.log('  - locality_tourism_reports_summary.csv');
  console.log('  - locality_tourism_reports_summary.json');
  console.log('  - locality_reports/ (10 detailed markdown reports)');
  
  console.log('\n🎉 Report generation complete!');
}

// Run report generation
generateAllReports().catch(console.error);
