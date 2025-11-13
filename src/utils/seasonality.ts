/**
 * Seasonality Utilities
 * Helper functions for seasonal calculations
 */

import type { Month, SeasonalIndices } from '../types/tourism';

/**
 * Get current month as Month type
 */
export function getCurrentMonth(): Month {
  const monthNames: Month[] = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
  
  const currentMonthIndex = new Date().getMonth();
  return monthNames[currentMonthIndex];
}

/**
 * Get month from date
 */
export function getMonthFromDate(date: Date): Month {
  const monthNames: Month[] = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
  
  return monthNames[date.getMonth()];
}

/**
 * Get seasonal index for a month
 */
export function getSeasonalIndex(seasonalIndices: SeasonalIndices, month: Month): number {
  return seasonalIndices[month];
}

/**
 * Check if month is peak season (June-September)
 */
export function isPeakSeason(month: Month): boolean {
  return ['june', 'july', 'august', 'september'].includes(month);
}

/**
 * Check if month is shoulder season (April-May, October)
 */
export function isShoulderSeason(month: Month): boolean {
  return ['april', 'may', 'october'].includes(month);
}

/**
 * Check if month is low season (November-March)
 */
export function isLowSeason(month: Month): boolean {
  return ['november', 'december', 'january', 'february', 'march'].includes(month);
}

/**
 * Get season name for a month
 */
export function getSeasonName(month: Month): 'peak' | 'shoulder' | 'low' {
  if (isPeakSeason(month)) return 'peak';
  if (isShoulderSeason(month)) return 'shoulder';
  return 'low';
}

/**
 * Get all months in order
 */
export function getAllMonths(): Month[] {
  return [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
}

/**
 * Get month display name
 */
export function getMonthDisplayName(month: Month): string {
  const displayNames: Record<Month, string> = {
    january: 'January',
    february: 'February',
    march: 'March',
    april: 'April',
    may: 'May',
    june: 'June',
    july: 'July',
    august: 'August',
    september: 'September',
    october: 'October',
    november: 'November',
    december: 'December'
  };
  
  return displayNames[month];
}

/**
 * Get month number (1-12)
 */
export function getMonthNumber(month: Month): number {
  const months = getAllMonths();
  return months.indexOf(month) + 1;
}

/**
 * Get month from number (1-12)
 */
export function getMonthFromNumber(monthNumber: number): Month {
  const months = getAllMonths();
  return months[monthNumber - 1];
}

/**
 * Calculate seasonal multiplier for CPM
 * Maps seasonal index (0.5-3.0) to CPM multiplier (0.8-1.2)
 */
export function calculateSeasonalCPMMultiplier(seasonalIndex: number): number {
  // Seasonal index ranges from ~0.5 (low) to ~3.0 (peak)
  // Map to CPM multiplier range of 0.8 to 1.2
  const minMultiplier = 0.8;
  const maxMultiplier = 1.2;
  const minIndex = 0.5;
  const maxIndex = 3.0;
  
  // Normalize index to 0-1 range
  const normalized = (seasonalIndex - minIndex) / (maxIndex - minIndex);
  
  // Map to multiplier range
  const multiplier = minMultiplier + (normalized * (maxMultiplier - minMultiplier));
  
  // Clamp to range
  return Math.max(minMultiplier, Math.min(maxMultiplier, multiplier));
}

/**
 * Get next month
 */
export function getNextMonth(month: Month): Month {
  const months = getAllMonths();
  const currentIndex = months.indexOf(month);
  const nextIndex = (currentIndex + 1) % 12;
  return months[nextIndex];
}

/**
 * Get previous month
 */
export function getPreviousMonth(month: Month): Month {
  const months = getAllMonths();
  const currentIndex = months.indexOf(month);
  const prevIndex = (currentIndex - 1 + 12) % 12;
  return months[prevIndex];
}
