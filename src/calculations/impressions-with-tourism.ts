/**
 * Tourism-Enhanced Impression Calculations
 * Calculates daily impressions including residents and tourists with seasonal variation
 */

import type { 
  LocalityTourismData, 
  ImpressionBreakdown, 
  Month 
} from '../types/tourism';
import { getCurrentMonth, getSeasonalIndex } from '../utils/seasonality';

/**
 * Activity rates for different groups
 */
const ACTIVITY_RATES = {
  residents: 0.30,      // 30% of residents see ads daily
  tourists: 0.80,       // 80% of tourists see ads daily (higher mobility)
  
  // Activity multipliers by age group
  age_0_14: 0.5,        // Children - lower activity
  age_15_24: 1.2,       // Young adults - higher activity
  age_25_44: 1.0,       // Prime age - baseline
  age_45_64: 0.9,       // Middle age - slightly lower
  age_65_plus: 0.6,     // Seniors - lower activity
};

/**
 * Calculate demographic multiplier based on age distribution
 */
function calculateDemographicMultiplier(locality: LocalityTourismData): number {
  const ageMultiplier = 
    (locality.age_0_14_pct / 100 * ACTIVITY_RATES.age_0_14) +
    (locality.age_15_24_pct / 100 * ACTIVITY_RATES.age_15_24) +
    (locality.age_25_44_pct / 100 * ACTIVITY_RATES.age_25_44) +
    (locality.age_45_64_pct / 100 * ACTIVITY_RATES.age_45_64) +
    (locality.age_65_plus_pct / 100 * ACTIVITY_RATES.age_65_plus);
  
  return ageMultiplier;
}

/**
 * Calculate resident impressions
 */
function calculateResidentImpressions(
  locality: LocalityTourismData,
  demographicMultiplier: number
): number {
  const baseImpressions = locality.population * ACTIVITY_RATES.residents;
  return baseImpressions * demographicMultiplier;
}

/**
 * Calculate tourist impressions for a specific month
 */
function calculateTouristImpressions(
  locality: LocalityTourismData,
  month: Month
): number {
  const monthlyTourists = locality.monthly_tourists[month];
  return monthlyTourists * ACTIVITY_RATES.tourists;
}

/**
 * Calculate total daily impressions with tourism data
 * 
 * @param locality - Locality data with tourism information
 * @param month - Month to calculate for (defaults to current month)
 * @returns Detailed impression breakdown
 */
export function calculateImpressionsWithTourism(
  locality: LocalityTourismData,
  month?: Month
): ImpressionBreakdown {
  // Use current month if not specified
  const calculationMonth = month || getCurrentMonth();
  
  // Calculate demographic multiplier
  const demographicMultiplier = calculateDemographicMultiplier(locality);
  
  // Calculate resident impressions
  const residentImpressions = calculateResidentImpressions(locality, demographicMultiplier);
  
  // Calculate tourist impressions
  const touristImpressions = calculateTouristImpressions(locality, calculationMonth);
  
  // Get seasonal index for reference
  const seasonalIndex = getSeasonalIndex(locality.seasonal_indices, calculationMonth);
  
  // Total impressions
  const totalImpressions = residentImpressions + touristImpressions;
  
  return {
    total: Math.round(totalImpressions),
    residents: Math.round(residentImpressions),
    tourists: Math.round(touristImpressions),
    demographic_multiplier: demographicMultiplier,
    seasonal_index: seasonalIndex,
    month: calculationMonth
  };
}

/**
 * Calculate impressions for all months
 */
export function calculateAnnualImpressions(
  locality: LocalityTourismData
): Record<Month, ImpressionBreakdown> {
  const months: Month[] = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
  
  const annualData: Record<string, ImpressionBreakdown> = {};
  
  months.forEach(month => {
    annualData[month] = calculateImpressionsWithTourism(locality, month);
  });
  
  return annualData as Record<Month, ImpressionBreakdown>;
}

/**
 * Compare old vs new impression calculations
 */
export function compareImpressionMethods(locality: LocalityTourismData, month?: Month) {
  const calculationMonth = month || getCurrentMonth();
  
  // Old method (residents only)
  const oldImpressions = Math.round(locality.population * 0.30);
  
  // New method (with tourism)
  const newCalculation = calculateImpressionsWithTourism(locality, calculationMonth);
  
  // Calculate difference
  const difference = newCalculation.total - oldImpressions;
  const percentChange = (difference / oldImpressions) * 100;
  
  return {
    old_method: oldImpressions,
    new_method: newCalculation.total,
    difference: difference,
    percent_change: percentChange,
    breakdown: newCalculation,
    improvement: difference > 0 ? 'increase' : 'decrease'
  };
}

/**
 * Get impression statistics for a locality
 */
export function getImpressionStats(locality: LocalityTourismData) {
  const annualData = calculateAnnualImpressions(locality);
  
  const impressions = Object.values(annualData).map(d => d.total);
  const tourists = Object.values(annualData).map(d => d.tourists);
  
  return {
    annual_total: impressions.reduce((a, b) => a + b, 0),
    monthly_average: Math.round(impressions.reduce((a, b) => a + b, 0) / 12),
    peak_impressions: Math.max(...impressions),
    low_impressions: Math.min(...impressions),
    peak_month: locality.peak_month,
    low_month: locality.low_month,
    tourist_contribution_pct: (tourists.reduce((a, b) => a + b, 0) / impressions.reduce((a, b) => a + b, 0)) * 100,
    seasonal_variation: Math.max(...impressions) / Math.min(...impressions)
  };
}

/**
 * Calculate impressions for multiple localities
 */
export function calculateBulkImpressions(
  localities: LocalityTourismData[],
  month?: Month
): Map<string, ImpressionBreakdown> {
  const results = new Map<string, ImpressionBreakdown>();
  
  localities.forEach(locality => {
    const impressions = calculateImpressionsWithTourism(locality, month);
    results.set(locality.id, impressions);
  });
  
  return results;
}
