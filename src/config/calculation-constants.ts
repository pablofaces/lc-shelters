/**
 * Calculation Constants Configuration
 * 
 * Centralized configuration for all calculation algorithms.
 * These constants control pedestrian flow, CPM rates, scoring thresholds, and validation rules.
 * 
 * @version 1.0.0
 * @lastUpdated 2024-11-07
 */

export const CALCULATION_CONSTANTS = {
  
  // ============================================
  // PEDESTRIAN FLOW CALCULATIONS
  // ============================================
  
  /** Multiplier for bus passenger counts to estimate pedestrian flow */
  BUS_PASSENGER_MULTIPLIER: 2.3,
  
  /** Additional multiplier for transport hubs (8+ routes) */
  TRANSPORT_HUB_MULTIPLIER: 2.5,
  
  /** Percentage of local population that walks past stop daily */
  POPULATION_WALK_FACTOR: 0.15,
  
  /** Base pedestrian attraction per commercial POI */
  COMMERCIAL_ATTRACTION: 5000,
  
  /** Tourism season multiplier (peak vs off-peak) */
  TOURISM_PEAK_SEASON: 1.5,
  TOURISM_OFF_SEASON: 0.7,
  
  /** Event impact multipliers by event scale */
  EVENT_IMPACT: {
    MEGA: 2.5,      // 50K+ attendees
    LARGE: 2.0,     // 5K-50K attendees
    MEDIUM: 1.5,    // 500-5K attendees
    SMALL: 1.2      // <500 attendees
  },
  
  // ============================================
  // CPM RATES (EUR)
  // ============================================
  
  /** Base CPM rate for standard locations */
  BASE_CPM: 8.50,
  
  /** Premium CPM for high-traffic locations */
  PREMIUM_CPM: 12.00,
  
  /** Exclusive CPM for top-tier locations */
  EXCLUSIVE_CPM: 18.00,
  
  /** Minimum CPM (floor price) */
  MIN_CPM: 3.00,
  
  /** Maximum CPM (ceiling price) */
  MAX_CPM: 25.00,
  
  // ============================================
  // TRAFFIC THRESHOLDS
  // ============================================
  
  /** Daily pedestrian count for high-traffic classification */
  HIGH_TRAFFIC: 5000,
  
  /** Daily pedestrian count for medium-traffic classification */
  MEDIUM_TRAFFIC: 2000,
  
  /** Daily pedestrian count for low-traffic classification */
  LOW_TRAFFIC: 500,
  
  // ============================================
  // SCORING THRESHOLDS
  // ============================================
  
  /** Minimum confidence score to display metrics (0-1 scale) */
  CONFIDENCE_MIN: 0.70,
  
  /** Minimum routes to classify as transport hub */
  HUB_MIN_ROUTES: 8,
  
  /** Commercial intensity score thresholds (0-100 scale) */
  COMMERCIAL_INTENSITY: {
    HIGH: 70,
    MEDIUM: 40,
    LOW: 20
  },
  
  /** Tourism intensity score thresholds (0-100 scale) */
  TOURISM_INTENSITY: {
    HIGH: 70,
    MEDIUM: 40,
    LOW: 20
  },
  
  /** Overall viability score thresholds (0-100 scale) */
  VIABILITY_SCORE: {
    EXCELLENT: 80,
    GOOD: 60,
    FAIR: 40,
    POOR: 20
  },
  
  // ============================================
  // SANITY CHECK LIMITS
  // ============================================
  
  /** Maximum realistic daily pedestrian count */
  MAX_DAILY_PEDESTRIANS: 50000,
  
  /** Minimum realistic daily pedestrian count */
  MIN_DAILY_PEDESTRIANS: 50,
  
  /** Maximum realistic daily impressions */
  MAX_DAILY_IMPRESSIONS: 250000,
  
  /** Minimum realistic daily impressions */
  MIN_DAILY_IMPRESSIONS: 250,
  
  /** Maximum realistic commercial intensity score */
  MAX_COMMERCIAL_INTENSITY: 100,
  
  /** Minimum realistic commercial intensity score */
  MIN_COMMERCIAL_INTENSITY: 0,
  
  /** Maximum realistic infrastructure score */
  MAX_INFRASTRUCTURE_SCORE: 100,
  
  /** Minimum realistic infrastructure score */
  MIN_INFRASTRUCTURE_SCORE: 0,
  
  // ============================================
  // DATA QUALITY & FRESHNESS
  // ============================================
  
  /** Maximum age of data in days before considered stale */
  DATA_FRESHNESS_THRESHOLD: 30,
  
  /** Maximum age of data in days before considered very stale */
  DATA_STALE_THRESHOLD: 90,
  
  /** Cache TTL in seconds (30 minutes) */
  CACHE_TTL: 1800,
  
  // ============================================
  // IMPRESSION CALCULATIONS
  // ============================================
  
  /** Average viewing duration in seconds */
  IMPRESSION_DURATION: 5,
  
  /** Percentage of pedestrians who actually view the ad */
  VIEW_RATE: 0.70,
  
  /** Multiplier for peak hours (7-9 AM, 5-7 PM) */
  PEAK_HOUR_MULTIPLIER: 1.5,
  
  /** Multiplier for off-peak hours */
  OFF_PEAK_MULTIPLIER: 0.8,
  
  // ============================================
  // WEIGHTING FACTORS
  // ============================================
  
  /** Data source reliability weights */
  DATA_SOURCE_WEIGHTS: {
    NSO: 1.0,           // Official government data (highest trust)
    OSM: 0.85,          // OpenStreetMap (high trust)
    GOOGLE_PLACES: 0.80, // Google Places (high trust)
    ESTIMATED: 0.50,    // Estimated values (medium trust)
    MANUAL: 0.90        // Manually entered (high trust, verified)
  },
  
  /** Commercial intensity calculation weights */
  COMMERCIAL_WEIGHTS: {
    OSM_POIS: 0.40,
    NSO_BUSINESS_COUNT: 0.30,
    NSO_RETAIL_COUNT: 0.20,
    NSO_EMPLOYMENT: 0.10
  },
  
  /** Tourism intensity calculation weights */
  TOURISM_WEIGHTS: {
    OSM_TOURISM_POIS: 0.40,
    NSO_ANNUAL_TOURISTS: 0.35,
    NSO_HOTEL_CAPACITY: 0.25
  },
  
  /** Confidence score calculation weights */
  CONFIDENCE_WEIGHTS: {
    DATA_COMPLETENESS: 0.40,
    DATA_FRESHNESS: 0.30,
    DATA_QUALITY: 0.30
  },
  
  // ============================================
  // GEOGRAPHIC PARAMETERS
  // ============================================
  
  /** Default search radius in meters for POI queries */
  DEFAULT_SEARCH_RADIUS: 250,
  
  /** Extended search radius for transport hubs */
  HUB_SEARCH_RADIUS: 500,
  
  /** Event impact radius by scale (meters) */
  EVENT_RADIUS: {
    MEGA: 2000,
    LARGE: 1000,
    MEDIUM: 500,
    SMALL: 300
  },
  
  // ============================================
  // API RATE LIMITS
  // ============================================
  
  /** Google Places API daily request limit */
  GOOGLE_PLACES_DAILY_LIMIT: 1000,
  
  /** Retry attempts for failed API calls */
  API_RETRY_ATTEMPTS: 3,
  
  /** Exponential backoff base in milliseconds */
  API_RETRY_BACKOFF_MS: 1000,
  
  // ============================================
  // BUSINESS RULES
  // ============================================
  
  /** Minimum stop infrastructure score to be considered viable */
  MIN_VIABLE_INFRASTRUCTURE: 40,
  
  /** Minimum commercial viability score to recommend */
  MIN_RECOMMENDED_VIABILITY: 50,
  
  /** Percentage boost for verified data */
  VERIFIED_DATA_BOOST: 1.10,
  
  /** Discount for unverified/estimated data */
  UNVERIFIED_DATA_DISCOUNT: 0.90,
  
} as const;

// ============================================
// TYPE DEFINITIONS
// ============================================

export type CalculationConstants = typeof CALCULATION_CONSTANTS;

export type TrafficLevel = 'high' | 'medium' | 'low';
export type EventScale = 'mega' | 'large' | 'medium' | 'small';
export type DataSource = 'NSO' | 'OSM' | 'GOOGLE_PLACES' | 'ESTIMATED' | 'MANUAL';
export type IntensityLevel = 'high' | 'medium' | 'low';
export type ViabilityLevel = 'excellent' | 'good' | 'fair' | 'poor';

// ============================================
// VALIDATION FUNCTIONS
// ============================================

/**
 * Validates that all constants are within acceptable ranges
 * Should be called on application startup
 */
export function validateConstants(): void {
  const errors: string[] = [];
  
  // Validate CPM rates
  if (CALCULATION_CONSTANTS.BASE_CPM <= 0) {
    errors.push('BASE_CPM must be positive');
  }
  if (CALCULATION_CONSTANTS.MIN_CPM >= CALCULATION_CONSTANTS.MAX_CPM) {
    errors.push('MIN_CPM must be less than MAX_CPM');
  }
  if (CALCULATION_CONSTANTS.BASE_CPM < CALCULATION_CONSTANTS.MIN_CPM) {
    errors.push('BASE_CPM must be >= MIN_CPM');
  }
  if (CALCULATION_CONSTANTS.BASE_CPM > CALCULATION_CONSTANTS.MAX_CPM) {
    errors.push('BASE_CPM must be <= MAX_CPM');
  }
  
  // Validate pedestrian limits
  if (CALCULATION_CONSTANTS.MIN_DAILY_PEDESTRIANS >= CALCULATION_CONSTANTS.MAX_DAILY_PEDESTRIANS) {
    errors.push('MIN_DAILY_PEDESTRIANS must be less than MAX_DAILY_PEDESTRIANS');
  }
  
  // Validate multipliers
  if (CALCULATION_CONSTANTS.BUS_PASSENGER_MULTIPLIER <= 0) {
    errors.push('BUS_PASSENGER_MULTIPLIER must be positive');
  }
  if (CALCULATION_CONSTANTS.TRANSPORT_HUB_MULTIPLIER <= 0) {
    errors.push('TRANSPORT_HUB_MULTIPLIER must be positive');
  }
  
  // Validate weights sum to 1.0
  const commercialWeightsSum = Object.values(CALCULATION_CONSTANTS.COMMERCIAL_WEIGHTS)
    .reduce((sum, w) => sum + w, 0);
  if (Math.abs(commercialWeightsSum - 1.0) > 0.01) {
    errors.push(`COMMERCIAL_WEIGHTS must sum to 1.0 (currently ${commercialWeightsSum})`);
  }
  
  const tourismWeightsSum = Object.values(CALCULATION_CONSTANTS.TOURISM_WEIGHTS)
    .reduce((sum, w) => sum + w, 0);
  if (Math.abs(tourismWeightsSum - 1.0) > 0.01) {
    errors.push(`TOURISM_WEIGHTS must sum to 1.0 (currently ${tourismWeightsSum})`);
  }
  
  const confidenceWeightsSum = Object.values(CALCULATION_CONSTANTS.CONFIDENCE_WEIGHTS)
    .reduce((sum, w) => sum + w, 0);
  if (Math.abs(confidenceWeightsSum - 1.0) > 0.01) {
    errors.push(`CONFIDENCE_WEIGHTS must sum to 1.0 (currently ${confidenceWeightsSum})`);
  }
  
  // Throw if any errors found
  if (errors.length > 0) {
    throw new Error(
      'Invalid calculation constants:\n' + 
      errors.map(e => `  - ${e}`).join('\n')
    );
  }
  
  console.log('✓ Calculation constants validated successfully');
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get traffic level classification based on daily pedestrian count
 */
export function getTrafficLevel(dailyPedestrians: number): TrafficLevel {
  if (dailyPedestrians >= CALCULATION_CONSTANTS.HIGH_TRAFFIC) return 'high';
  if (dailyPedestrians >= CALCULATION_CONSTANTS.MEDIUM_TRAFFIC) return 'medium';
  return 'low';
}

/**
 * Get intensity level classification based on score (0-100)
 */
export function getIntensityLevel(score: number): IntensityLevel {
  if (score >= CALCULATION_CONSTANTS.COMMERCIAL_INTENSITY.HIGH) return 'high';
  if (score >= CALCULATION_CONSTANTS.COMMERCIAL_INTENSITY.MEDIUM) return 'medium';
  return 'low';
}

/**
 * Get viability level classification based on score (0-100)
 */
export function getViabilityLevel(score: number): ViabilityLevel {
  if (score >= CALCULATION_CONSTANTS.VIABILITY_SCORE.EXCELLENT) return 'excellent';
  if (score >= CALCULATION_CONSTANTS.VIABILITY_SCORE.GOOD) return 'good';
  if (score >= CALCULATION_CONSTANTS.VIABILITY_SCORE.FAIR) return 'fair';
  return 'poor';
}

/**
 * Get event scale based on expected attendance
 */
export function getEventScale(attendance: number): EventScale {
  if (attendance >= 50000) return 'mega';
  if (attendance >= 5000) return 'large';
  if (attendance >= 500) return 'medium';
  return 'small';
}

/**
 * Calculate exponential backoff delay for API retries
 */
export function getRetryDelay(attemptNumber: number): number {
  return CALCULATION_CONSTANTS.API_RETRY_BACKOFF_MS * Math.pow(2, attemptNumber);
}

/**
 * Check if data is fresh based on last update timestamp
 */
export function isDataFresh(lastUpdated: Date): boolean {
  const daysSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
  return daysSinceUpdate <= CALCULATION_CONSTANTS.DATA_FRESHNESS_THRESHOLD;
}

/**
 * Check if data is stale based on last update timestamp
 */
export function isDataStale(lastUpdated: Date): boolean {
  const daysSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
  return daysSinceUpdate >= CALCULATION_CONSTANTS.DATA_STALE_THRESHOLD;
}

/**
 * Get data freshness score (0-1) based on age
 */
export function getDataFreshnessScore(lastUpdated: Date): number {
  const daysSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
  
  if (daysSinceUpdate <= CALCULATION_CONSTANTS.DATA_FRESHNESS_THRESHOLD) {
    return 1.0; // Fresh data
  }
  
  if (daysSinceUpdate >= CALCULATION_CONSTANTS.DATA_STALE_THRESHOLD) {
    return 0.3; // Stale data
  }
  
  // Linear decay between fresh and stale thresholds
  const range = CALCULATION_CONSTANTS.DATA_STALE_THRESHOLD - CALCULATION_CONSTANTS.DATA_FRESHNESS_THRESHOLD;
  const position = daysSinceUpdate - CALCULATION_CONSTANTS.DATA_FRESHNESS_THRESHOLD;
  return 1.0 - (position / range) * 0.7; // Decay from 1.0 to 0.3
}
