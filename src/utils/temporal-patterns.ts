/**
 * Temporal Patterns for Impression Calculations
 * 
 * Provides multipliers for:
 * - Day of week (weekday vs weekend)
 * - Time of day (morning, midday, evening, night)
 * - Public holidays (Malta)
 * - Seasonal variations
 */

/**
 * Malta Public Holidays 2024-2025
 */
const MALTA_PUBLIC_HOLIDAYS = [
  // 2024
  '2024-01-01', // New Year's Day
  '2024-02-10', // Feast of St. Paul's Shipwreck
  '2024-03-19', // Feast of St. Joseph
  '2024-03-29', // Good Friday
  '2024-03-31', // Freedom Day
  '2024-05-01', // Workers' Day
  '2024-06-07', // Sette Giugno
  '2024-06-29', // Feast of St. Peter and St. Paul (L-Imnarja)
  '2024-08-15', // Feast of the Assumption
  '2024-09-08', // Feast of Our Lady of Victories
  '2024-09-21', // Independence Day
  '2024-12-08', // Feast of the Immaculate Conception
  '2024-12-13', // Republic Day
  '2024-12-25', // Christmas Day
  
  // 2025
  '2025-01-01', // New Year's Day
  '2025-02-10', // Feast of St. Paul's Shipwreck
  '2025-03-19', // Feast of St. Joseph
  '2025-03-31', // Freedom Day
  '2025-04-18', // Good Friday
  '2025-05-01', // Workers' Day
  '2025-06-07', // Sette Giugno
  '2025-06-29', // Feast of St. Peter and St. Paul (L-Imnarja)
  '2025-08-15', // Feast of the Assumption
  '2025-09-08', // Feast of Our Lady of Victories
  '2025-09-21', // Independence Day
  '2025-12-08', // Feast of the Immaculate Conception
  '2025-12-13', // Republic Day
  '2025-12-25', // Christmas Day
];

/**
 * Check if a date is a Malta public holiday
 */
export function isPublicHoliday(date: Date): boolean {
  const dateStr = date.toISOString().split('T')[0];
  return MALTA_PUBLIC_HOLIDAYS.includes(dateStr);
}

/**
 * Check if a date is a weekend (Saturday or Sunday)
 */
export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
}

/**
 * Get day of week (0 = Sunday, 6 = Saturday)
 */
export function getDayOfWeek(date: Date): number {
  return date.getDay();
}

/**
 * Get hour of day (0-23)
 */
export function getHourOfDay(date: Date): number {
  return date.getHours();
}

/**
 * Time of day categories
 */
export type TimeOfDay = 'morning' | 'midday' | 'evening' | 'night';

/**
 * Get time of day category
 */
export function getTimeOfDay(date: Date): TimeOfDay {
  const hour = date.getHours();
  
  if (hour >= 7 && hour < 10) return 'morning';    // 7am-10am: Morning commute
  if (hour >= 10 && hour < 16) return 'midday';    // 10am-4pm: Midday
  if (hour >= 16 && hour < 19) return 'evening';   // 4pm-7pm: Evening commute
  return 'night';                                   // 7pm-7am: Night
}

/**
 * Temporal multipliers for different scenarios
 */
export const TEMPORAL_MULTIPLIERS = {
  // Day of week patterns
  dayOfWeek: {
    weekday: {
      vehicular: 1.0,      // Normal traffic
      pedestrian: 1.0,     // Normal foot traffic
      passenger: 1.0       // Normal bus usage
    },
    weekend: {
      vehicular: 0.75,     // 25% less traffic
      pedestrian: 1.15,    // 15% more foot traffic (leisure)
      passenger: 0.70      // 30% less bus usage
    }
  },
  
  // Time of day patterns
  timeOfDay: {
    weekday: {
      morning: {
        vehicular: 1.25,   // +25% (commute)
        pedestrian: 1.15,  // +15% (commute)
        passenger: 1.40    // +40% (peak bus usage)
      },
      midday: {
        vehicular: 0.85,   // -15% (off-peak)
        pedestrian: 0.95,  // -5% (moderate)
        passenger: 0.80    // -20% (off-peak)
      },
      evening: {
        vehicular: 1.30,   // +30% (commute home)
        pedestrian: 1.10,  // +10% (commute + leisure)
        passenger: 1.35    // +35% (peak bus usage)
      },
      night: {
        vehicular: 0.35,   // -65% (very low)
        pedestrian: 0.25,  // -75% (very low)
        passenger: 0.30    // -70% (limited service)
      }
    },
    weekend: {
      morning: {
        vehicular: 0.70,   // -30% (late start)
        pedestrian: 0.80,  // -20% (late start)
        passenger: 0.60    // -40% (reduced service)
      },
      midday: {
        vehicular: 0.90,   // -10% (shopping, leisure)
        pedestrian: 1.25,  // +25% (shopping, leisure)
        passenger: 0.75    // -25% (moderate usage)
      },
      evening: {
        vehicular: 0.85,   // -15% (dining out)
        pedestrian: 1.10,  // +10% (dining, entertainment)
        passenger: 0.65    // -35% (reduced service)
      },
      night: {
        vehicular: 0.40,   // -60% (nightlife)
        pedestrian: 0.50,  // -50% (nightlife areas only)
        passenger: 0.25    // -75% (very limited)
      }
    }
  },
  
  // Public holiday patterns (similar to weekend but more extreme)
  publicHoliday: {
    vehicular: 0.60,     // -40% (many stay home)
    pedestrian: 0.70,    // -30% (some leisure activity)
    passenger: 0.50      // -50% (reduced service)
  },
  
  // School holiday multipliers (applied on top of other patterns)
  schoolHoliday: {
    vehicular: 0.90,     // -10% (less school runs)
    pedestrian: 1.05,    // +5% (more leisure)
    passenger: 0.85      // -15% (less school commute)
  }
};

/**
 * Malta school holiday periods (approximate)
 */
const SCHOOL_HOLIDAY_PERIODS = [
  { start: '2024-07-01', end: '2024-09-15' }, // Summer
  { start: '2024-12-20', end: '2025-01-06' }, // Christmas/New Year
  { start: '2025-02-10', end: '2025-02-16' }, // Mid-term
  { start: '2025-04-10', end: '2025-04-20' }, // Easter
  { start: '2025-07-01', end: '2025-09-15' }, // Summer
];

/**
 * Check if a date falls during school holidays
 */
export function isSchoolHoliday(date: Date): boolean {
  const dateStr = date.toISOString().split('T')[0];
  
  return SCHOOL_HOLIDAY_PERIODS.some(period => {
    return dateStr >= period.start && dateStr <= period.end;
  });
}

/**
 * Get temporal multiplier for a specific date and time
 */
export function getTemporalMultiplier(
  date: Date,
  category: 'vehicular' | 'pedestrian' | 'passenger'
): number {
  let multiplier = 1.0;
  
  // Check if public holiday
  if (isPublicHoliday(date)) {
    multiplier *= TEMPORAL_MULTIPLIERS.publicHoliday[category];
    return multiplier; // Public holidays override other patterns
  }
  
  // Check if weekend
  const weekend = isWeekend(date);
  const dayType = weekend ? 'weekend' : 'weekday';
  
  // Apply day of week multiplier
  multiplier *= TEMPORAL_MULTIPLIERS.dayOfWeek[dayType][category];
  
  // Apply time of day multiplier
  const timeOfDay = getTimeOfDay(date);
  multiplier *= TEMPORAL_MULTIPLIERS.timeOfDay[dayType][timeOfDay][category];
  
  // Apply school holiday multiplier if applicable
  if (isSchoolHoliday(date)) {
    multiplier *= TEMPORAL_MULTIPLIERS.schoolHoliday[category];
  }
  
  return multiplier;
}

/**
 * Get temporal context for a date (for debugging/display)
 */
export function getTemporalContext(date: Date) {
  return {
    date: date.toISOString(),
    dayOfWeek: getDayOfWeek(date),
    isWeekend: isWeekend(date),
    isPublicHoliday: isPublicHoliday(date),
    isSchoolHoliday: isSchoolHoliday(date),
    timeOfDay: getTimeOfDay(date),
    hour: getHourOfDay(date),
    multipliers: {
      vehicular: getTemporalMultiplier(date, 'vehicular'),
      pedestrian: getTemporalMultiplier(date, 'pedestrian'),
      passenger: getTemporalMultiplier(date, 'passenger')
    }
  };
}

/**
 * Get average daily multiplier (weighted by hour distribution)
 */
export function getAverageDailyMultiplier(
  date: Date,
  category: 'vehicular' | 'pedestrian' | 'passenger'
): number {
  // Typical hour distribution (percentage of daily traffic per hour)
  const hourlyDistribution = [
    0.01, 0.01, 0.01, 0.01, 0.02, 0.03, // 12am-6am (2% total)
    0.05, 0.07, 0.08, 0.06,              // 6am-10am (26% - morning peak)
    0.05, 0.05, 0.05, 0.05,              // 10am-2pm (20% - midday)
    0.05, 0.05, 0.07, 0.08,              // 2pm-6pm (25% - afternoon)
    0.07, 0.05, 0.04, 0.03,              // 6pm-10pm (19% - evening)
    0.02, 0.01                            // 10pm-12am (3% - night)
  ];
  
  let weightedSum = 0;
  
  for (let hour = 0; hour < 24; hour++) {
    const hourDate = new Date(date);
    hourDate.setHours(hour, 0, 0, 0);
    
    const multiplier = getTemporalMultiplier(hourDate, category);
    weightedSum += multiplier * hourlyDistribution[hour];
  }
  
  return weightedSum;
}

/**
 * Adjust impressions for temporal patterns
 */
export function applyTemporalAdjustment(
  baseImpressions: {
    vehicular: number;
    pedestrian: number;
    passenger: number;
  },
  date: Date = new Date()
): {
  vehicular: number;
  pedestrian: number;
  passenger: number;
  multipliers: {
    vehicular: number;
    pedestrian: number;
    passenger: number;
  };
  context: ReturnType<typeof getTemporalContext>;
} {
  // Use average daily multipliers for daily totals
  const multipliers = {
    vehicular: getAverageDailyMultiplier(date, 'vehicular'),
    pedestrian: getAverageDailyMultiplier(date, 'pedestrian'),
    passenger: getAverageDailyMultiplier(date, 'passenger')
  };
  
  return {
    vehicular: Math.round(baseImpressions.vehicular * multipliers.vehicular),
    pedestrian: Math.round(baseImpressions.pedestrian * multipliers.pedestrian),
    passenger: Math.round(baseImpressions.passenger * multipliers.passenger),
    multipliers,
    context: getTemporalContext(date)
  };
}
