/**
 * Tourism-Enhanced CPM Calculations
 * Calculates CPM rates with tourism premium and seasonal adjustments
 */

import type { 
  LocalityTourismData, 
  CPMBreakdown, 
  Month,
  LocalityType 
} from '../types/tourism';
import { 
  getCurrentMonth, 
  getSeasonalIndex,
  calculateSeasonalCPMMultiplier 
} from '../utils/seasonality';

/**
 * Base CPM rate (EUR)
 */
const BASE_CPM_RATE = 8.50;

/**
 * Locality type multipliers
 */
const LOCALITY_TYPE_MULTIPLIERS: Record<LocalityType, number> = {
  beach_resort: 1.3,      // 30% premium for beach resorts
  urban_tourist: 1.25,    // 25% premium for urban tourist areas
  city_center: 1.15,      // 15% premium for city centers
  residential: 1.0        // Base rate for residential
};

/**
 * Calculate tourist premium multiplier
 * Based on ratio of tourists to residents
 */
function calculateTouristMultiplier(
  locality: LocalityTourismData,
  month: Month
): number {
  const monthlyTourists = locality.monthly_tourists[month];
  const touristRatio = monthlyTourists / locality.population;
  
  // 30% premium per 1.0 tourist ratio
  // Example: If tourists = residents (ratio 1.0), multiplier = 1.3
  const multiplier = 1 + (touristRatio * 0.3);
  
  // Cap at 2.0x (100% premium maximum)
  return Math.min(multiplier, 2.0);
}

/**
 * Calculate demographic premium based on age distribution
 * Younger demographics (15-44) command higher CPM
 */
function calculateDemographicMultiplier(locality: LocalityTourismData): number {
  // Premium for younger, more affluent demographics
  const youngAdultPremium = (locality.age_15_24_pct / 100) * 1.1;
  const primeAgePremium = (locality.age_25_44_pct / 100) * 1.15;
  const middleAge = (locality.age_45_64_pct / 100) * 1.0;
  const seniors = (locality.age_65_plus_pct / 100) * 0.95;
  const children = (locality.age_0_14_pct / 100) * 0.9;
  
  const multiplier = youngAdultPremium + primeAgePremium + middleAge + seniors + children;
  
  return multiplier;
}

/**
 * Calculate CPM with tourism data
 * 
 * @param locality - Locality data with tourism information
 * @param month - Month to calculate for (defaults to current month)
 * @returns Detailed CPM breakdown
 */
export function calculateCPMWithTourism(
  locality: LocalityTourismData,
  month?: Month
): CPMBreakdown {
  const calculationMonth = month || getCurrentMonth();
  
  // Get base multipliers
  const localityTypeMultiplier = LOCALITY_TYPE_MULTIPLIERS[locality.locality_type];
  const touristMultiplier = calculateTouristMultiplier(locality, calculationMonth);
  const demographicMultiplier = calculateDemographicMultiplier(locality);
  
  // Get seasonal multiplier
  const seasonalIndex = getSeasonalIndex(locality.seasonal_indices, calculationMonth);
  const seasonalMultiplier = calculateSeasonalCPMMultiplier(seasonalIndex);
  
  // Calculate final CPM
  const finalCPM = BASE_CPM_RATE * 
    localityTypeMultiplier * 
    touristMultiplier * 
    seasonalMultiplier * 
    demographicMultiplier;
  
  return {
    cpm: parseFloat(finalCPM.toFixed(2)),
    base_rate: BASE_CPM_RATE,
    tourist_multiplier: parseFloat(touristMultiplier.toFixed(2)),
    seasonal_multiplier: parseFloat(seasonalMultiplier.toFixed(2)),
    demographic_multiplier: parseFloat(demographicMultiplier.toFixed(2)),
    locality_type_multiplier: localityTypeMultiplier
  };
}

/**
 * Calculate CPM for all months
 */
export function calculateAnnualCPM(
  locality: LocalityTourismData
): Record<Month, CPMBreakdown> {
  const months: Month[] = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
  
  const annualData: Record<string, CPMBreakdown> = {};
  
  months.forEach(month => {
    annualData[month] = calculateCPMWithTourism(locality, month);
  });
  
  return annualData as Record<Month, CPMBreakdown>;
}

/**
 * Compare old vs new CPM calculations
 */
export function compareCPMMethods(locality: LocalityTourismData, month?: Month) {
  const calculationMonth = month || getCurrentMonth();
  
  // Old method (simple base rate)
  const oldCPM = BASE_CPM_RATE;
  
  // New method (with tourism)
  const newCalculation = calculateCPMWithTourism(locality, calculationMonth);
  
  // Calculate difference
  const difference = newCalculation.cpm - oldCPM;
  const percentChange = (difference / oldCPM) * 100;
  
  return {
    old_method: oldCPM,
    new_method: newCalculation.cpm,
    difference: parseFloat(difference.toFixed(2)),
    percent_change: parseFloat(percentChange.toFixed(1)),
    breakdown: newCalculation,
    improvement: difference > 0 ? 'increase' : 'decrease'
  };
}

/**
 * Get CPM statistics for a locality
 */
export function getCPMStats(locality: LocalityTourismData) {
  const annualData = calculateAnnualCPM(locality);
  
  const cpms = Object.values(annualData).map(d => d.cpm);
  
  return {
    annual_average: parseFloat((cpms.reduce((a, b) => a + b, 0) / 12).toFixed(2)),
    peak_cpm: Math.max(...cpms),
    low_cpm: Math.min(...cpms),
    peak_month: locality.peak_month,
    low_month: locality.low_month,
    seasonal_variation: parseFloat((Math.max(...cpms) / Math.min(...cpms)).toFixed(2)),
    premium_over_base: parseFloat((((cpms.reduce((a, b) => a + b, 0) / 12) - BASE_CPM_RATE) / BASE_CPM_RATE * 100).toFixed(1))
  };
}

/**
 * Calculate campaign cost with tourism-aware CPM
 */
export function calculateCampaignCost(
  locality: LocalityTourismData,
  impressions: number,
  month?: Month
): {
  cost: number;
  cpm: number;
  impressions: number;
  breakdown: CPMBreakdown;
} {
  const calculationMonth = month || getCurrentMonth();
  const cpmBreakdown = calculateCPMWithTourism(locality, calculationMonth);
  
  // Cost = (Impressions / 1000) * CPM
  const cost = (impressions / 1000) * cpmBreakdown.cpm;
  
  return {
    cost: parseFloat(cost.toFixed(2)),
    cpm: cpmBreakdown.cpm,
    impressions: impressions,
    breakdown: cpmBreakdown
  };
}

/**
 * Calculate optimal campaign timing based on CPM
 */
export function findOptimalCampaignMonths(
  locality: LocalityTourismData,
  targetBudget: number,
  targetImpressions: number
): {
  best_value_months: Month[];
  peak_reach_months: Month[];
  balanced_months: Month[];
} {
  const annualCPM = calculateAnnualCPM(locality);
  const months = Object.keys(annualCPM) as Month[];
  
  // Sort by CPM (low to high for best value)
  const sortedByCPM = [...months].sort((a, b) => 
    annualCPM[a].cpm - annualCPM[b].cpm
  );
  
  // Best value: lowest CPM months
  const bestValueMonths = sortedByCPM.slice(0, 3);
  
  // Peak reach: highest seasonal index (most tourists)
  const sortedBySeasonalIndex = [...months].sort((a, b) => 
    locality.seasonal_indices[b] - locality.seasonal_indices[a]
  );
  const peakReachMonths = sortedBySeasonalIndex.slice(0, 3);
  
  // Balanced: moderate CPM with good reach
  const balancedMonths = months.filter(month => {
    const cpm = annualCPM[month].cpm;
    const avgCPM = Object.values(annualCPM).reduce((sum, c) => sum + c.cpm, 0) / 12;
    return Math.abs(cpm - avgCPM) < avgCPM * 0.15; // Within 15% of average
  }).slice(0, 3);
  
  return {
    best_value_months: bestValueMonths,
    peak_reach_months: peakReachMonths,
    balanced_months: balancedMonths
  };
}

/**
 * Calculate bulk CPM for multiple localities
 */
export function calculateBulkCPM(
  localities: LocalityTourismData[],
  month?: Month
): Map<string, CPMBreakdown> {
  const results = new Map<string, CPMBreakdown>();
  
  localities.forEach(locality => {
    const cpm = calculateCPMWithTourism(locality, month);
    results.set(locality.id, cpm);
  });
  
  return results;
}
