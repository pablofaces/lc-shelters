// OpenStreetMap Types
export interface OSMElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  tags?: Record<string, string>
  nodes?: number[]
  members?: Array<{ type: string; ref: number; role: string }>
}

export interface OSMResponse {
  version: number
  generator: string
  elements: OSMElement[]
}

// POI Categories
export interface POICounts {
  hotels: number
  restaurants: number
  cafes: number
  retail: number
  banks: number
  schools: number
  healthcare: number
  entertainment: number
  offices: number
  parking: number
  transit: number
  [key: string]: number
}

// Road Infrastructure
export interface RoadData {
  roadName: string | null
  roadType: string | null
  speedLimit: number | null
  lanes: number | null
  hasSidewalk: boolean
  hasLighting: boolean
  hasCycleLane: boolean
  surfaceType: string | null
  nearestIntersectionDistance: number | null
}

// Parsed OSM Data
export interface ParsedOSMData {
  poiCounts: {
    radius50m: POICounts
    radius100m: POICounts
    radius250m: POICounts
    radius500m: POICounts
  }
  roadData: RoadData
  buildings: {
    total: number
    residential: number
    commercial: number
    industrial: number
  }
  amenities: {
    total: number
    byType: Record<string, number>
  }
  naturalFeatures: {
    distanceToCoast: number | null
    distanceToWater: number | null
    parks: number
    beaches: number
  }
  completenessScore: number
}

// Intelligence Scores
export interface IntelligenceScores {
  walkabilityScore: number
  commercialIntensity: number
  tourismScore: number
  visibilityScore: number
  transitConnectivity: number
}

// Classification
export interface Classification {
  zoneType: 'residential' | 'commercial' | 'business' | 'tourist' | 'entertainment' | 'mixed' | 'industrial'
  zoneSubtype: string
  catchmentArea: string
  planningZone: string | null
}

// Audience
export interface AudienceProfile {
  primary: string
  primaryConfidence: number
  secondary: string | null
  secondaryConfidence: number | null
  tertiary: string | null
  tertiaryConfidence: number | null
}

// Demographics
export interface Demographics {
  ageRange: string
  incomeLevel: 'low' | 'medium' | 'high' | 'mixed'
  languages: Array<{ code: string; confidence: number }>
}

// Temporal Patterns
export interface TemporalPatterns {
  seasonalVariance: {
    spring: number
    summer: number
    autumn: number
    winter: number
  }
  timeOfDayModifiers: {
    morning: number
    midday: number
    afternoon: number
    evening: number
    night: number
  }
  peakHours: number[]
  peakDays: string[]
}

// Engagement Metrics
export interface EngagementMetrics {
  dailyImpressionsEstimate: number
  dwellTimeSeconds: number
  engagementPotential: 'high' | 'medium' | 'low'
}

// Pricing
export interface PricingData {
  baseRateMultiplier: number
  suggestedCpm: number
  premiumTier: 1 | 2 | 3 | 4 | 5
}

// Complete Location Intelligence
export interface LocationIntelligence {
  scores: IntelligenceScores
  classification: Classification
  audience: AudienceProfile
  demographics: Demographics
  temporal: TemporalPatterns
  engagement: EngagementMetrics
  pricing: PricingData
  targetingTags: string[]
  campaignCategories: string[]
  brandAffinities: string[]
}

// Enrichment Request
export interface EnrichmentRequest {
  siteId: string
  latitude: number
  longitude: number
  radii?: number[]
  forceRefresh?: boolean
}

// Enrichment Result
export interface EnrichmentResult {
  siteId: string
  parsedData: ParsedOSMData
  intelligence: LocationIntelligence
  rawOSMResponse: OSMResponse
  metadata: {
    queryTimestamp: string
    processingTimeMs: number
    elementsProcessed: number
    completenessScore: number
  }
}

// Cache Entry
export interface CacheEntry {
  siteId: string
  data: EnrichmentResult
  cachedAt: string
  expiresAt: string
}
