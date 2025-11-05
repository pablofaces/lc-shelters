/**
 * Location Intelligence Service
 * 
 * Processes OSM enrichment data into actionable intelligence:
 * 1. Calculate scores (walkability, commercial, tourism, etc.)
 * 2. Classify location (zone type, audience profile)
 * 3. Assign premium tier
 * 4. Generate targeting tags
 * 5. Calculate CPM recommendations
 * 6. Save to database
 */

import { OSMEnrichmentRepository } from '../infra/repositories/OSMEnrichmentRepository';
import { LocationIntelligenceRepository } from '../infra/repositories/LocationIntelligenceRepository';
import { OSMScoringEngine } from '../lib/osm/scoring-engine';
import { OSMClassificationEngine } from '../lib/osm/classification';
import { SiteLocationIntelligenceInsert } from '../domain/entities/osm-enrichment';

export interface IntelligenceServiceConfig {
  supabaseUrl?: string;
  supabaseKey?: string;
}

export interface CPMRecommendation {
  base_cpm: number;
  premium_multiplier: number;
  recommended_cpm: number;
  min_cpm: number;
  max_cpm: number;
}

/**
 * Location Intelligence Service
 */
export class LocationIntelligenceService {
  private enrichmentRepo: OSMEnrichmentRepository;
  private intelligenceRepo: LocationIntelligenceRepository;
  private scoringEngine: OSMScoringEngine;
  private classificationEngine: OSMClassificationEngine;

  constructor(config: IntelligenceServiceConfig = {}) {
    // Use hardcoded values to match the existing Supabase client configuration
    const supabaseUrl = config.supabaseUrl || 'https://dmejdxjbvzltxwrafdub.supabase.co';
    const supabaseKey = config.supabaseKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

    this.enrichmentRepo = new OSMEnrichmentRepository(supabaseUrl, supabaseKey);
    this.intelligenceRepo = new LocationIntelligenceRepository(supabaseUrl, supabaseKey);
    this.scoringEngine = new OSMScoringEngine();
    this.classificationEngine = new OSMClassificationEngine();
  }

  /**
   * Process enrichment data for a single site
   */
  async processSite(siteId: string): Promise<void> {
    console.log(`Processing intelligence for site ${siteId}...`);

    // 1. Get latest enrichment data
    const enrichmentData = await this.enrichmentRepo.getLatestBySiteId(siteId);
    if (!enrichmentData) {
      throw new Error(`No enrichment data found for site ${siteId}`);
    }

    // 2. Calculate scores
    const scores = this.scoringEngine.calculateScores(enrichmentData);
    console.log(`  Scores calculated: Overall ${scores.overall}/100`);

    // 3. Classify location
    const classification = this.classificationEngine.classify(enrichmentData, scores);
    console.log(`  Classification: ${classification.zone_type}, Tier ${classification.premium_tier}`);

    // 4. Calculate CPM recommendation
    const cpmRec = this.calculateCPMRecommendation(scores, classification.premium_tier);
    console.log(`  CPM recommendation: €${cpmRec.recommended_cpm.toFixed(2)}`);

    // 5. Save to database
    const intelligenceData: SiteLocationIntelligenceInsert = {
      site_id: siteId,
      enrichment_data_id: enrichmentData.id,
      
      // Scores (match database column names)
      walkability_score: scores.walkability,
      commercial_intensity: scores.commercial_intensity,
      tourism_score: scores.tourism,
      transit_connectivity: scores.transit_connectivity,
      visibility_score: scores.visibility,
      
      // Classification
      zone_type: classification.zone_type,
      audience_primary: classification.audience_profile,
      audience_primary_confidence: classification.confidence,
      premium_tier: classification.premium_tier,
      targeting_tags: classification.targeting_tags,
      
      // CPM
      base_rate_multiplier: cpmRec.premium_multiplier,
      suggested_cpm: cpmRec.recommended_cpm,
      
      // Metadata
      intelligence_version: 1,
      calculated_at: new Date().toISOString(),
      expires_at: this.calculateExpiryDate(180) // 6 months
    };

    await this.intelligenceRepo.upsert(intelligenceData);
    console.log(`  ✅ Intelligence saved for site ${siteId}`);
  }

  /**
   * Process all sites that have enrichment data
   */
  async processAllSites(): Promise<void> {
    console.log('🧠 Processing intelligence for all sites...\n');

    // Get all enrichment data
    const enrichmentRecords = await this.enrichmentRepo.getAll(1000); // Get up to 1000 sites
    console.log(`Found ${enrichmentRecords.length} enriched sites\n`);

    let processed = 0;
    let failed = 0;

    for (const record of enrichmentRecords) {
      try {
        await this.processSite(record.site_id);
        processed++;
      } catch (error) {
        console.error(`❌ Failed to process site ${record.site_id}:`, error);
        failed++;
      }
    }

    console.log(`\n✅ Processing complete:`);
    console.log(`   Processed: ${processed}`);
    console.log(`   Failed: ${failed}`);
  }

  /**
   * Refresh intelligence for sites with stale data
   */
  async refreshStaleIntelligence(): Promise<void> {
    console.log(`🔄 Refreshing stale intelligence...\n`);

    const staleSites = await this.intelligenceRepo.getSitesNeedingRefresh();
    console.log(`Found ${staleSites.length} sites needing refresh\n`);

    let refreshed = 0;
    let failed = 0;

    for (const siteId of staleSites) {
      try {
        await this.processSite(siteId);
        refreshed++;
      } catch (error) {
        console.error(`❌ Failed to refresh site ${siteId}:`, error);
        failed++;
      }
    }

    console.log(`\n✅ Refresh complete:`);
    console.log(`   Refreshed: ${refreshed}`);
    console.log(`   Failed: ${failed}`);
  }

  /**
   * Calculate CPM recommendation based on scores and tier
   */
  private calculateCPMRecommendation(
    scores: { overall: number },
    premiumTier: number
  ): CPMRecommendation {
    // Base CPM for Malta market (€2-€8)
    const baseCPM = 3.50;

    // Premium multiplier based on tier (1.0x - 3.0x)
    const premiumMultiplier = 1.0 + (premiumTier - 1) * 0.22; // Tier 1 = 1.0x, Tier 10 = 3.0x

    // Score adjustment (-20% to +20%)
    const scoreAdjustment = (scores.overall - 50) / 250; // -0.2 to +0.2

    // Calculate recommended CPM
    const recommendedCPM = baseCPM * premiumMultiplier * (1 + scoreAdjustment);

    // Set min/max bounds
    const minCPM = recommendedCPM * 0.7;
    const maxCPM = recommendedCPM * 1.5;

    return {
      base_cpm: parseFloat(baseCPM.toFixed(2)),
      premium_multiplier: parseFloat(premiumMultiplier.toFixed(2)),
      recommended_cpm: parseFloat(recommendedCPM.toFixed(2)),
      min_cpm: parseFloat(minCPM.toFixed(2)),
      max_cpm: parseFloat(maxCPM.toFixed(2))
    };
  }

  /**
   * Calculate expiry date
   */
  private calculateExpiryDate(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString();
  }

  /**
   * Get intelligence summary for a site
   */
  async getSiteIntelligence(siteId: string) {
    return await this.intelligenceRepo.getBySiteId(siteId);
  }

  /**
   * Get top sites by overall score
   */
  async getTopSites(limit: number = 10) {
    return await this.intelligenceRepo.getTopSites(limit);
  }

  /**
   * Get sites by premium tier
   */
  async getSitesByTier(tier: number) {
    return await this.intelligenceRepo.getByPremiumTier(tier);
  }

  /**
   * Get sites by zone type
   */
  async getSitesByZone(zoneType: string) {
    return await this.intelligenceRepo.getByZoneType(zoneType);
  }

  /**
   * Get sites by audience profile
   */
  async getSitesByAudience(audience: string) {
    return await this.intelligenceRepo.getByAudience(audience);
  }

  /**
   * Search sites by tags
   */
  async searchByTags(tags: string[]) {
    return await this.intelligenceRepo.searchByTags(tags);
  }

  /**
   * Get intelligence statistics
   */
  async getStatistics() {
    const total = await this.intelligenceRepo.count();
    const allSites = await this.intelligenceRepo.getAll(1000);

    if (allSites.length === 0) {
      return {
        total: 0,
        average_score: 0,
        tier_distribution: {},
        zone_distribution: {},
        audience_distribution: {}
      };
    }

    // Calculate average from individual scores since overall_score doesn't exist
    const avgScore = allSites.reduce((sum, site) => {
      const siteAvg = (
        (site.walkability_score || 0) * 0.25 +
        (site.commercial_intensity || 0) * 0.25 +
        (site.tourism_score || 0) * 0.15 +
        (site.transit_connectivity || 0) * 0.20 +
        (site.visibility_score || 0) * 0.15
      );
      return sum + siteAvg;
    }, 0) / allSites.length;

    const tierDist = allSites.reduce((acc, site) => {
      const tier = site.premium_tier || 0;
      acc[tier] = (acc[tier] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    const zoneDist = allSites.reduce((acc, site) => {
      const zone = site.zone_type || 'unknown';
      acc[zone] = (acc[zone] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const audienceDist = allSites.reduce((acc, site) => {
      const audience = site.audience_primary || 'unknown';
      acc[audience] = (acc[audience] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total,
      average_score: Math.round(avgScore),
      tier_distribution: tierDist,
      zone_distribution: zoneDist,
      audience_distribution: audienceDist
    };
  }
}

// Export singleton instance
export const intelligenceService = new LocationIntelligenceService();
