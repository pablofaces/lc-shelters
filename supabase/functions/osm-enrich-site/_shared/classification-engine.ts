import type { ParsedOSMData, IntelligenceScores, Classification, AudienceProfile, Demographics, TemporalPatterns, EngagementMetrics, PricingData, LocationIntelligence } from './types.ts'

/**
 * Classification Engine
 * Determines zone types, audience profiles, demographics, and other classifications
 */

export class ClassificationEngine {
  /**
   * Generate complete location intelligence classification
   */
  static classifyLocation(parsedData: ParsedOSMData, scores: IntelligenceScores): LocationIntelligence {
    const classification = this.determineClassification(parsedData, scores)
    const audience = this.determineAudience(parsedData, scores, classification)
    const demographics = this.determineDemographics(parsedData, scores, classification)
    const temporal = this.determineTemporalPatterns(parsedData, scores, classification)
    const engagement = this.calculateEngagement(parsedData, scores, classification)
    const pricing = this.calculatePricing(scores, classification, temporal)

    return {
      scores,
      classification,
      audience,
      demographics,
      temporal,
      engagement,
      pricing,
      targetingTags: this.generateTargetingTags(parsedData, scores, classification),
      campaignCategories: this.generateCampaignCategories(parsedData, scores, classification),
      brandAffinities: this.generateBrandAffinities(parsedData, scores, classification),
    }
  }

  /**
   * Determine zone classification
   */
  private static determineClassification(data: ParsedOSMData, scores: IntelligenceScores): Classification {
    const { commercialIntensity, tourismScore } = scores
    const poiCounts = data.poiCounts.radius250m

    let zoneType: Classification['zoneType'] = 'residential'
    let zoneSubtype = 'suburban_residential'
    let catchmentArea = 'medium_density'

    // Determine zone type
    if (tourismScore > 70) {
      zoneType = 'tourist'
      zoneSubtype = data.naturalFeatures.distanceToCoast && data.naturalFeatures.distanceToCoast < 2000
        ? 'coastal_tourism'
        : 'urban_tourism'
      catchmentArea = 'high_density_tourist'
    } else if (commercialIntensity > 70) {
      zoneType = 'commercial'
      zoneSubtype = 'business_district'
      catchmentArea = 'high_density_commercial'
    } else if (commercialIntensity > 40) {
      zoneType = 'business'
      zoneSubtype = 'mixed_business'
      catchmentArea = 'medium_density_mixed'
    } else if (poiCounts.entertainment > 2 || poiCounts.hotels > 1) {
      zoneType = 'entertainment'
      zoneSubtype = 'leisure_district'
      catchmentArea = 'high_density_entertainment'
    } else if (data.buildings.industrial > data.buildings.residential) {
      zoneType = 'industrial'
      zoneSubtype = 'industrial_park'
      catchmentArea = 'industrial'
    }

    // Adjust for density
    const totalPOIs = Object.values(poiCounts).reduce((sum, count) => sum + count, 0)
    const totalBuildings = data.buildings.total

    if (totalPOIs > 20 || totalBuildings > 30) {
      catchmentArea = catchmentArea.replace('medium', 'high')
    } else if (totalPOIs < 5 && totalBuildings < 10) {
      catchmentArea = catchmentArea.replace('medium', 'low')
    }

    return {
      zoneType,
      zoneSubtype,
      catchmentArea,
      planningZone: null, // Would need Malta planning authority data
    }
  }

  /**
   * Determine audience profile
   */
  private static determineAudience(data: ParsedOSMData, scores: IntelligenceScores, classification: Classification): AudienceProfile {
    const { tourismScore, commercialIntensity, walkabilityScore } = scores
    const poiCounts = data.poiCounts.radius250m

    let primary = 'local'
    let primaryConfidence = 0.7
    let secondary: string | null = null
    let secondaryConfidence: number | null = null

    // Determine primary audience
    if (tourismScore > 70) {
      primary = 'tourist'
      primaryConfidence = 0.85
      secondary = 'local'
      secondaryConfidence = 0.6
    } else if (commercialIntensity > 70) {
      primary = 'commuter'
      primaryConfidence = 0.8
      secondary = walkabilityScore > 60 ? 'student' : 'local'
      secondaryConfidence = 0.5
    } else if (poiCounts.schools > 1 || poiCounts.healthcare > 1) {
      primary = 'local'
      primaryConfidence = 0.75
      secondary = 'student'
      secondaryConfidence = 0.4
    } else if (classification.zoneType === 'entertainment') {
      primary = 'local'
      primaryConfidence = 0.7
      secondary = 'student'
      secondaryConfidence = 0.6
    }

    return {
      primary,
      primaryConfidence,
      secondary,
      secondaryConfidence,
      tertiary: null,
      tertiaryConfidence: null,
    }
  }

  /**
   * Determine demographics
   */
  private static determineDemographics(data: ParsedOSMData, scores: IntelligenceScores, classification: Classification): Demographics {
    const { tourismScore, commercialIntensity } = scores
    const poiCounts = data.poiCounts.radius250m

    let ageRange = 'mixed'
    let incomeLevel: Demographics['incomeLevel'] = 'mixed'
    let languages = [{ code: 'en', confidence: 0.9 }]

    // Age range determination
    if (poiCounts.schools > 2 || poiCounts.healthcare > 2) {
      ageRange = '25-45'
    } else if (tourismScore > 60) {
      ageRange = '25-65'
    } else if (commercialIntensity > 60) {
      ageRange = '25-45'
    } else {
      ageRange = '45-65'
    }

    // Income level
    if (classification.zoneType === 'tourist' || tourismScore > 70) {
      incomeLevel = 'high'
    } else if (commercialIntensity > 60) {
      incomeLevel = 'medium'
    } else {
      incomeLevel = 'medium'
    }

    // Languages (Maltese context)
    if (classification.zoneType === 'tourist') {
      languages = [
        { code: 'en', confidence: 0.95 },
        { code: 'it', confidence: 0.7 },
        { code: 'de', confidence: 0.6 },
        { code: 'mt', confidence: 0.3 },
      ]
    } else {
      languages = [
        { code: 'en', confidence: 0.8 },
        { code: 'mt', confidence: 0.9 },
        { code: 'it', confidence: 0.4 },
      ]
    }

    return {
      ageRange,
      incomeLevel,
      languages,
    }
  }

  /**
   * Determine temporal patterns
   */
  private static determineTemporalPatterns(data: ParsedOSMData, scores: IntelligenceScores, classification: Classification): TemporalPatterns {
    const { tourismScore, commercialIntensity } = scores
    const poiCounts = data.poiCounts.radius250m

    // Seasonal variance
    let seasonalVariance: TemporalPatterns['seasonalVariance']

    if (tourismScore > 70) {
      // Tourist areas peak in summer
      seasonalVariance = {
        spring: 0.9,
        summer: 1.5,
        autumn: 1.1,
        winter: 0.7,
      }
    } else if (poiCounts.entertainment > 1) {
      // Entertainment areas peak in summer
      seasonalVariance = {
        spring: 0.9,
        summer: 1.4,
        autumn: 1.0,
        winter: 0.8,
      }
    } else {
      // Standard areas with winter dip
      seasonalVariance = {
        spring: 0.95,
        summer: 1.1,
        autumn: 0.9,
        winter: 0.8,
      }
    }

    // Time of day modifiers
    let timeOfDayModifiers: TemporalPatterns['timeOfDayModifiers']

    if (classification.zoneType === 'commercial' || classification.zoneType === 'business') {
      // Business areas peak during work hours
      timeOfDayModifiers = {
        morning: 1.2,
        midday: 1.0,
        afternoon: 1.3,
        evening: 0.8,
        night: 0.4,
      }
    } else if (classification.zoneType === 'entertainment') {
      // Entertainment peaks in evening
      timeOfDayModifiers = {
        morning: 0.5,
        midday: 0.7,
        afternoon: 0.9,
        evening: 1.5,
        night: 1.8,
      }
    } else if (classification.zoneType === 'tourist') {
      // Tourist areas more consistent but peak midday
      timeOfDayModifiers = {
        morning: 0.9,
        midday: 1.3,
        afternoon: 1.2,
        evening: 1.1,
        night: 0.8,
      }
    } else {
      // Residential areas peak midday and evening
      timeOfDayModifiers = {
        morning: 0.8,
        midday: 1.1,
        afternoon: 0.9,
        evening: 1.2,
        night: 0.6,
      }
    }

    // Peak hours and days
    const peakHours = this.determinePeakHours(classification)
    const peakDays = this.determinePeakDays(classification, poiCounts)

    return {
      seasonalVariance,
      timeOfDayModifiers,
      peakHours,
      peakDays,
    }
  }

  /**
   * Calculate engagement metrics
   */
  private static calculateEngagement(data: ParsedOSMData, scores: IntelligenceScores, classification: Classification): EngagementMetrics {
    const { visibilityScore, walkabilityScore } = scores
    const poiCounts = data.poiCounts.radius250m

    // Daily impressions estimate
    const roadTraffic = visibilityScore * 10 // Base traffic from visibility
    const pedestrianTraffic = walkabilityScore * 5 // Pedestrian activity
    const poiTraffic = Object.values(poiCounts).reduce((sum, count) => sum + count, 0) * 20 // POI visits

    const dailyImpressionsEstimate = Math.round(roadTraffic + pedestrianTraffic + poiTraffic)

    // Dwell time estimate
    let dwellTimeSeconds = 30 // Base

    if (classification.zoneType === 'entertainment') {
      dwellTimeSeconds = 120
    } else if (classification.zoneType === 'commercial') {
      dwellTimeSeconds = 45
    } else if (classification.zoneType === 'tourist') {
      dwellTimeSeconds = 90
    }

    // Engagement potential
    let engagementPotential: EngagementMetrics['engagementPotential'] = 'medium'

    if (scores.walkabilityScore > 70 && scores.commercialIntensity > 60) {
      engagementPotential = 'high'
    } else if (scores.walkabilityScore < 40 && scores.commercialIntensity < 30) {
      engagementPotential = 'low'
    }

    return {
      dailyImpressionsEstimate,
      dwellTimeSeconds,
      engagementPotential,
    }
  }

  /**
   * Calculate pricing data
   */
  private static calculatePricing(scores: IntelligenceScores, classification: Classification, temporal: TemporalPatterns): PricingData {
    const { visibilityScore, commercialIntensity, tourismScore } = scores

    // Base rate multiplier (1.0 = baseline)
    let baseRateMultiplier = 1.0

    if (classification.zoneType === 'tourist') {
      baseRateMultiplier = 1.4
    } else if (classification.zoneType === 'commercial') {
      baseRateMultiplier = 1.3
    } else if (classification.zoneType === 'entertainment') {
      baseRateMultiplier = 1.25
    }

    // Adjust for seasonal variance
    const avgSeasonalVariance = Object.values(temporal.seasonalVariance).reduce((sum, val) => sum + val, 0) / 4
    baseRateMultiplier *= avgSeasonalVariance

    // Suggested CPM (cost per thousand impressions)
    const baseCpm = 8
    const scoreMultiplier = (visibilityScore + commercialIntensity + tourismScore) / 300
    const suggestedCpm = Math.round((baseCpm * baseRateMultiplier * (1 + scoreMultiplier)) * 100) / 100

    // Premium tier
    const avgScore = (visibilityScore + commercialIntensity + tourismScore) / 3
    const premiumTier = Math.min(5, Math.max(1, Math.ceil(avgScore / 20)))

    return {
      baseRateMultiplier: Math.round(baseRateMultiplier * 100) / 100,
      suggestedCpm,
      premiumTier,
    }
  }

  /**
   * Generate targeting tags
   */
  private static generateTargetingTags(data: ParsedOSMData, scores: IntelligenceScores, classification: Classification): string[] {
    const tags = new Set<string>()

    // Zone-based tags
    tags.add(classification.zoneType)
    tags.add(classification.zoneSubtype)
    tags.add(classification.catchmentArea)

    // Score-based tags
    if (scores.walkabilityScore > 60) tags.add('walkable')
    if (scores.commercialIntensity > 50) tags.add('commercial')
    if (scores.tourismScore > 50) tags.add('tourism')
    if (scores.visibilityScore > 70) tags.add('high_visibility')

    // POI-based tags
    const poiCounts = data.poiCounts.radius250m
    if (poiCounts.retail > 2) tags.add('retail')
    if (poiCounts.restaurants > 1) tags.add('dining')
    if (poiCounts.hotels > 0) tags.add('hospitality')
    if (poiCounts.entertainment > 1) tags.add('entertainment')
    if (poiCounts.banks > 1) tags.add('business')
    if (poiCounts.schools > 1) tags.add('education')

    // Infrastructure tags
    if (data.roadData.hasSidewalk) tags.add('pedestrian_friendly')
    if (data.roadData.hasLighting) tags.add('well_lit')
    if (data.naturalFeatures.distanceToCoast && data.naturalFeatures.distanceToCoast < 1000) {
      tags.add('coastal')
    }

    return Array.from(tags)
  }

  /**
   * Generate campaign categories
   */
  private static generateCampaignCategories(data: ParsedOSMData, scores: IntelligenceScores, classification: Classification): string[] {
    const categories = new Set<string>()

    // Primary categories
    if (classification.zoneType === 'tourist') {
      categories.add('hotels')
      categories.add('restaurants')
      categories.add('entertainment')
      categories.add('services')
    } else if (classification.zoneType === 'commercial') {
      categories.add('retail')
      categories.add('restaurants')
      categories.add('services')
      categories.add('business')
    } else if (classification.zoneType === 'entertainment') {
      categories.add('restaurants')
      categories.add('entertainment')
      categories.add('services')
    } else {
      categories.add('local_business')
      categories.add('services')
    }

    return Array.from(categories)
  }

  /**
   * Generate brand affinities
   */
  private static generateBrandAffinities(data: ParsedOSMData, scores: IntelligenceScores, classification: Classification): string[] {
    const affinities = new Set<string>()

    if (classification.zoneType === 'tourist') {
      affinities.add('luxury_brands')
      affinities.add('hospitality')
      affinities.add('premium_services')
    } else if (classification.zoneType === 'commercial') {
      affinities.add('business_services')
      affinities.add('professional_services')
      affinities.add('retail_brands')
    } else if (scores.tourismScore > 60) {
      affinities.add('premium_brands')
      affinities.add('hospitality')
    } else {
      affinities.add('local_brands')
      affinities.add('community_services')
    }

    return Array.from(affinities)
  }

  /**
   * Determine peak hours
   */
  private static determinePeakHours(classification: Classification): number[] {
    if (classification.zoneType === 'commercial' || classification.zoneType === 'business') {
      return [8, 9, 12, 13, 17, 18] // Work hours
    } else if (classification.zoneType === 'entertainment') {
      return [19, 20, 21, 22, 23] // Evening hours
    } else if (classification.zoneType === 'tourist') {
      return [10, 11, 12, 13, 14, 19, 20] // Day and evening
    } else {
      return [12, 13, 18, 19] // Lunch and dinner
    }
  }

  /**
   * Determine peak days
   */
  private static determinePeakDays(classification: Classification, poiCounts: any): string[] {
    if (classification.zoneType === 'entertainment') {
      return ['friday', 'saturday']
    } else if (classification.zoneType === 'tourist') {
      return ['saturday', 'sunday']
    } else if (classification.zoneType === 'commercial') {
      return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
    } else {
      return ['saturday', 'sunday']
    }
  }
}
