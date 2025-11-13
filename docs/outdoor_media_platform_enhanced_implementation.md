# Outdoor Media Platform - Complete Implementation Document
## System Audit, Inventory & Development Plan for Windsurf

**Document Version**: 2.0  
**Date**: November 2024  
**Platform Stack**: React + Supabase  
**Development Environment**: Windsurf IDE  
**Purpose**: Complete implementation guide with system audit, configuration, and development roadmap

---

## PART 1: SYSTEM AUDIT & INVENTORY

### 1.1 Pre-Development Audit Tasks

Before writing any new code, execute these audit tasks in your Windsurf environment:

```markdown
## Audit Checklist

### Database Audit
- [ ] Export complete Supabase schema using: `npx supabase db dump > schema.sql`
- [ ] Document all tables in `/docs/database/tables.md`
- [ ] Map all foreign key relationships in `/docs/database/relationships.md`
- [ ] List all RLS policies in `/docs/database/security.md`
- [ ] Document all database functions in `/docs/database/functions.md`
- [ ] Identify all triggers in `/docs/database/triggers.md`

### Code Audit
- [ ] Generate component tree: `npx react-component-tree > /docs/ui/components.md`
- [ ] List all API endpoints in `/docs/api/endpoints.md`
- [ ] Document all Supabase client calls in `/docs/api/supabase-calls.md`
- [ ] Map data flow patterns in `/docs/architecture/data-flow.md`
- [ ] Document state management approach in `/docs/architecture/state.md`

### Integration Audit
- [ ] Document Google Places API usage in `/docs/integrations/google-places.md`
- [ ] Document OSM integration patterns in `/docs/integrations/osm.md`
- [ ] List all environment variables in `/docs/config/env-vars.md`
- [ ] Map external API dependencies in `/docs/integrations/external-apis.md`
```

### 1.2 System Inventory Template

```markdown
## Existing System Documentation

### Database Tables
| Table Name | Purpose | Row Count | Update Frequency | Repository |
|------------|---------|-----------|------------------|------------|
| bus_stops | Master stop list | 2,048 | Monthly | BusStopRepository |
| bus_passengers | Monthly passenger data | 24,576 | Monthly | PassengerRepository |
| [complete this table with your actual data] |

### Existing Algorithms
| Function | Location | Input | Output | Performance |
|----------|----------|-------|--------|-------------|
| [document existing calculations] |

### UI Components
| Component | Purpose | Data Source | Update Method |
|-----------|---------|-------------|---------------|
| [list all React components] |
```

---

## PART 2: CONFIGURATION & CONSTANTS

### 2.1 Core Calculation Constants

```typescript
// /src/config/calculation-constants.ts

export const CALCULATION_CONSTANTS = {
  // Pedestrian Flow Weights (must sum to 1.0)
  PEDESTRIAN_WEIGHTS: {
    busPassengers: 0.35,        // Primary indicator
    populationDensity: 0.20,    // Residential catchment
    commercialActivity: 0.15,   // Retail/business density
    tourism: 0.15,              // Tourist attractions & hotels
    infrastructure: 0.10,       // Walkability & connectivity
    events: 0.05                // Temporal boosts
  },
  
  // CPM Calculation Parameters
  CPM_RATES: {
    BASE_RATE_EUR: 8.50,               // Industry standard Malta/EU
    PREMIUM_MULTIPLIER: 1.25,          // High-traffic locations
    DISCOUNT_MULTIPLIER: 0.75,         // Low-traffic locations
    CAMPAIGN_DISCOUNT: {
      10: 0.05,   // 5% discount for 10+ stops
      25: 0.10,   // 10% discount for 25+ stops
      50: 0.15,   // 15% discount for 50+ stops
      100: 0.20   // 20% discount for 100+ stops
    },
    CONTRACT_LENGTH_DISCOUNT: {
      3: 0.05,    // 5% for 3+ months
      6: 0.10,    // 10% for 6+ months
      12: 0.15    // 15% for 12+ months
    }
  },
  
  // Classification Thresholds
  THRESHOLDS: {
    HUB_MIN_ROUTES: 8,              // Transport hub classification
    HIGH_FLOW_DAILY: 5000,          // High pedestrian flow
    MEDIUM_FLOW_DAILY: 2000,        // Medium pedestrian flow
    CONFIDENCE_MINIMUM: 0.70,       // Minimum reliability score
    DATA_FRESHNESS_DAYS: 30,        // Maximum age for current data
    IMPRESSION_VISIBILITY_SECONDS: 5 // OTS (Opportunity To See) duration
  },
  
  // Shelter Size Recommendations
  SHELTER_SIZING: {
    SMALL: {
      maxDailyFlow: 2000,
      dimensions: { width: 3.5, height: 2.2, depth: 1.2 },
      panels: 1
    },
    MEDIUM: {
      maxDailyFlow: 5000,
      dimensions: { width: 4.5, height: 2.2, depth: 1.5 },
      panels: 2
    },
    LARGE: {
      maxDailyFlow: null, // No upper limit
      dimensions: { width: 6.0, height: 2.2, depth: 1.5 },
      panels: 3
    }
  },
  
  // Data Quality Scoring
  DATA_QUALITY_WEIGHTS: {
    completeness: 0.40,
    freshness: 0.30,
    accuracy: 0.30
  }
};

// Validation rules for constants
export const validateConstants = () => {
  const pedestrianSum = Object.values(CALCULATION_CONSTANTS.PEDESTRIAN_WEIGHTS)
    .reduce((sum, weight) => sum + weight, 0);
  
  if (Math.abs(pedestrianSum - 1.0) > 0.001) {
    throw new Error(`Pedestrian weights must sum to 1.0, current sum: ${pedestrianSum}`);
  }
  
  return true;
};
```

### 2.2 Environment Configuration

```typescript
// /src/config/environment.ts

export const ENV_CONFIG = {
  // API Configuration
  APIS: {
    GOOGLE_PLACES: {
      key: process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY!,
      rateLimit: 100, // requests per second
      retryAttempts: 3,
      timeout: 5000 // ms
    },
    OPENWEATHERMAP: {
      key: process.env.OPENWEATHERMAP_API_KEY!,
      baseUrl: 'https://api.openweathermap.org/data/2.5',
      rateLimit: 60, // per minute
      cacheTTL: 1800 // 30 minutes
    },
    NSO_MALTA: {
      baseUrl: 'https://nso.gov.mt/api', // hypothetical
      authToken: process.env.NSO_API_TOKEN,
      updateSchedule: '0 2 * * 1' // Weekly, Monday 2am
    }
  },
  
  // Database Configuration
  DATABASE: {
    connectionPoolSize: 20,
    statementTimeout: 30000, // 30 seconds
    idleTimeout: 10000,
    maxRetries: 3
  },
  
  // Cache Configuration
  CACHE: {
    pedestrianFlowTTL: 3600,      // 1 hour
    cpmCalculationTTL: 1800,      // 30 minutes
    demographicDataTTL: 86400,    // 24 hours
    infrastructureTTL: 604800     // 7 days
  },
  
  // Performance Targets
  PERFORMANCE: {
    maxResponseTime: 200,         // ms
    maxBulkProcessingTime: 30000, // 30 seconds for all stops
    targetAvailability: 0.999     // 99.9% uptime
  }
};
```

---

## PART 3: DATA PIPELINE ARCHITECTURE

### 3.1 ETL Pipeline Design

```mermaid
graph LR
    subgraph "Data Sources"
        A[NSO Demographics]
        B[Transport Malta]
        C[Google Places]
        D[OpenWeatherMap]
        E[Tourism Board]
        F[Event Calendar]
    end
    
    subgraph "ETL Layer"
        G[Data Collectors]
        H[Validators]
        I[Transformers]
        J[Loaders]
    end
    
    subgraph "Storage"
        K[Staging Tables]
        L[Production Tables]
        M[Archive]
    end
    
    subgraph "Processing"
        N[Calculation Engine]
        O[Sanity Checks]
        P[Cache Layer]
    end
    
    A --> G
    B --> G
    C --> G
    D --> G
    E --> G
    F --> G
    
    G --> H
    H --> I
    I --> J
    
    J --> K
    K --> L
    L --> M
    
    L --> N
    N --> O
    O --> P
```

### 3.2 Data Pipeline Implementation

```typescript
// /src/pipeline/etl-orchestrator.ts

import { CronJob } from 'cron';
import { SupabaseClient } from '@supabase/supabase-js';

export class ETLOrchestrator {
  private jobs: Map<string, CronJob> = new Map();
  
  constructor(private supabase: SupabaseClient) {}
  
  initializeJobs() {
    // Daily updates - 2 AM
    this.jobs.set('daily', new CronJob('0 2 * * *', async () => {
      await this.runDailyPipeline();
    }));
    
    // Weekly updates - Sunday 3 AM
    this.jobs.set('weekly', new CronJob('0 3 * * 0', async () => {
      await this.runWeeklyPipeline();
    }));
    
    // Monthly updates - 1st of month, 4 AM
    this.jobs.set('monthly', new CronJob('0 4 1 * *', async () => {
      await this.runMonthlyPipeline();
    }));
    
    // Real-time weather - every 30 minutes
    this.jobs.set('weather', new CronJob('*/30 * * * *', async () => {
      await this.updateWeatherData();
    }));
  }
  
  private async runDailyPipeline() {
    const pipeline = [
      { name: 'weather', handler: this.updateWeatherData },
      { name: 'events', handler: this.updateEventData },
      { name: 'traffic', handler: this.updateTrafficPatterns },
      { name: 'calculations', handler: this.recalculateMetrics }
    ];
    
    for (const step of pipeline) {
      try {
        console.log(`Starting ${step.name}...`);
        await step.handler.call(this);
        await this.logSuccess(step.name, 'daily');
      } catch (error) {
        await this.handleError(step.name, error);
      }
    }
  }
  
  private async updateWeatherData() {
    // Fetch from OpenWeatherMap
    const weatherData = await this.fetchWeatherData();
    
    // Validate
    const validated = await this.validateWeatherData(weatherData);
    
    // Transform
    const transformed = this.transformWeatherData(validated);
    
    // Load with conflict resolution
    await this.loadWithConflictResolution('weather_conditions', transformed);
  }
  
  private async loadWithConflictResolution(table: string, data: any[]) {
    // Use UPSERT with conflict resolution
    const { error } = await this.supabase
      .from(table)
      .upsert(data, {
        onConflict: 'id',
        ignoreDuplicates: false
      });
      
    if (error) throw error;
  }
}

// /src/pipeline/validators.ts

export class DataValidator {
  static validateDemographicData(data: any): ValidationResult {
    const errors: string[] = [];
    
    // Check required fields
    const requiredFields = ['locality', 'population', 'density', 'year'];
    for (const field of requiredFields) {
      if (!data[field]) errors.push(`Missing required field: ${field}`);
    }
    
    // Validate data types
    if (typeof data.population !== 'number' || data.population < 0) {
      errors.push('Population must be a positive number');
    }
    
    // Check data freshness
    const dataYear = parseInt(data.year);
    const currentYear = new Date().getFullYear();
    if (currentYear - dataYear > 2) {
      errors.push(`Data is outdated (${dataYear})`);
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings: currentYear - dataYear > 1 ? ['Data is over 1 year old'] : []
    };
  }
  
  static validateCrossSources(sources: DataSource[]): ConflictResolution {
    const conflicts: Conflict[] = [];
    
    // Compare population data from different sources
    const populationSources = sources.filter(s => s.type === 'population');
    if (populationSources.length > 1) {
      const values = populationSources.map(s => s.value);
      const variance = this.calculateVariance(values);
      
      if (variance > 0.1) { // More than 10% variance
        conflicts.push({
          field: 'population',
          sources: populationSources,
          resolution: 'use_most_recent',
          confidence: 0.7
        });
      }
    }
    
    return {
      hasConflicts: conflicts.length > 0,
      conflicts,
      resolvedData: this.resolveConflicts(conflicts)
    };
  }
}
```

---

## PART 4: ENHANCED ALGORITHM SPECIFICATIONS

### 4.1 Complete Pedestrian Flow Algorithm

```typescript
// /src/algorithms/pedestrian-flow-enhanced.ts

interface EnrichedBusStop {
  id: string;
  coordinates: { lat: number; lng: number };
  
  // Passenger data
  monthlyPassengers: number;
  routeCount: number;
  isTransportHub: boolean;
  
  // Demographic data
  populationDensity: number;
  ageDistribution: Record<string, number>;
  householdIncome: number;
  
  // Commercial data
  nearbyBusinesses: number;
  businessTypes: Record<string, number>;
  commercialDensityScore: number;
  
  // Tourism data
  nearbyHotels: number;
  touristAttractions: number;
  touristSeasonMultiplier: number;
  airbnbDensity: number;
  
  // Infrastructure
  pavementWidth: number;
  hasTrafficLights: boolean;
  nearbyPedestrianCrossings: number;
  isNearSchool: boolean;
  isNearHospital: boolean;
  
  // Temporal factors
  currentWeather: WeatherCondition;
  upcomingEvents: Event[];
  dayOfWeek: number;
  isHoliday: boolean;
  
  // Network metrics (GTFS)
  betweennessCentrality: number;
  degreeCentrality: number;
  routeImportance: number[];
  transferPoint: boolean;
  
  // Maintenance data
  lastCleaned: Date;
  lastMaintenance: Date;
  shelterCondition: number; // 1-10 scale
}

export class EnhancedPedestrianFlowCalculator {
  constructor(
    private constants: typeof CALCULATION_CONSTANTS,
    private validator: DataValidator
  ) {}
  
  async calculatePedestrianFlow(stop: EnrichedBusStop): Promise<FlowCalculation> {
    // 1. Base calculation from multiple sources
    const components = {
      busPassengerBase: this.calculateBusPassengerComponent(stop),
      demographicBase: this.calculateDemographicComponent(stop),
      commercialBase: this.calculateCommercialComponent(stop),
      tourismBase: this.calculateTourismComponent(stop),
      infrastructureBase: this.calculateInfrastructureComponent(stop),
      temporalAdjustment: this.calculateTemporalAdjustment(stop)
    };
    
    // 2. Apply weights
    const weightedFlow = this.applyWeights(components);
    
    // 3. Network importance multiplier
    const networkMultiplier = this.calculateNetworkImportance(stop);
    
    // 4. Weather adjustment
    const weatherAdjustment = this.getWeatherAdjustment(stop.currentWeather);
    
    // 5. Event boost
    const eventBoost = this.calculateEventBoost(stop.upcomingEvents);
    
    // 6. Final calculation with confidence scoring
    const baseFlow = weightedFlow * networkMultiplier * weatherAdjustment * (1 + eventBoost);
    
    // 7. Sanity checks
    const sanityCheckResult = await this.performSanityChecks(stop, baseFlow);
    
    // 8. Adjust if needed
    const adjustedFlow = sanityCheckResult.needsAdjustment 
      ? this.adjustFlow(baseFlow, sanityCheckResult)
      : baseFlow;
    
    return {
      dailyPedestrians: Math.round(adjustedFlow),
      hourlyDistribution: this.generateHourlyDistribution(adjustedFlow, stop),
      confidence: this.calculateConfidence(components, sanityCheckResult),
      components: components,
      adjustments: {
        network: networkMultiplier,
        weather: weatherAdjustment,
        events: eventBoost
      },
      metadata: {
        calculatedAt: new Date(),
        dataFreshness: this.assessDataFreshness(stop),
        warnings: sanityCheckResult.warnings
      }
    };
  }
  
  private calculateBusPassengerComponent(stop: EnrichedBusStop): number {
    // Bus passengers generate additional foot traffic
    const passengerMultiplier = stop.isTransportHub ? 2.5 : 2.3;
    const routeDiversityBonus = Math.log(stop.routeCount + 1) * 0.1;
    
    return stop.monthlyPassengers * (passengerMultiplier + routeDiversityBonus) / 30;
  }
  
  private calculateDemographicComponent(stop: EnrichedBusStop): number {
    // Population within 500m walking distance
    const walkingRadius = 500; // meters
    const effectivePopulation = stop.populationDensity * Math.PI * Math.pow(walkingRadius / 1000, 2);
    
    // Age adjustment (working age population more mobile)
    const workingAgeRatio = (stop.ageDistribution['18-65'] || 0.6);
    const mobilityFactor = 0.4 + (workingAgeRatio * 0.6);
    
    // Income adjustment (higher income = more car usage, less walking)
    const incomeAdjustment = stop.householdIncome > 30000 ? 0.8 : 1.0;
    
    return effectivePopulation * mobilityFactor * incomeAdjustment * 0.15;
  }
  
  private calculateNetworkImportance(stop: EnrichedBusStop): number {
    // GTFS network analysis metrics
    const centralityScore = (stop.betweennessCentrality * 0.6) + (stop.degreeCentrality * 0.4);
    const transferBonus = stop.transferPoint ? 1.3 : 1.0;
    const hubBonus = stop.isTransportHub ? 1.5 : 1.0;
    
    return Math.max(1.0, centralityScore * transferBonus * hubBonus);
  }
  
  private async performSanityChecks(
    stop: EnrichedBusStop, 
    calculatedFlow: number
  ): Promise<SanityCheckResult> {
    const warnings: string[] = [];
    let needsAdjustment = false;
    let adjustmentFactor = 1.0;
    
    // Check 1: Compare with similar stops
    const similarStops = await this.findSimilarStops(stop);
    const avgSimilarFlow = this.calculateAverage(similarStops.map(s => s.flow));
    
    if (Math.abs(calculatedFlow - avgSimilarFlow) / avgSimilarFlow > 0.5) {
      warnings.push(`Flow differs significantly from similar stops (avg: ${avgSimilarFlow})`);
      if (calculatedFlow > avgSimilarFlow * 2) {
        needsAdjustment = true;
        adjustmentFactor = 0.7;
      }
    }
    
    // Check 2: Physical constraints
    const maxPhysicalCapacity = this.calculateMaxPhysicalCapacity(stop);
    if (calculatedFlow > maxPhysicalCapacity) {
      warnings.push(`Exceeds physical capacity (max: ${maxPhysicalCapacity})`);
      needsAdjustment = true;
      adjustmentFactor = Math.min(adjustmentFactor, maxPhysicalCapacity / calculatedFlow);
    }
    
    // Check 3: Historical bounds
    const historicalBounds = await this.getHistoricalBounds();
    if (calculatedFlow > historicalBounds.max || calculatedFlow < historicalBounds.min) {
      warnings.push(`Outside historical bounds (${historicalBounds.min}-${historicalBounds.max})`);
    }
    
    return {
      passed: warnings.length === 0,
      warnings,
      needsAdjustment,
      adjustmentFactor,
      confidence: 1.0 - (warnings.length * 0.1)
    };
  }
}
```

### 4.2 Dynamic CPM Calculation

```typescript
// /src/algorithms/cpm-calculator.ts

export class DynamicCPMCalculator {
  calculateCPM(
    stop: EnrichedBusStop,
    flow: FlowCalculation,
    campaignDetails?: CampaignDetails
  ): CPMCalculation {
    // 1. Base CPM from impressions
    const dailyImpressions = flow.dailyPedestrians * 
      this.constants.THRESHOLDS.IMPRESSION_VISIBILITY_SECONDS / 86400;
    
    const monthlyImpressions = dailyImpressions * 30;
    const baseCPM = this.constants.CPM_RATES.BASE_RATE_EUR;
    
    // 2. Location quality multiplier
    const locationMultiplier = this.calculateLocationQuality(stop);
    
    // 3. Audience quality multiplier
    const audienceMultiplier = this.calculateAudienceQuality(stop);
    
    // 4. Temporal value adjustment
    const temporalAdjustment = this.calculateTemporalValue(stop);
    
    // 5. Competition adjustment
    const competitionAdjustment = this.calculateCompetitionAdjustment(stop);
    
    // Base rate calculation
    let adjustedCPM = baseCPM * locationMultiplier * audienceMultiplier * 
      temporalAdjustment * competitionAdjustment;
    
    // 6. Apply campaign discounts if applicable
    if (campaignDetails) {
      adjustedCPM = this.applyCampaignDiscounts(adjustedCPM, campaignDetails);
    }
    
    // 7. Ensure within market bounds
    adjustedCPM = Math.max(
      this.constants.CPM_RATES.BASE_RATE_EUR * 0.5,
      Math.min(adjustedCPM, this.constants.CPM_RATES.BASE_RATE_EUR * 3)
    );
    
    return {
      cpm: parseFloat(adjustedCPM.toFixed(2)),
      monthlyRate: (adjustedCPM * monthlyImpressions / 1000),
      factors: {
        base: baseCPM,
        location: locationMultiplier,
        audience: audienceMultiplier,
        temporal: temporalAdjustment,
        competition: competitionAdjustment,
        discount: campaignDetails ? this.calculateTotalDiscount(campaignDetails) : 0
      },
      impressions: {
        daily: dailyImpressions,
        monthly: monthlyImpressions
      },
      confidence: flow.confidence
    };
  }
  
  private calculateLocationQuality(stop: EnrichedBusStop): number {
    let score = 1.0;
    
    // Premium locations
    if (stop.commercialDensityScore > 0.8) score *= 1.3;
    if (stop.touristAttractions > 3) score *= 1.2;
    if (stop.isTransportHub) score *= 1.25;
    
    // Penalties
    if (stop.shelterCondition < 5) score *= 0.9;
    if (!stop.hasTrafficLights) score *= 0.95;
    
    return score;
  }
  
  private applyCampaignDiscounts(
    baseCPM: number, 
    campaign: CampaignDetails
  ): number {
    let discountedCPM = baseCPM;
    
    // Volume discount
    const volumeDiscount = this.getVolumeDiscount(campaign.numberOfStops);
    discountedCPM *= (1 - volumeDiscount);
    
    // Contract length discount
    const contractDiscount = this.getContractDiscount(campaign.durationMonths);
    discountedCPM *= (1 - contractDiscount);
    
    // Advance booking discount
    if (campaign.advanceBookingDays > 30) {
      discountedCPM *= 0.95;
    }
    
    return discountedCPM;
  }
}
```

---

## PART 5: API INTEGRATION SPECIFICATIONS

### 5.1 External API Integration Details

```typescript
// /src/integrations/api-specifications.ts

export const API_SPECIFICATIONS = {
  GOOGLE_PLACES: {
    endpoints: {
      nearbySearch: {
        url: 'https://maps.googleapis.com/maps/api/place/nearbysearch/json',
        method: 'GET',
        rateLimit: { requests: 100, per: 'second' },
        params: {
          location: 'lat,lng',
          radius: 'meters (max 50000)',
          type: 'business_type',
          key: 'api_key'
        },
        response: {
          results: [{
            place_id: 'string',
            name: 'string',
            types: ['string'],
            rating: 'number',
            user_ratings_total: 'number',
            geometry: {
              location: { lat: 'number', lng: 'number' }
            }
          }]
        }
      }
    },
    errorHandling: {
      OVER_QUERY_LIMIT: { wait: 1000, retry: true },
      REQUEST_DENIED: { wait: 0, retry: false },
      INVALID_REQUEST: { wait: 0, retry: false }
    }
  },
  
  OPENWEATHERMAP: {
    endpoints: {
      current: {
        url: 'https://api.openweathermap.org/data/2.5/weather',
        method: 'GET',
        cache: { ttl: 1800, key: 'weather:{lat}:{lon}' },
        params: {
          lat: 'latitude',
          lon: 'longitude',
          appid: 'api_key',
          units: 'metric'
        },
        response: {
          weather: [{ main: 'string', description: 'string' }],
          main: { temp: 'number', humidity: 'number' },
          wind: { speed: 'number' },
          rain: { '1h': 'number' }
        }
      }
    }
  },
  
  NSO_MALTA: {
    endpoints: {
      demographics: {
        url: '/demographics/locality',
        method: 'GET',
        auth: { type: 'bearer', token: 'env:NSO_API_TOKEN' },
        params: {
          locality: 'string',
          year: 'number'
        },
        response: {
          population: 'number',
          density: 'number',
          households: 'number',
          ageDistribution: 'object'
        }
      }
    }
  },
  
  MTA_TOURISM: {
    endpoints: {
      arrivals: {
        url: 'https://api.mta.com.mt/tourism/arrivals',
        method: 'GET',
        updateFrequency: 'monthly',
        response: {
          month: 'string',
          arrivals: 'number',
          nationality: 'object',
          accommodation: 'object'
        }
      }
    }
  }
};

// Integration wrapper with retry logic
export class APIIntegrationService {
  private retryConfig = {
    maxRetries: 3,
    backoff: 'exponential',
    initialDelay: 1000
  };
  
  async fetchWithRetry(
    endpoint: string, 
    params: any, 
    options: RequestOptions
  ): Promise<any> {
    let lastError;
    
    for (let attempt = 0; attempt < this.retryConfig.maxRetries; attempt++) {
      try {
        const response = await this.makeRequest(endpoint, params, options);
        
        if (response.ok) {
          return await response.json();
        }
        
        // Handle rate limiting
        if (response.status === 429) {
          const retryAfter = response.headers.get('Retry-After') || 60;
          await this.delay(parseInt(retryAfter) * 1000);
          continue;
        }
        
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        
      } catch (error) {
        lastError = error;
        
        if (attempt < this.retryConfig.maxRetries - 1) {
          const delay = this.calculateBackoff(attempt);
          await this.delay(delay);
        }
      }
    }
    
    throw lastError;
  }
  
  private calculateBackoff(attempt: number): number {
    return this.retryConfig.initialDelay * Math.pow(2, attempt);
  }
}
```

### 5.2 Data Source Priority Matrix

```typescript
// /src/integrations/data-priority.ts

export const DATA_SOURCE_PRIORITY = {
  population: [
    { source: 'NSO', weight: 0.7, freshness: 'yearly' },
    { source: 'Census', weight: 0.3, freshness: '10-yearly' }
  ],
  
  commercial_activity: [
    { source: 'GooglePlaces', weight: 0.5, freshness: 'real-time' },
    { source: 'BusinessRegistry', weight: 0.3, freshness: 'quarterly' },
    { source: 'OpenStreetMap', weight: 0.2, freshness: 'variable' }
  ],
  
  tourism: [
    { source: 'MTA', weight: 0.4, freshness: 'monthly' },
    { source: 'Airbnb', weight: 0.3, freshness: 'daily' },
    { source: 'TripAdvisor', weight: 0.3, freshness: 'real-time' }
  ],
  
  transport: [
    { source: 'TransportMalta', weight: 0.6, freshness: 'monthly' },
    { source: 'GTFS', weight: 0.4, freshness: 'weekly' }
  ]
};

// Conflict resolution
export class DataConflictResolver {
  resolveConflicts(dataSources: DataPoint[]): ResolvedData {
    // Group by data type
    const grouped = this.groupByType(dataSources);
    
    const resolved: any = {};
    
    for (const [type, sources] of Object.entries(grouped)) {
      // Get priority configuration
      const priorities = DATA_SOURCE_PRIORITY[type];
      
      // Weight by source reliability and freshness
      let weightedSum = 0;
      let totalWeight = 0;
      
      for (const source of sources) {
        const priority = priorities.find(p => p.source === source.source);
        if (priority) {
          const freshnessMultiplier = this.getFreshnessMultiplier(source.timestamp);
          const effectiveWeight = priority.weight * freshnessMultiplier;
          
          weightedSum += source.value * effectiveWeight;
          totalWeight += effectiveWeight;
        }
      }
      
      resolved[type] = {
        value: weightedSum / totalWeight,
        confidence: this.calculateConfidence(sources),
        sources: sources.map(s => s.source),
        resolvedAt: new Date()
      };
    }
    
    return resolved;
  }
}
```

---

## PART 6: DATABASE SCHEMA & OPTIMIZATION

### 6.1 Complete Database Schema

```sql
-- Core Tables
CREATE TABLE bus_stops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tm_ref_no VARCHAR(20) UNIQUE NOT NULL,
  tm_ref_name VARCHAR(255) NOT NULL,
  coordinates GEOGRAPHY(POINT) NOT NULL,
  locality VARCHAR(100) NOT NULL,
  address TEXT,
  
  -- Network metrics
  route_count INTEGER DEFAULT 0,
  is_transport_hub BOOLEAN DEFAULT FALSE,
  betweenness_centrality DECIMAL(5,4) DEFAULT 0,
  degree_centrality DECIMAL(5,4) DEFAULT 0,
  
  -- Infrastructure
  has_shelter BOOLEAN DEFAULT FALSE,
  shelter_type VARCHAR(20),
  shelter_size VARCHAR(20),
  shelter_condition INTEGER CHECK (shelter_condition BETWEEN 1 AND 10),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create spatial index
CREATE INDEX idx_bus_stops_coordinates ON bus_stops USING GIST (coordinates);
CREATE INDEX idx_bus_stops_locality ON bus_stops (locality);
CREATE INDEX idx_bus_stops_transport_hub ON bus_stops (is_transport_hub) WHERE is_transport_hub = TRUE;

-- Passenger data with partitioning
CREATE TABLE bus_passengers (
  stop_id UUID REFERENCES bus_stops(id),
  month DATE NOT NULL,
  passenger_count INTEGER NOT NULL,
  data_quality_score DECIMAL(3,2) DEFAULT 1.0,
  source VARCHAR(50),
  
  PRIMARY KEY (stop_id, month)
) PARTITION BY RANGE (month);

-- Create monthly partitions
CREATE TABLE bus_passengers_2024_01 PARTITION OF bus_passengers
  FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
-- ... continue for each month

-- Demographics
CREATE TABLE demographics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  locality VARCHAR(100) NOT NULL,
  year INTEGER NOT NULL,
  population INTEGER NOT NULL,
  density DECIMAL(10,2),
  households INTEGER,
  avg_household_size DECIMAL(3,2),
  age_distribution JSONB,
  income_brackets JSONB,
  employment_rate DECIMAL(3,2),
  
  UNIQUE(locality, year)
);

CREATE INDEX idx_demographics_locality_year ON demographics (locality, year DESC);

-- Commercial activity
CREATE TABLE commercial_density (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID REFERENCES bus_stops(id),
  
  retail_count INTEGER DEFAULT 0,
  restaurant_count INTEGER DEFAULT 0,
  office_count INTEGER DEFAULT 0,
  service_count INTEGER DEFAULT 0,
  
  total_businesses INTEGER GENERATED ALWAYS AS 
    (retail_count + restaurant_count + office_count + service_count) STORED,
  
  commercial_score DECIMAL(3,2),
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_commercial_density_stop ON commercial_density (stop_id);
CREATE INDEX idx_commercial_density_score ON commercial_density (commercial_score DESC);

-- Tourism data
CREATE TABLE tourism_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID REFERENCES bus_stops(id),
  
  nearby_hotels INTEGER DEFAULT 0,
  hotel_beds INTEGER DEFAULT 0,
  tourist_attractions INTEGER DEFAULT 0,
  attraction_visitors_annual INTEGER,
  airbnb_listings INTEGER DEFAULT 0,
  
  tourism_score DECIMAL(3,2),
  seasonality_factor JSONB, -- Monthly multipliers
  
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- Infrastructure quality
CREATE TABLE infrastructure (
  stop_id UUID PRIMARY KEY REFERENCES bus_stops(id),
  
  pavement_width DECIMAL(3,1),
  road_type VARCHAR(50),
  road_lanes INTEGER,
  has_traffic_lights BOOLEAN DEFAULT FALSE,
  pedestrian_crossings_nearby INTEGER DEFAULT 0,
  street_lighting_quality INTEGER CHECK (street_lighting_quality BETWEEN 1 AND 10),
  
  -- Proximity features
  near_school BOOLEAN DEFAULT FALSE,
  near_hospital BOOLEAN DEFAULT FALSE,
  near_shopping_center BOOLEAN DEFAULT FALSE,
  near_parking BOOLEAN DEFAULT FALSE,
  
  walkability_score DECIMAL(3,2),
  last_surveyed DATE
);

-- Weather conditions (time-series)
CREATE TABLE weather_conditions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recorded_at TIMESTAMPTZ NOT NULL,
  locality VARCHAR(100) NOT NULL,
  
  temperature DECIMAL(3,1),
  humidity INTEGER,
  rainfall_mm DECIMAL(5,2),
  wind_speed_kmh DECIMAL(4,1),
  conditions VARCHAR(50),
  
  pedestrian_impact_factor DECIMAL(3,2) DEFAULT 1.0
);

CREATE INDEX idx_weather_time_locality ON weather_conditions (recorded_at DESC, locality);

-- Events calendar
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_name VARCHAR(255) NOT NULL,
  event_type VARCHAR(50),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  
  location_point GEOGRAPHY(POINT),
  impact_radius_meters INTEGER DEFAULT 500,
  expected_attendance INTEGER,
  
  pedestrian_multiplier DECIMAL(3,2) DEFAULT 1.5
);

CREATE INDEX idx_events_dates ON events (start_date, end_date);
CREATE INDEX idx_events_location ON events USING GIST (location_point);

-- Calculated metrics (materialized view for performance)
CREATE MATERIALIZED VIEW stop_metrics AS
WITH flow_calc AS (
  SELECT 
    bs.id,
    bs.tm_ref_no,
    -- Pedestrian flow calculation
    (
      COALESCE(bp.avg_passengers * 2.3, 0) * 0.35 +
      COALESCE(d.density * 0.15, 0) * 0.20 +
      COALESCE(cd.commercial_score * 5000, 0) * 0.15 +
      COALESCE(tm.tourism_score * 3000, 0) * 0.15 +
      COALESCE(i.walkability_score * 2000, 0) * 0.10 +
      COALESCE(bs.betweenness_centrality * 1000, 0) * 0.05
    ) AS daily_pedestrians,
    
    -- Data quality score
    CASE 
      WHEN bp.data_quality_score IS NULL THEN 0.5
      ELSE bp.data_quality_score
    END * 
    CASE 
      WHEN d.year >= EXTRACT(YEAR FROM NOW()) - 1 THEN 1.0
      ELSE 0.8
    END AS confidence_score
    
  FROM bus_stops bs
  LEFT JOIN LATERAL (
    SELECT AVG(passenger_count) as avg_passengers, 
           AVG(data_quality_score) as data_quality_score
    FROM bus_passengers 
    WHERE stop_id = bs.id 
      AND month >= NOW() - INTERVAL '12 months'
  ) bp ON TRUE
  LEFT JOIN LATERAL (
    SELECT * FROM demographics 
    WHERE locality = bs.locality 
    ORDER BY year DESC 
    LIMIT 1
  ) d ON TRUE
  LEFT JOIN commercial_density cd ON cd.stop_id = bs.id
  LEFT JOIN tourism_metrics tm ON tm.stop_id = bs.id
  LEFT JOIN infrastructure i ON i.stop_id = bs.id
)
SELECT 
  *,
  -- CPM calculation
  daily_pedestrians * 5 / 86400 * 1000 AS daily_impressions,
  8.50 * (1 + (daily_pedestrians - 2000) / 10000) AS cpm_rate
FROM flow_calc;

CREATE UNIQUE INDEX idx_stop_metrics_id ON stop_metrics (id);
CREATE INDEX idx_stop_metrics_flow ON stop_metrics (daily_pedestrians DESC);

-- Refresh strategy
CREATE OR REPLACE FUNCTION refresh_stop_metrics()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY stop_metrics;
END;
$$ LANGUAGE plpgsql;
```

### 6.2 Database Optimization Strategy

```typescript
// /src/database/optimization.ts

export const DATABASE_OPTIMIZATIONS = {
  // Index strategy
  indexes: {
    // Covering indexes for common queries
    pedestrianFlowQuery: `
      CREATE INDEX idx_covering_pedestrian_flow ON bus_stops 
      INCLUDE (tm_ref_no, coordinates, locality, route_count);
    `,
    
    // Partial indexes for filtered queries
    highTrafficStops: `
      CREATE INDEX idx_high_traffic_stops ON stop_metrics (daily_pedestrians DESC)
      WHERE daily_pedestrians > 5000;
    `,
    
    // GiST indexes for geographic queries
    spatialQueries: `
      CREATE INDEX idx_stops_geography ON bus_stops USING GIST (coordinates);
      CREATE INDEX idx_events_geography ON events USING GIST (location_point);
    `
  },
  
  // Query optimization
  queryPatterns: {
    // Use CTEs for complex calculations
    complexCalculation: `
      WITH passenger_stats AS (
        SELECT stop_id, AVG(passenger_count) as avg_passengers
        FROM bus_passengers
        WHERE month >= NOW() - INTERVAL '3 months'
        GROUP BY stop_id
      ),
      demographic_stats AS (
        SELECT locality, population, density
        FROM demographics
        WHERE year = EXTRACT(YEAR FROM NOW())
      )
      SELECT 
        bs.*,
        ps.avg_passengers,
        ds.population,
        ds.density
      FROM bus_stops bs
      LEFT JOIN passenger_stats ps ON ps.stop_id = bs.id
      LEFT JOIN demographic_stats ds ON ds.locality = bs.locality;
    `,
    
    // Batch updates for performance
    batchUpdate: `
      UPDATE bus_stops
      SET updated_at = NOW()
      FROM (
        SELECT unnest($1::uuid[]) as id
      ) as updates
      WHERE bus_stops.id = updates.id;
    `
  },
  
  // Connection pooling
  pooling: {
    min: 5,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
    statement_timeout: 30000
  },
  
  // Maintenance tasks
  maintenance: {
    vacuum: 'VACUUM ANALYZE bus_stops, bus_passengers, stop_metrics;',
    reindex: 'REINDEX TABLE CONCURRENTLY bus_stops;',
    statistics: 'ANALYZE bus_stops, demographics, commercial_density;'
  }
};
```

---

## PART 7: TESTING INFRASTRUCTURE

### 7.1 Testing Strategy

```typescript
// /src/testing/test-strategy.ts

export const TEST_CONFIGURATION = {
  unit: {
    framework: 'jest',
    coverage: {
      statements: 80,
      branches: 75,
      functions: 80,
      lines: 80
    },
    patterns: [
      'src/**/*.test.ts',
      'src/**/*.spec.ts'
    ]
  },
  
  integration: {
    framework: 'jest + supertest',
    database: 'test database with fixtures',
    mocks: {
      externalAPIs: true,
      useRecordedResponses: true
    }
  },
  
  e2e: {
    framework: 'cypress',
    browsers: ['chrome', 'firefox'],
    viewport: { width: 1280, height: 720 }
  },
  
  performance: {
    tool: 'k6',
    thresholds: {
      http_req_duration: ['p(95)<500'],
      http_req_failed: ['rate<0.01']
    }
  }
};
```

### 7.2 Test Examples

```typescript
// /src/algorithms/__tests__/pedestrian-flow.test.ts

describe('PedestrianFlowCalculator', () => {
  let calculator: EnhancedPedestrianFlowCalculator;
  let mockStop: EnrichedBusStop;
  
  beforeEach(() => {
    calculator = new EnhancedPedestrianFlowCalculator(
      CALCULATION_CONSTANTS,
      new DataValidator()
    );
    
    mockStop = createMockBusStop({
      monthlyPassengers: 10000,
      populationDensity: 5000,
      commercialDensityScore: 0.7,
      isTransportHub: true
    });
  });
  
  describe('calculatePedestrianFlow', () => {
    it('should calculate flow within expected range', async () => {
      const result = await calculator.calculatePedestrianFlow(mockStop);
      
      expect(result.dailyPedestrians).toBeGreaterThan(1000);
      expect(result.dailyPedestrians).toBeLessThan(10000);
      expect(result.confidence).toBeGreaterThan(0.7);
    });
    
    it('should apply transport hub multiplier', async () => {
      const hubResult = await calculator.calculatePedestrianFlow(mockStop);
      const nonHubStop = { ...mockStop, isTransportHub: false };
      const nonHubResult = await calculator.calculatePedestrianFlow(nonHubStop);
      
      expect(hubResult.dailyPedestrians).toBeGreaterThan(
        nonHubResult.dailyPedestrians * 1.2
      );
    });
    
    it('should handle missing data gracefully', async () => {
      const incompleteStop = {
        ...mockStop,
        commercialDensityScore: null,
        touristAttractions: undefined
      };
      
      const result = await calculator.calculatePedestrianFlow(incompleteStop);
      
      expect(result.dailyPedestrians).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThan(0.7);
      expect(result.metadata.warnings).toContain('Missing commercial data');
    });
  });
  
  describe('sanity checks', () => {
    it('should flag unrealistic values', async () => {
      const unrealisticStop = {
        ...mockStop,
        monthlyPassengers: 1000000 // 1 million passengers
      };
      
      const result = await calculator.calculatePedestrianFlow(unrealisticStop);
      
      expect(result.metadata.warnings).toContain(
        'Flow differs significantly from similar stops'
      );
    });
  });
});

// /src/api/__tests__/integration.test.ts

describe('API Integration Tests', () => {
  let apiService: APIIntegrationService;
  
  beforeEach(() => {
    apiService = new APIIntegrationService();
  });
  
  describe('Google Places Integration', () => {
    it('should handle rate limiting gracefully', async () => {
      // Mock rate limited response
      fetchMock.mockResponseOnce('', { 
        status: 429, 
        headers: { 'Retry-After': '2' } 
      });
      fetchMock.mockResponseOnce(JSON.stringify({ results: [] }));
      
      const result = await apiService.fetchWithRetry(
        'places/nearby',
        { location: '35.8989,14.5146', radius: 500 },
        { retries: 3 }
      );
      
      expect(result).toBeDefined();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    
    it('should cache responses appropriately', async () => {
      const cache = new CacheService();
      const cacheKey = 'places:35.8989:14.5146';
      
      // First call
      await apiService.fetchPlacesData({ lat: 35.8989, lng: 14.5146 });
      
      // Second call should use cache
      const cached = await cache.get(cacheKey);
      expect(cached).toBeDefined();
    });
  });
});

// /src/e2e/pedestrian-flow.cy.ts

describe('Pedestrian Flow Dashboard E2E', () => {
  beforeEach(() => {
    cy.login('test@example.com', 'password');
    cy.visit('/dashboard/pedestrian-flow');
  });
  
  it('should display flow calculations for all stops', () => {
    cy.get('[data-testid="stop-list"]')
      .children()
      .should('have.length.greaterThan', 100);
    
    cy.get('[data-testid="stop-card"]').first().within(() => {
      cy.get('[data-testid="daily-flow"]').should('exist');
      cy.get('[data-testid="confidence-score"]').should('exist');
      cy.get('[data-testid="last-updated"]').should('exist');
    });
  });
  
  it('should filter stops by flow range', () => {
    cy.get('[data-testid="flow-filter-min"]').type('5000');
    cy.get('[data-testid="apply-filters"]').click();
    
    cy.get('[data-testid="stop-card"]').each(($el) => {
      cy.wrap($el)
        .find('[data-testid="daily-flow"]')
        .invoke('text')
        .then(text => {
          const flow = parseInt(text.replace(/,/g, ''));
          expect(flow).to.be.at.least(5000);
        });
    });
  });
});
```

---

## PART 8: DEPLOYMENT & MONITORING

### 8.1 Deployment Strategy

```yaml
# /deployment/docker-compose.yml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - NODE_ENV=production
    ports:
      - "3000:3000"
    depends_on:
      - db
      - redis
      - migrate
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  db:
    image: supabase/postgres:14
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  migrate:
    build:
      context: .
      dockerfile: Dockerfile.migrate
    environment:
      - DATABASE_URL=${DATABASE_URL}
    depends_on:
      - db
    command: ["npm", "run", "migrate:deploy"]

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - app

volumes:
  postgres_data:
  redis_data:
```

### 8.2 CI/CD Pipeline

```yaml
# /.github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: |
          npm run test:unit
          npm run test:integration
        env:
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
      
      - name: Check coverage
        run: npm run test:coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: |
          docker build -t outdoor-media-platform:${{ github.sha }} .
          docker tag outdoor-media-platform:${{ github.sha }} outdoor-media-platform:latest
      
      - name: Push to registry
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker push outdoor-media-platform:${{ github.sha }}
          docker push outdoor-media-platform:latest

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to production
        uses: appleboy/ssh-action@v0.1.5
        with:
          host: ${{ secrets.PRODUCTION_HOST }}
          username: ${{ secrets.PRODUCTION_USER }}
          key: ${{ secrets.PRODUCTION_SSH_KEY }}
          script: |
            cd /opt/outdoor-media-platform
            docker-compose pull
            docker-compose up -d --no-deps app
            docker-compose run --rm migrate
            docker-compose exec app npm run health-check
```

### 8.3 Monitoring & Observability

```typescript
// /src/monitoring/setup.ts

import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { MeterProvider } from '@opentelemetry/sdk-metrics-base';
import * as Sentry from '@sentry/node';

// Metrics setup
export const setupMetrics = () => {
  const prometheusExporter = new PrometheusExporter({
    port: 9090,
  });
  
  const meterProvider = new MeterProvider({
    exporter: prometheusExporter,
    interval: 10000, // 10 seconds
  });
  
  const meter = meterProvider.getMeter('outdoor-media-platform');
  
  // Custom metrics
  const pedestrianFlowHistogram = meter.createHistogram('pedestrian_flow_calculated', {
    description: 'Distribution of calculated pedestrian flows',
    unit: 'people',
  });
  
  const cpmCalculationDuration = meter.createHistogram('cpm_calculation_duration', {
    description: 'Time taken to calculate CPM',
    unit: 'milliseconds',
  });
  
  const apiCallCounter = meter.createCounter('external_api_calls', {
    description: 'Number of external API calls',
  });
  
  return {
    pedestrianFlowHistogram,
    cpmCalculationDuration,
    apiCallCounter,
  };
};

// Error tracking setup
export const setupErrorTracking = () => {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    integrations: [
      new Sentry.Integrations.Http({ tracing: true }),
      new Sentry.Integrations.Postgres(),
    ],
    tracesSampleRate: 0.1,
    profilesSampleRate: 0.1,
  });
};

// Health check endpoint
export const healthCheck = async (req: Request, res: Response) => {
  const checks = {
    database: await checkDatabase(),
    redis: await checkRedis(),
    externalAPIs: await checkExternalAPIs(),
  };
  
  const allHealthy = Object.values(checks).every(check => check.status === 'healthy');
  
  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'healthy' : 'degraded',
    checks,
    timestamp: new Date().toISOString(),
  });
};

// Alerting configuration
export const ALERT_RULES = {
  highErrorRate: {
    condition: 'rate(http_requests_total{status=~"5.."}[5m]) > 0.05',
    severity: 'critical',
    message: 'Error rate exceeds 5% threshold',
  },
  
  slowResponse: {
    condition: 'histogram_quantile(0.95, http_request_duration_seconds) > 1',
    severity: 'warning',
    message: '95th percentile response time exceeds 1 second',
  },
  
  lowDataQuality: {
    condition: 'avg(data_quality_score) < 0.7',
    severity: 'warning',
    message: 'Average data quality score below threshold',
  },
  
  apiQuotaExhaustion: {
    condition: 'external_api_calls_remaining < 1000',
    severity: 'warning',
    message: 'API quota running low',
  },
};
```

---

## PART 9: SECURITY ARCHITECTURE

### 9.1 Security Implementation

```typescript
// /src/security/implementation.ts

import { createHash } from 'crypto';
import jwt from 'jsonwebtoken';

export class SecurityManager {
  // API Key Management
  generateAPIKey(): { key: string; hashedKey: string } {
    const key = this.generateSecureToken(32);
    const hashedKey = this.hashAPIKey(key);
    
    return { key, hashedKey };
  }
  
  private hashAPIKey(key: string): string {
    return createHash('sha256').update(key).digest('hex');
  }
  
  // Row Level Security for Supabase
  static RLS_POLICIES = {
    bus_stops: `
      -- Public read access
      CREATE POLICY "Public can view bus stops" ON bus_stops
        FOR SELECT USING (true);
      
      -- Authenticated users can update
      CREATE POLICY "Authenticated can update stops" ON bus_stops
        FOR UPDATE USING (auth.role() = 'authenticated');
    `,
    
    commercial_data: `
      -- Restricted to paid users
      CREATE POLICY "Paid users can view commercial data" ON commercial_density
        FOR SELECT USING (
          auth.jwt() ->> 'subscription_tier' IN ('professional', 'enterprise')
        );
    `,
    
    calculations: `
      -- Users can only see their own calculations
      CREATE POLICY "Users see own calculations" ON user_calculations
        FOR ALL USING (auth.uid() = user_id);
    `
  };
  
  // Input validation
  validateBusStopInput(input: any): ValidationResult {
    const schema = z.object({
      tm_ref_no: z.string().regex(/^[A-Z0-9]{2,10}$/),
      coordinates: z.object({
        lat: z.number().min(35.8).max(36.1), // Malta bounds
        lng: z.number().min(14.1).max(14.6)
      }),
      locality: z.string().min(2).max(50)
    });
    
    try {
      schema.parse(input);
      return { valid: true };
    } catch (error) {
      return { valid: false, errors: error.errors };
    }
  }
  
  // Rate limiting
  rateLimiter = {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    
    // Different limits for different endpoints
    customLimits: {
      '/api/calculations': { windowMs: 60000, max: 10 },
      '/api/bulk-export': { windowMs: 3600000, max: 5 },
      '/api/public/*': { windowMs: 60000, max: 60 }
    }
  };
}

// Data encryption for sensitive fields
export class DataEncryption {
  private algorithm = 'aes-256-gcm';
  private key: Buffer;
  
  constructor() {
    this.key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  }
  
  encrypt(text: string): EncryptedData {
    const iv = randomBytes(16);
    const cipher = createCipheriv(this.algorithm, this.key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }
  
  decrypt(encryptedData: EncryptedData): string {
    const decipher = createDecipheriv(
      this.algorithm,
      this.key,
      Buffer.from(encryptedData.iv, 'hex')
    );
    
    decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));
    
    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
```

### 9.2 Authentication & Authorization

```typescript
// /src/auth/rbac.ts

export const ROLES_PERMISSIONS = {
  public: {
    bus_stops: ['read'],
    basic_metrics: ['read'],
  },
  
  free_tier: {
    bus_stops: ['read'],
    basic_metrics: ['read'],
    calculations: ['read:limited'], // 10 per day
  },
  
  professional: {
    bus_stops: ['read', 'update'],
    all_metrics: ['read'],
    calculations: ['read:unlimited', 'create'],
    exports: ['create:limited'], // 100 per month
  },
  
  enterprise: {
    bus_stops: ['read', 'update', 'create', 'delete'],
    all_metrics: ['read', 'create', 'update'],
    calculations: ['read:unlimited', 'create:unlimited'],
    exports: ['create:unlimited'],
    api_access: ['full'],
  },
  
  admin: {
    '*': ['*'], // Full access
  }
};

export class AuthorizationMiddleware {
  checkPermission(role: string, resource: string, action: string): boolean {
    const rolePermissions = ROLES_PERMISSIONS[role];
    if (!rolePermissions) return false;
    
    // Check wildcard permissions
    if (rolePermissions['*']?.includes('*')) return true;
    
    const resourcePermissions = rolePermissions[resource];
    if (!resourcePermissions) return false;
    
    return resourcePermissions.includes(action) || 
           resourcePermissions.includes(`${action}:unlimited`);
  }
  
  middleware(resource: string, action: string) {
    return (req: Request, res: Response, next: NextFunction) => {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      if (!this.checkPermission(user.role, resource, action)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
      
      next();
    };
  }
}
```

---

## PART 10: ERROR HANDLING & RECOVERY

### 10.1 Comprehensive Error Handling

```typescript
// /src/errors/handlers.ts

export class ErrorHandler {
  static async handleCalculationError(
    error: Error,
    context: CalculationContext
  ): Promise<FallbackResult> {
    logger.error('Calculation error', { error, context });
    
    // Determine error type and recovery strategy
    if (error instanceof DataUnavailableError) {
      return this.handleMissingData(context);
    }
    
    if (error instanceof APILimitError) {
      return this.handleAPILimit(context);
    }
    
    if (error instanceof ValidationError) {
      return this.handleValidationError(context);
    }
    
    // Generic fallback
    return this.genericFallback(context);
  }
  
  private static async handleMissingData(
    context: CalculationContext
  ): Promise<FallbackResult> {
    // Use historical data if available
    const historical = await this.getHistoricalData(context.stopId);
    
    if (historical) {
      return {
        value: historical.avgValue,
        confidence: 0.6,
        source: 'historical_fallback',
        warnings: ['Using historical data due to missing current data']
      };
    }
    
    // Use similar stops
    const similar = await this.getSimilarStopsAverage(context.stopId);
    
    if (similar) {
      return {
        value: similar.avgValue,
        confidence: 0.5,
        source: 'similar_stops_fallback',
        warnings: ['Using similar stops average due to missing data']
      };
    }
    
    // Last resort - use defaults
    return {
      value: FALLBACK_DEFAULTS[context.calculationType],
      confidence: 0.3,
      source: 'default_fallback',
      warnings: ['Using default values - insufficient data available']
    };
  }
  
  private static async handleAPILimit(
    context: CalculationContext
  ): Promise<FallbackResult> {
    // Check cache first
    const cached = await cache.get(`${context.type}:${context.stopId}`);
    
    if (cached && this.isCacheFresh(cached)) {
      return {
        value: cached.value,
        confidence: 0.8,
        source: 'cache',
        warnings: ['Using cached data due to API limit']
      };
    }
    
    // Queue for later processing
    await queue.add('delayed_calculation', {
      context,
      retryAfter: this.getAPIResetTime()
    });
    
    // Return degraded result
    return this.getDegradedResult(context);
  }
}

// Recovery procedures
export class RecoveryManager {
  static async recoverFromSystemFailure(): Promise<void> {
    // 1. Check data integrity
    const integrityCheck = await this.checkDataIntegrity();
    
    if (!integrityCheck.passed) {
      await this.repairData(integrityCheck.issues);
    }
    
    // 2. Resync external data
    await this.resyncExternalData();
    
    // 3. Recalculate affected metrics
    await this.recalculateMetrics(integrityCheck.affectedStops);
    
    // 4. Clear invalid cache entries
    await this.clearInvalidCache();
    
    // 5. Notify administrators
    await this.notifyAdmins('System recovered from failure', {
      issues: integrityCheck.issues,
      repaired: true,
      timestamp: new Date()
    });
  }
  
  static async checkDataIntegrity(): Promise<IntegrityCheckResult> {
    const issues: DataIssue[] = [];
    
    // Check for orphaned records
    const orphanedPassengers = await db.query(`
      SELECT COUNT(*) FROM bus_passengers bp
      LEFT JOIN bus_stops bs ON bp.stop_id = bs.id
      WHERE bs.id IS NULL
    `);
    
    if (orphanedPassengers.count > 0) {
      issues.push({
        type: 'orphaned_records',
        table: 'bus_passengers',
        count: orphanedPassengers.count
      });
    }
    
    // Check for data staleness
    const staleData = await db.query(`
      SELECT stop_id, MAX(updated_at) as last_update
      FROM stop_metrics
      GROUP BY stop_id
      HAVING MAX(updated_at) < NOW() - INTERVAL '7 days'
    `);
    
    return {
      passed: issues.length === 0,
      issues,
      affectedStops: staleData.rows.map(r => r.stop_id)
    };
  }
}

// User notification for degraded service
export class DegradedServiceNotifier {
  static notifyUser(degradation: ServiceDegradation): void {
    const message = this.buildUserMessage(degradation);
    
    // In-app notification
    notifications.show({
      title: 'Limited Data Available',
      message,
      type: 'warning',
      duration: 10000
    });
    
    // Email for critical degradations
    if (degradation.severity === 'critical') {
      emailService.send({
        to: user.email,
        subject: 'Service Degradation Notice',
        template: 'degradation_notice',
        data: degradation
      });
    }
  }
  
  private static buildUserMessage(degradation: ServiceDegradation): string {
    const messages = {
      missing_demographics: 'Population data is temporarily unavailable. Calculations are based on historical averages.',
      api_limit_reached: 'Real-time traffic data is limited. Showing cached information from ${degradation.cacheAge} ago.',
      calculation_timeout: 'Complex calculations are taking longer than usual. Results may be simplified.',
      partial_data: 'Some data sources are unavailable. Accuracy may be reduced to ${degradation.accuracy}%.'
    };
    
    return messages[degradation.type] || 'Some features are temporarily limited.';
  }
}
```

---

## PART 11: FINANCIAL MODEL INTEGRATION

### 11.1 Pricing Engine

```typescript
// /src/pricing/engine.ts

export class PricingEngine {
  private baseRates: PricingTiers = {
    standard: { cpm: 8.50, minSpend: 500 },
    premium: { cpm: 12.00, minSpend: 1000 },
    exclusive: { cpm: 18.00, minSpend: 2000 }
  };
  
  calculateCampaignPrice(
    campaign: CampaignRequest
  ): DetailedPricing {
    const stops = campaign.stops.map(stopId => 
      this.getStopWithMetrics(stopId)
    );
    
    // Base calculation
    const basePrice = stops.reduce((total, stop) => {
      const tier = this.determineTier(stop);
      const impressions = stop.monthlyImpressions;
      return total + (this.baseRates[tier].cpm * impressions / 1000);
    }, 0);
    
    // Apply discounts
    const discounts = this.calculateDiscounts(campaign, basePrice);
    
    // Apply surcharges
    const surcharges = this.calculateSurcharges(campaign);
    
    // Final price
    const finalPrice = basePrice - discounts.total + surcharges.total;
    
    return {
      basePrice,
      discounts,
      surcharges,
      finalPrice,
      breakdown: this.generateBreakdown(stops, campaign),
      terms: this.generateTerms(campaign)
    };
  }
  
  private calculateDiscounts(
    campaign: CampaignRequest,
    basePrice: number
  ): DiscountBreakdown {
    const discounts = {
      volume: 0,
      duration: 0,
      seasonal: 0,
      loyalty: 0
    };
    
    // Volume discount
    if (campaign.stops.length >= 100) {
      discounts.volume = basePrice * 0.20;
    } else if (campaign.stops.length >= 50) {
      discounts.volume = basePrice * 0.15;
    } else if (campaign.stops.length >= 25) {
      discounts.volume = basePrice * 0.10;
    } else if (campaign.stops.length >= 10) {
      discounts.volume = basePrice * 0.05;
    }
    
    // Duration discount
    if (campaign.durationMonths >= 12) {
      discounts.duration = basePrice * 0.15;
    } else if (campaign.durationMonths >= 6) {
      discounts.duration = basePrice * 0.10;
    } else if (campaign.durationMonths >= 3) {
      discounts.duration = basePrice * 0.05;
    }
    
    // Seasonal discount (low season)
    const month = new Date(campaign.startDate).getMonth();
    if ([0, 1, 11].includes(month)) { // Jan, Feb, Dec
      discounts.seasonal = basePrice * 0.10;
    }
    
    // Loyalty discount
    const customerHistory = this.getCustomerHistory(campaign.customerId);
    if (customerHistory.totalSpend > 50000) {
      discounts.loyalty = basePrice * 0.08;
    } else if (customerHistory.totalSpend > 20000) {
      discounts.loyalty = basePrice * 0.05;
    }
    
    return {
      ...discounts,
      total: Object.values(discounts).reduce((sum, d) => sum + d, 0)
    };
  }
  
  private calculateSurcharges(campaign: CampaignRequest): SurchargeBreakdown {
    const surcharges = {
      rushOrder: 0,
      exclusivity: 0,
      premiumSlots: 0,
      specialEvents: 0
    };
    
    // Rush order (less than 7 days notice)
    const daysNotice = differenceInDays(
      new Date(campaign.startDate),
      new Date()
    );
    if (daysNotice < 7) {
      surcharges.rushOrder = campaign.basePrice * 0.25;
    }
    
    // Exclusivity surcharge
    if (campaign.exclusive) {
      surcharges.exclusivity = campaign.basePrice * 0.30;
    }
    
    // Premium time slots
    if (campaign.timeSlots?.includes('peak')) {
      surcharges.premiumSlots = campaign.basePrice * 0.15;
    }
    
    // Special events
    const eventDays = this.getEventDays(
      campaign.startDate,
      campaign.endDate
    );
    if (eventDays > 0) {
      surcharges.specialEvents = (campaign.basePrice / 30) * eventDays * 0.5;
    }
    
    return {
      ...surcharges,
      total: Object.values(surcharges).reduce((sum, s) => sum + s, 0)
    };
  }
}

// Dynamic pricing based on demand
export class DynamicPricingEngine extends PricingEngine {
  async calculateDynamicPrice(
    stopId: string,
    date: Date
  ): Promise<DynamicPrice> {
    // Get historical booking data
    const historicalDemand = await this.getHistoricalDemand(stopId, date);
    
    // Get current availability
    const availability = await this.getAvailability(stopId, date);
    
    // Calculate demand multiplier
    const demandMultiplier = this.calculateDemandMultiplier(
      historicalDemand,
      availability
    );
    
    // Get base price
    const basePrice = await super.calculateStopPrice(stopId);
    
    // Apply dynamic adjustments
    const dynamicPrice = basePrice * demandMultiplier;
    
    return {
      basePrice,
      dynamicPrice,
      demandMultiplier,
      factors: {
        historicalDemand: historicalDemand.score,
        currentAvailability: availability.percentage,
        seasonality: this.getSeasonalityFactor(date),
        dayOfWeek: this.getDayOfWeekFactor(date)
      },
      validUntil: addHours(new Date(), 24)
    };
  }
}
```

### 11.2 Revenue Optimization

```typescript
// /src/revenue/optimization.ts

export class RevenueOptimizer {
  async optimizePricingStrategy(
    inventory: StopInventory[],
    historicalData: BookingHistory
  ): Promise<OptimizationResult> {
    // Segment stops by performance
    const segments = this.segmentStops(inventory, historicalData);
    
    // Optimize pricing for each segment
    const optimizedPricing = new Map<string, PricingStrategy>();
    
    for (const [segment, stops] of segments) {
      const strategy = await this.optimizeSegment(segment, stops, historicalData);
      optimizedPricing.set(segment, strategy);
    }
    
    // Calculate revenue impact
    const projectedRevenue = this.projectRevenue(optimizedPricing, inventory);
    const currentRevenue = this.calculateCurrentRevenue(inventory);
    
    return {
      strategies: optimizedPricing,
      projectedRevenue,
      revenueIncrease: (projectedRevenue - currentRevenue) / currentRevenue,
      recommendations: this.generateRecommendations(segments, optimizedPricing)
    };
  }
  
  private segmentStops(
    inventory: StopInventory[],
    history: BookingHistory
  ): Map<string, StopInventory[]> {
    const segments = new Map<string, StopInventory[]>();
    
    inventory.forEach(stop => {
      const performance = this.calculatePerformance(stop, history);
      let segment: string;
      
      if (performance.bookingRate > 0.8 && performance.avgCPM > 15) {
        segment = 'premium_high_demand';
      } else if (performance.bookingRate > 0.6) {
        segment = 'standard_good_performance';
      } else if (performance.bookingRate > 0.3) {
        segment = 'value_moderate_demand';
      } else {
        segment = 'discount_low_demand';
      }
      
      if (!segments.has(segment)) {
        segments.set(segment, []);
      }
      segments.get(segment)!.push(stop);
    });
    
    return segments;
  }
  
  private async optimizeSegment(
    segment: string,
    stops: StopInventory[],
    history: BookingHistory
  ): Promise<PricingStrategy> {
    // Use price elasticity analysis
    const elasticity = await this.calculatePriceElasticity(stops, history);
    
    // Optimization strategies by segment
    const strategies = {
      premium_high_demand: {
        action: 'increase_price',
        adjustment: 1.15,
        rationale: 'High demand allows premium pricing'
      },
      standard_good_performance: {
        action: 'maintain_with_seasonal_adjustment',
        adjustment: 1.0,
        rationale: 'Stable performance, optimize seasonally'
      },
      value_moderate_demand: {
        action: 'volume_discounts',
        adjustment: 0.9,
        rationale: 'Encourage bulk bookings'
      },
      discount_low_demand: {
        action: 'aggressive_pricing',
        adjustment: 0.7,
        rationale: 'Increase utilization through lower prices'
      }
    };
    
    const baseStrategy = strategies[segment];
    
    // Adjust based on elasticity
    const finalAdjustment = this.adjustForElasticity(
      baseStrategy.adjustment,
      elasticity
    );
    
    return {
      segment,
      baseAdjustment: baseStrategy.adjustment,
      finalAdjustment,
      expectedImpact: this.calculateExpectedImpact(finalAdjustment, elasticity),
      implementation: this.generateImplementationPlan(segment, finalAdjustment)
    };
  }
}
```

---

## PART 12: DEVELOPMENT WORKFLOW & QUICK START

### 12.1 Complete Development Workflow

```bash
#!/bin/bash
# /scripts/dev-setup.sh

echo "Setting up Outdoor Media Platform development environment..."

# 1. Check prerequisites
command -v node >/dev/null 2>&1 || { echo "Node.js required but not installed. Aborting." >&2; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Docker required but not installed. Aborting." >&2; exit 1; }

# 2. Clone repository
git clone https://github.com/your-org/outdoor-media-platform.git
cd outdoor-media-platform

# 3. Install dependencies
npm install

# 4. Setup environment
cp .env.example .env
echo "Please edit .env file with your API keys and database credentials"

# 5. Start local services
docker-compose up -d postgres redis

# 6. Initialize database
npm run db:create
npm run db:migrate
npm run db:seed

# 7. Run initial audit
npm run audit:system

# 8. Start development server
npm run dev

echo "Setup complete! Visit http://localhost:3000"
```

### 12.2 Windsurf-Specific Configuration

```json
// /.windsurf/project.json
{
  "name": "outdoor-media-platform",
  "version": "1.0.0",
  "workspace": {
    "folders": [
      {
        "path": ".",
        "name": "root"
      }
    ]
  },
  "tasks": {
    "dev": {
      "command": "npm run dev",
      "problemMatcher": "$tsc-watch"
    },
    "test": {
      "command": "npm test",
      "group": "test"
    },
    "build": {
      "command": "npm run build",
      "group": "build"
    }
  },
  "launch": {
    "version": "0.2.0",
    "configurations": [
      {
        "name": "Debug Server",
        "type": "node",
        "request": "launch",
        "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/nodemon",
        "program": "${workspaceFolder}/src/index.ts",
        "restart": true,
        "console": "integratedTerminal",
        "internalConsoleOptions": "neverOpen"
      }
    ]
  },
  "extensions": {
    "recommendations": [
      "dbaeumer.vscode-eslint",
      "esbenp.prettier-vscode",
      "prisma.prisma",
      "ms-vscode.vscode-typescript-next"
    ]
  }
}
```

### 12.3 Development Checklist

```markdown
## Daily Development Workflow

### Morning Startup
- [ ] Pull latest changes: `git pull origin main`
- [ ] Check CI status on GitHub
- [ ] Run database migrations: `npm run db:migrate`
- [ ] Start services: `npm run dev:services`
- [ ] Run health check: `npm run health-check`

### Before Each Feature
- [ ] Create feature branch: `git checkout -b feature/[name]`
- [ ] Update dependencies: `npm install`
- [ ] Run existing tests: `npm test`
- [ ] Document in `/docs/features/[name].md`

### During Development
- [ ] Write tests first (TDD)
- [ ] Follow existing code patterns
- [ ] Update TypeScript types
- [ ] Add necessary indexes
- [ ] Consider caching needs

### Before Commit
- [ ] Run linter: `npm run lint`
- [ ] Run tests: `npm test`
- [ ] Check coverage: `npm run test:coverage`
- [ ] Update documentation
- [ ] Review performance impact

### Pull Request Checklist
- [ ] All tests passing
- [ ] Coverage maintained/improved
- [ ] Documentation updated
- [ ] No console.logs
- [ ] Migrations included if needed
- [ ] API versioning considered
- [ ] Security implications reviewed
- [ ] Performance benchmarked
```

---

## APPENDICES

### Appendix A: Calculation Constants Reference

```typescript
// Quick reference for all calculation constants
const CONSTANTS_REFERENCE = {
  // Pedestrian Flow
  BUS_PASSENGER_MULTIPLIER: 2.3,
  TRANSPORT_HUB_MULTIPLIER: 2.5,
  POPULATION_WALK_FACTOR: 0.15,
  COMMERCIAL_ATTRACTION: 5000,
  TOURISM_PEAK_SEASON: 1.5,
  
  // CPM Rates (EUR)
  BASE_CPM: 8.50,
  PREMIUM_CPM: 12.00,
  EXCLUSIVE_CPM: 18.00,
  
  // Time Windows
  IMPRESSION_DURATION: 5, // seconds
  CACHE_TTL: 1800, // 30 minutes
  DATA_FRESHNESS: 30, // days
  
  // Thresholds
  HIGH_TRAFFIC: 5000,
  MEDIUM_TRAFFIC: 2000,
  CONFIDENCE_MIN: 0.70,
  HUB_MIN_ROUTES: 8
};
```

### Appendix B: API Endpoints Summary

```typescript
// API Routes Overview
const API_ROUTES = {
  // Public endpoints
  'GET /api/stops': 'List all bus stops',
  'GET /api/stops/:id': 'Get stop details',
  'GET /api/stops/:id/metrics': 'Get stop metrics (limited)',
  
  // Authenticated endpoints
  'POST /api/calculations/pedestrian-flow': 'Calculate pedestrian flow',
  'POST /api/calculations/cpm': 'Calculate CPM rates',
  'POST /api/campaigns/quote': 'Get campaign quote',
  
  // Admin endpoints
  'POST /api/data/import': 'Import data from sources',
  'POST /api/maintenance/refresh-metrics': 'Refresh all metrics',
  'GET /api/system/health': 'System health check'
};
```

### Appendix C: Troubleshooting Guide

```markdown
## Common Issues and Solutions

### Database Connection Failed
```bash
# Check Postgres is running
docker ps | grep postgres

# Check connection string
echo $DATABASE_URL

# Test connection
npm run db:ping
```

### Calculations Returning Zero
1. Check data freshness: `SELECT MAX(updated_at) FROM demographics`
2. Verify passenger data: `SELECT COUNT(*) FROM bus_passengers WHERE month > NOW() - INTERVAL '3 months'`
3. Run sanity checks: `npm run calculations:validate`

### API Rate Limits Hit
1. Check current usage: `npm run api:usage`
2. Enable caching: Set `ENABLE_CACHE=true` in .env
3. Implement request queuing: `npm run queue:start`

### Performance Issues
1. Run performance profiler: `npm run profile`
2. Check slow queries: `npm run db:explain`
3. Review indexes: `npm run db:analyze-indexes`
```

---

## Document Control

**Version**: 2.0 (Complete Edition)  
**Last Updated**: November 2024  
**Total Sections**: 12  
**Status**: READY FOR IMPLEMENTATION  

This document now includes all previously identified gaps:
- ✅ Configuration constants and formulas
- ✅ Complete ETL pipeline architecture
- ✅ Detailed API integration specifications
- ✅ Full database schema with optimization
- ✅ Comprehensive testing infrastructure
- ✅ Deployment and CI/CD strategy
- ✅ Security architecture
- ✅ Performance optimization strategy
- ✅ Error handling and recovery procedures
- ✅ Financial model integration

---

*This is a living document. Update regularly as the platform evolves.*