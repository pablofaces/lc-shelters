import type { ParsedOSMData, IntelligenceScores } from './types.ts'

/**
 * Intelligence Scoring Engine
 * Calculates various location intelligence scores based on OSM data
 */

export class ScoringEngine {
  /**
   * Calculate all intelligence scores for a location
   */
  static calculateScores(parsedData: ParsedOSMData): IntelligenceScores {
    return {
      walkabilityScore: this.calculateWalkabilityScore(parsedData),
      commercialIntensity: this.calculateCommercialIntensity(parsedData),
      tourismScore: this.calculateTourismScore(parsedData),
      visibilityScore: this.calculateVisibilityScore(parsedData),
      transitConnectivity: this.calculateTransitConnectivity(parsedData),
    }
  }

  /**
   * Walkability Score (0-100)
   * Based on sidewalks, crossings, POI density, and pedestrian-friendly roads
   */
  private static calculateWalkabilityScore(data: ParsedOSMData): number {
    let score = 0

    // Sidewalk availability (40 points)
    if (data.roadData.hasSidewalk) {
      score += 40
    }

    // Lighting (20 points)
    if (data.roadData.hasLighting) {
      score += 20
    }

    // Road type friendliness (30 points)
    const roadType = data.roadData.roadType
    if (roadType === 'residential' || roadType === 'living_street') {
      score += 25
    } else if (roadType === 'secondary' || roadType === 'tertiary') {
      score += 20
    } else if (roadType === 'primary') {
      score += 10
    }

    // POI density (10 points)
    const poiDensity = data.poiCounts.radius250m
    const totalPOIs = Object.values(poiDensity).reduce((sum, count) => sum + count, 0)
    score += Math.min(10, totalPOIs * 0.5)

    return Math.min(100, Math.round(score))
  }

  /**
   * Commercial Intensity Score (0-100)
   * Based on retail, restaurants, offices, and business density
   */
  private static calculateCommercialIntensity(data: ParsedOSMData): number {
    let score = 0

    const poiCounts = data.poiCounts.radius250m

    // Retail and commercial (50 points)
    score += Math.min(50, poiCounts.retail * 5)

    // Restaurants and cafes (25 points)
    score += Math.min(25, (poiCounts.restaurants + poiCounts.cafes) * 3)

    // Offices and banks (15 points)
    score += Math.min(15, (poiCounts.offices + poiCounts.banks) * 4)

    // Commercial buildings (10 points)
    score += Math.min(10, data.buildings.commercial * 2)

    return Math.min(100, Math.round(score))
  }

  /**
   * Tourism Score (0-100)
   * Based on hotels, attractions, entertainment venues, and coastal proximity
   */
  private static calculateTourismScore(data: ParsedOSMData): number {
    let score = 0

    const poiCounts = data.poiCounts.radius500m // Use larger radius for tourism

    // Hotels and accommodation (40 points)
    score += Math.min(40, poiCounts.hotels * 8)

    // Entertainment and leisure (30 points)
    score += Math.min(30, poiCounts.entertainment * 5)

    // Restaurants and cafes (15 points)
    score += Math.min(15, (poiCounts.restaurants + poiCounts.cafes) * 2)

    // Coastal proximity bonus (15 points)
    if (data.naturalFeatures.distanceToCoast !== null) {
      if (data.naturalFeatures.distanceToCoast < 1000) {
        score += 15
      } else if (data.naturalFeatures.distanceToCoast < 2000) {
        score += 10
      } else if (data.naturalFeatures.distanceToCoast < 5000) {
        score += 5
      }
    }

    // Beaches and coastal features bonus
    if (data.naturalFeatures.beaches > 0) {
      score += 5
    }

    return Math.min(100, Math.round(score))
  }

  /**
   * Visibility Score (0-100)
   * Based on road class, intersection proximity, and traffic flow
   */
  private static calculateVisibilityScore(data: ParsedOSMData): number {
    let score = 0

    const roadType = data.roadData.roadType

    // Road class (60 points)
    switch (roadType) {
      case 'primary':
        score += 60
        break
      case 'secondary':
        score += 50
        break
      case 'tertiary':
        score += 40
        break
      case 'residential':
        score += 20
        break
      case 'living_street':
        score += 15
        break
      default:
        score += 10
    }

    // Speed limit factor (20 points)
    const speedLimit = data.roadData.speedLimit
    if (speedLimit) {
      if (speedLimit > 60) {
        score += 20
      } else if (speedLimit > 40) {
        score += 15
      } else if (speedLimit > 30) {
        score += 10
      } else {
        score += 5
      }
    }

    // Intersection proximity (20 points)
    const intersectionDist = data.roadData.nearestIntersectionDistance
    if (intersectionDist !== null) {
      if (intersectionDist < 50) {
        score += 20
      } else if (intersectionDist < 100) {
        score += 15
      } else if (intersectionDist < 200) {
        score += 10
      } else {
        score += 5
      }
    }

    return Math.min(100, Math.round(score))
  }

  /**
   * Transit Connectivity Score (0-100)
   * Based on public transport access and nearby transit points
   */
  private static calculateTransitConnectivity(data: ParsedOSMData): number {
    let score = 50 // Base connectivity score

    const poiCounts = data.poiCounts.radius250m

    // Public transport points (40 points bonus)
    score += Math.min(40, poiCounts.transit * 10)

    // Parking availability (10 points bonus)
    score += Math.min(10, poiCounts.parking * 2)

    // Road type connectivity factor
    const roadType = data.roadData.roadType
    if (roadType === 'primary' || roadType === 'secondary') {
      score += 10
    }

    return Math.min(100, Math.round(score))
  }
}
