/**
 * OSM Classification System
 * 
 * Classifies locations based on OSM enrichment data:
 * - Zone Type (Urban, Suburban, Commercial, etc.)
 * - Audience Profile (Commuters, Tourists, Residents, etc.)
 * - Premium Tier (1-10)
 * - Targeting Tags
 */

import { OSMEnrichmentData } from '../../domain/entities/osm-enrichment';
import { LocationScores } from './scoring-engine';

export type ZoneType = 
  | 'urban_core'
  | 'commercial_district'
  | 'tourist_zone'
  | 'residential_area'
  | 'transit_hub'
  | 'suburban'
  | 'coastal'
  | 'mixed_use';

export type AudienceProfile = 
  | 'commuters'
  | 'tourists'
  | 'residents'
  | 'shoppers'
  | 'business_professionals'
  | 'students'
  | 'mixed';

export interface LocationClassification {
  zone_type: ZoneType;
  audience_profile: AudienceProfile;
  premium_tier: number; // 1-10 (10 = highest value)
  targeting_tags: string[];
  confidence: number; // 0-1
}

/**
 * OSM Classification Engine
 */
export class OSMClassificationEngine {
  /**
   * Classify a location based on enrichment data and scores
   */
  classify(
    enrichmentData: OSMEnrichmentData,
    scores: LocationScores
  ): LocationClassification {
    const zoneType = this.classifyZoneType(enrichmentData, scores);
    const audienceProfile = this.classifyAudienceProfile(enrichmentData, scores);
    const premiumTier = this.calculatePremiumTier(scores, zoneType);
    const targetingTags = this.generateTargetingTags(enrichmentData, scores, zoneType, audienceProfile);
    const confidence = this.calculateConfidence(enrichmentData);

    return {
      zone_type: zoneType,
      audience_profile: audienceProfile,
      premium_tier: premiumTier,
      targeting_tags: targetingTags,
      confidence
    };
  }

  /**
   * Classify zone type based on POI composition and scores
   */
  private classifyZoneType(
    data: OSMEnrichmentData,
    scores: LocationScores
  ): ZoneType {
    const poi500m = data.poi_counts_500m as Record<string, number>;

    // Count POIs by category
    const commercialPOIs = this.countCommercialPOIs(poi500m);
    const touristPOIs = this.countTouristPOIs(poi500m);
    const residentialPOIs = this.countResidentialPOIs(poi500m);
    const transitPOIs = this.countTransitPOIs(poi500m);

    // Check if coastal
    if (data.distance_to_coast && data.distance_to_coast < 500) {
      if (touristPOIs > 5) {
        return 'coastal';
      }
    }

    // Transit hub detection
    if (transitPOIs > 8 || scores.transit_connectivity > 80) {
      return 'transit_hub';
    }

    // Tourist zone detection
    if (touristPOIs > 5 || scores.tourism > 70) {
      return 'tourist_zone';
    }

    // Commercial district detection
    if (commercialPOIs > 15 || scores.commercial_intensity > 75) {
      return 'commercial_district';
    }

    // Urban core detection (high density, mixed use)
    const totalPOIs = Object.values(poi500m).reduce((sum: number, count) => sum + (count as number), 0);
    if (totalPOIs > 50 && scores.walkability > 70) {
      return 'urban_core';
    }

    // Residential area detection
    if (residentialPOIs > 10 && commercialPOIs < 10) {
      return 'residential_area';
    }

    // Suburban detection (lower density)
    if (totalPOIs < 20) {
      return 'suburban';
    }

    // Default to mixed use
    return 'mixed_use';
  }

  /**
   * Classify primary audience profile
   */
  private classifyAudienceProfile(
    data: OSMEnrichmentData,
    scores: LocationScores
  ): AudienceProfile {
    const poi500m = data.poi_counts_500m as Record<string, number>;

    // Count audience indicators
    const touristIndicators = this.countTouristPOIs(poi500m);
    const commuterIndicators = this.countTransitPOIs(poi500m);
    const shopperIndicators = this.countShoppingPOIs(poi500m);
    const businessIndicators = this.countBusinessPOIs(poi500m);
    const residentialIndicators = this.countResidentialPOIs(poi500m);

    // Find dominant audience
    const audiences = [
      { type: 'tourists' as AudienceProfile, score: touristIndicators },
      { type: 'commuters' as AudienceProfile, score: commuterIndicators },
      { type: 'shoppers' as AudienceProfile, score: shopperIndicators },
      { type: 'business_professionals' as AudienceProfile, score: businessIndicators },
      { type: 'residents' as AudienceProfile, score: residentialIndicators }
    ];

    audiences.sort((a, b) => b.score - a.score);

    // If top two are close, it's mixed
    if (audiences[0].score > 0 && audiences[1].score > 0) {
      const ratio = audiences[1].score / audiences[0].score;
      if (ratio > 0.7) {
        return 'mixed';
      }
    }

    return audiences[0].type;
  }

  /**
   * Calculate premium tier (1-10) based on scores
   */
  private calculatePremiumTier(scores: LocationScores, zoneType: ZoneType): number {
    let tier = 0;

    // Base tier on overall score
    if (scores.overall >= 90) tier = 10;
    else if (scores.overall >= 80) tier = 9;
    else if (scores.overall >= 70) tier = 8;
    else if (scores.overall >= 60) tier = 7;
    else if (scores.overall >= 50) tier = 6;
    else if (scores.overall >= 40) tier = 5;
    else if (scores.overall >= 30) tier = 4;
    else if (scores.overall >= 20) tier = 3;
    else if (scores.overall >= 10) tier = 2;
    else tier = 1;

    // Boost for premium zones
    if (zoneType === 'urban_core' || zoneType === 'commercial_district') {
      tier = Math.min(tier + 1, 10);
    }

    if (zoneType === 'tourist_zone' && scores.tourism > 70) {
      tier = Math.min(tier + 1, 10);
    }

    return tier;
  }

  /**
   * Generate targeting tags for programmatic advertising
   */
  private generateTargetingTags(
    data: OSMEnrichmentData,
    scores: LocationScores,
    zoneType: ZoneType,
    audienceProfile: AudienceProfile
  ): string[] {
    const tags: string[] = [];
    const poi500m = data.poi_counts_500m as Record<string, number>;

    // Zone type tags
    tags.push(`zone:${zoneType}`);

    // Audience tags
    tags.push(`audience:${audienceProfile}`);

    // Score-based tags
    if (scores.walkability > 70) tags.push('high-walkability');
    if (scores.commercial_intensity > 70) tags.push('high-commercial');
    if (scores.tourism > 70) tags.push('high-tourism');
    if (scores.transit_connectivity > 70) tags.push('high-transit');
    if (scores.visibility > 70) tags.push('high-visibility');

    // POI-based tags
    if ((poi500m['amenity:restaurant'] || 0) > 5) tags.push('dining-district');
    if ((poi500m['shop:mall'] || 0) > 0) tags.push('shopping-center');
    if ((poi500m['tourism:hotel'] || 0) > 3) tags.push('hotel-district');
    if ((poi500m['amenity:bank'] || 0) > 3) tags.push('financial-district');
    if ((poi500m['building:school'] || 0) > 2) tags.push('education-zone');

    // Location-based tags
    if (data.distance_to_coast && data.distance_to_coast < 500) {
      tags.push('coastal');
    }

    if (data.locality) {
      tags.push(`locality:${data.locality.toLowerCase().replace(/\s+/g, '-')}`);
    }

    if (data.district) {
      tags.push(`district:${data.district.toLowerCase().replace(/\s+/g, '-')}`);
    }

    // Road type tags
    if (data.road_type) {
      tags.push(`road:${data.road_type.toLowerCase()}`);
    }

    // Density tags
    const totalPOIs = Object.values(poi500m).reduce((sum: number, count) => sum + (count as number), 0);
    if (totalPOIs > 50) tags.push('high-density');
    else if (totalPOIs > 25) tags.push('medium-density');
    else tags.push('low-density');

    return tags;
  }

  /**
   * Calculate classification confidence (0-1)
   */
  private calculateConfidence(data: OSMEnrichmentData): number {
    // Base confidence on data completeness
    return data.completeness_score || 0.5;
  }

  // Helper methods for counting POIs by category

  private countCommercialPOIs(poi: Record<string, number>): number {
    return (
      (poi['shop:convenience'] || 0) +
      (poi['shop:supermarket'] || 0) +
      (poi['shop:mall'] || 0) +
      (poi['amenity:restaurant'] || 0) +
      (poi['amenity:cafe'] || 0) +
      (poi['amenity:bank'] || 0) +
      (poi['building:commercial'] || 0) +
      (poi['building:retail'] || 0)
    );
  }

  private countTouristPOIs(poi: Record<string, number>): number {
    return (
      (poi['tourism:hotel'] || 0) +
      (poi['tourism:attraction'] || 0) +
      (poi['tourism:museum'] || 0) +
      (poi['tourism:viewpoint'] || 0) +
      (poi['amenity:theatre'] || 0) +
      (poi['historic:monument'] || 0)
    );
  }

  private countResidentialPOIs(poi: Record<string, number>): number {
    return (
      (poi['building:apartments'] || 0) +
      (poi['building:house'] || 0) +
      (poi['building:residential'] || 0) +
      (poi['building:school'] || 0)
    );
  }

  private countTransitPOIs(poi: Record<string, number>): number {
    return (
      (poi['highway:bus_stop'] || 0) +
      (poi['public_transport:platform'] || 0) +
      (poi['public_transport:station'] || 0) +
      (poi['railway:station'] || 0)
    );
  }

  private countShoppingPOIs(poi: Record<string, number>): number {
    return (
      (poi['shop:convenience'] || 0) +
      (poi['shop:supermarket'] || 0) +
      (poi['shop:mall'] || 0) +
      (poi['shop:clothes'] || 0) +
      (poi['shop:department_store'] || 0)
    );
  }

  private countBusinessPOIs(poi: Record<string, number>): number {
    return (
      (poi['office:company'] || 0) +
      (poi['amenity:bank'] || 0) +
      (poi['building:office'] || 0) +
      (poi['building:commercial'] || 0)
    );
  }
}

// Export singleton instance
export const classificationEngine = new OSMClassificationEngine();
