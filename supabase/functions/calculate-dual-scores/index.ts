// Traffic Priority Scoring System - Calculate Dual Scores Edge Function
// Phase 3: Dual Scoring Algorithm (Week 5)
// File: supabase/functions/calculate-dual-scores/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { supabase } from '../../../src/lib/supabase.ts';
import { CouncilScoringAlgorithm } from '../../../src/lib/scoring/council-algorithm.ts';
import { FacesScoringAlgorithm } from '../../../src/lib/scoring/faces-algorithm.ts';
import { PercentileCalculator } from '../../../src/lib/scoring/percentile-calculator.ts';
import { InsightsGenerator } from '../../../src/lib/scoring/insights-generator.ts';

interface CalculateScoresRequest {
  siteIds?: string[];        // Specific sites to score (optional)
  forceRecalculate?: boolean; // Force recalculation even if scores exist
  includeInsights?: boolean;  // Generate insights for each site
  batchSize?: number;        // Process in batches to avoid timeouts
}

interface ScoringResult {
  siteId: string;
  councilScore?: any;
  facesScore?: any;
  councilTier?: number;
  facesTier?: number;
  alignment?: string;
  insights?: any;
  processed: boolean;
  error?: string;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Validate request method
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        {
          status: 405,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Parse request body
    const requestBody: CalculateScoresRequest = await req.json();
    const {
      siteIds,
      forceRecalculate = false,
      includeInsights = false,
      batchSize = 50
    } = requestBody;

    console.log(`Starting dual scoring calculation`, {
      siteIds: siteIds?.length || 'all',
      forceRecalculate,
      includeInsights,
      batchSize
    });

    // Get sites to process
    let sitesQuery = supabase
      .from('potential_sites')
      .select(`
        id,
        site_code,
        site_name,
        latitude,
        longitude,
        annual_bus_passengers,
        bus_passengers_monthly,
        traffic_data:site_traffic_data(
          id,
          functional_road_class,
          road_class_name,
          street_name,
          speed_limit,
          average_daily_traffic,
          hourly_traffic,
          confidence_score
        )
      `);

    if (siteIds && siteIds.length > 0) {
      sitesQuery = sitesQuery.in('id', siteIds);
    }

    const { data: sites, error: sitesError } = await sitesQuery;
    if (sitesError) throw sitesError;
    if (!sites || sites.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No sites found to process',
          results: []
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing ${sites.length} sites in batches of ${batchSize}`);

    // Process sites in batches
    const results: ScoringResult[] = [];
    const batches = [];

    for (let i = 0; i < sites.length; i += batchSize) {
      batches.push(sites.slice(i, i + batchSize));
    }

    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];
      console.log(`Processing batch ${batchIndex + 1}/${batches.length} (${batch.length} sites)`);

      const batchResults = await processBatch(batch, forceRecalculate, includeInsights);
      results.push(...batchResults);
    }

    // Apply percentile-based tier mapping across all results
    const tierMappings = await applyGlobalTierMapping(results);

    // Update results with final tiers
    results.forEach(result => {
      if (result.councilScore) {
        result.councilTier = tierMappings.council.get(result.siteId);
      }
      if (result.facesScore) {
        result.facesTier = tierMappings.faces.get(result.siteId);
      }
      if (result.councilTier && result.facesTier) {
        result.alignment = calculateAlignment(result.councilTier, result.facesTier);
      }
    });

    // Save final tier assignments to database
    await saveTierAssignments(results);

    // Generate summary statistics
    const summary = generateSummaryStatistics(results);

    console.log(`Dual scoring calculation completed: ${summary.totalProcessed} sites processed`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${summary.totalProcessed} sites`,
        summary,
        results: results.slice(0, 10), // Return first 10 results for preview
        totalResults: results.length
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in calculate-dual-scores:', error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Internal server error',
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

/**
 * Process a batch of sites
 */
async function processBatch(
  sites: any[],
  forceRecalculate: boolean,
  includeInsights: boolean
): Promise<ScoringResult[]> {
  const results: ScoringResult[] = [];

  for (const site of sites) {
    try {
      // Check if scores already exist and we're not forcing recalculation
      if (!forceRecalculate) {
        const existingScores = await checkExistingScores(site.id);
        if (existingScores.council && existingScores.faces) {
          results.push({
            siteId: site.id,
            councilScore: existingScores.council,
            facesScore: existingScores.faces,
            processed: false,
            error: 'Scores already exist, use forceRecalculate to override'
          });
          continue;
        }
      }

      // Calculate council score
      let councilScore = null;
      try {
        councilScore = CouncilScoringAlgorithm.calculateScore({
          site_code: site.site_code,
          site_name: site.site_name,
          latitude: site.latitude,
          longitude: site.longitude,
          annual_bus_passengers: site.annual_bus_passengers,
          bus_passengers_monthly: site.bus_passengers_monthly,
        });
      } catch (error) {
        console.warn(`Council scoring failed for site ${site.id}:`, error);
      }

      // Calculate faces score
      let facesScore = null;
      try {
        const trafficData = site.traffic_data?.[0]; // Use most recent traffic data

        facesScore = FacesScoringAlgorithm.calculateScore({
          site_code: site.site_code,
          site_name: site.site_name,
          latitude: site.latitude,
          longitude: site.longitude,
          annual_bus_passengers: site.annual_bus_passengers,
          bus_passengers_monthly: site.bus_passengers_monthly,
          functional_road_class: trafficData?.functional_road_class,
          average_daily_traffic: trafficData?.average_daily_traffic,
          hourly_traffic: trafficData?.hourly_traffic,
          street_name: trafficData?.street_name,
        });
      } catch (error) {
        console.warn(`Faces scoring failed for site ${site.id}:`, error);
      }

      // Generate insights if requested
      let insights = null;
      if (includeInsights && (councilScore || facesScore)) {
        try {
          insights = InsightsGenerator.generateSiteInsights({
            site,
            traffic_data: site.traffic_data?.[0],
            council_score: councilScore,
            faces_score: facesScore
          });
        } catch (error) {
          console.warn(`Insights generation failed for site ${site.id}:`, error);
        }
      }

      // Save individual scores to database
      if (councilScore) {
        await saveCouncilScore(site.id, councilScore);
      }
      if (facesScore) {
        await saveFacesScore(site.id, facesScore);
      }

      results.push({
        siteId: site.id,
        councilScore,
        facesScore,
        insights,
        processed: true
      });

    } catch (error) {
      console.error(`Error processing site ${site.id}:`, error);
      results.push({
        siteId: site.id,
        processed: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  return results;
}

/**
 * Apply global percentile-based tier mapping
 */
async function applyGlobalTierMapping(results: ScoringResult[]): Promise<{
  council: Map<string, number>;
  faces: Map<string, number>;
}> {
  // Extract all scores for percentile calculation
  const councilScores = results
    .filter(r => r.councilScore)
    .map(r => ({ id: r.siteId, score: r.councilScore.overall_score }));

  const facesScores = results
    .filter(r => r.facesScore)
    .map(r => ({ id: r.siteId, score: r.facesScore.overall_score }));

  // Apply percentile-based tier mapping
  const councilTierMapping = PercentileCalculator.mapScoresToTiers(councilScores);
  const facesTierMapping = PercentileCalculator.mapScoresToTiers(facesScores);

  // Validate tier distribution
  const councilValidation = PercentileCalculator.validateTierDistribution(
    councilTierMapping, councilScores.length
  );
  const facesValidation = PercentileCalculator.validateTierDistribution(
    facesTierMapping, facesScores.length
  );

  console.log('Tier distribution validation:', {
    council: councilValidation,
    faces: facesValidation
  });

  return {
    council: councilTierMapping,
    faces: facesTierMapping
  };
}

/**
 * Save final tier assignments to database
 */
async function saveTierAssignments(results: ScoringResult[]): Promise<void> {
  for (const result of results) {
    if (result.councilTier) {
      await supabase
        .from('site_council_priority_scores')
        .update({ priority_tier: result.councilTier })
        .eq('site_id', result.siteId);
    }

    if (result.facesTier) {
      await supabase
        .from('site_faces_priority_scores')
        .update({ priority_tier: result.facesTier })
        .eq('site_id', result.siteId);
    }

    // Update projects table with alignment
    if (result.councilTier && result.facesTier) {
      await supabase
        .from('projects')
        .update({
          council_priority_tier: result.councilTier,
          faces_priority_tier: result.facesTier,
          priority_alignment: result.alignment
        })
        .eq('potential_site_id', result.siteId);
    }
  }
}

/**
 * Check if scores already exist for a site
 */
async function checkExistingScores(siteId: string): Promise<{
  council: any | null;
  faces: any | null;
}> {
  const [councilResult, facesResult] = await Promise.all([
    supabase
      .from('site_council_priority_scores')
      .select('*')
      .eq('site_id', siteId)
      .single(),
    supabase
      .from('site_faces_priority_scores')
      .select('*')
      .eq('site_id', siteId)
      .single()
  ]);

  return {
    council: councilResult.error ? null : councilResult.data,
    faces: facesResult.error ? null : facesResult.data
  };
}

/**
 * Save council score to database
 */
async function saveCouncilScore(siteId: string, score: any): Promise<void> {
  const { error } = await supabase
    .from('site_council_priority_scores')
    .upsert({
      site_id: siteId,
      bus_passenger_score: score.components.bus_passengers,
      accessibility_score: score.components.accessibility,
      service_coverage_score: score.components.service_coverage,
      overall_score: score.overall_score,
      priority_tier: score.priority_tier, // Will be updated later with global mapping
      calculated_at: new Date().toISOString()
    }, {
      onConflict: 'site_id'
    });

  if (error) throw error;
}

/**
 * Save faces score to database
 */
async function saveFacesScore(siteId: string, score: any): Promise<void> {
  const { error } = await supabase
    .from('site_faces_priority_scores')
    .upsert({
      site_id: siteId,
      traffic_volume_score: score.components.traffic_volume,
      road_classification_score: score.components.road_classification,
      bus_passenger_score: score.components.bus_passengers,
      peak_hour_score: score.components.peak_hour,
      consistency_score: score.components.consistency,
      estimated_monthly_revenue: score.estimated_monthly_revenue,
      estimated_yearly_revenue: score.estimated_yearly_revenue,
      overall_score: score.overall_score,
      priority_tier: score.priority_tier, // Will be updated later with global mapping
      calculated_at: new Date().toISOString()
    }, {
      onConflict: 'site_id'
    });

  if (error) throw error;
}

/**
 * Calculate priority alignment
 */
function calculateAlignment(councilTier: number, facesTier: number): string {
  const difference = councilTier - facesTier;

  if (Math.abs(difference) <= 1) {
    return 'aligned';
  } else if (difference > 1) {
    return 'council_higher';
  } else {
    return 'faces_higher';
  }
}

/**
 * Generate summary statistics
 */
function generateSummaryStatistics(results: ScoringResult[]): {
  totalSites: number;
  totalProcessed: number;
  councilScores: number;
  facesScores: number;
  bothScores: number;
  errors: number;
  tierDistribution: {
    council: Record<number, number>;
    faces: Record<number, number>;
  };
} {
  const stats = {
    totalSites: results.length,
    totalProcessed: results.filter(r => r.processed).length,
    councilScores: results.filter(r => r.councilScore).length,
    facesScores: results.filter(r => r.facesScore).length,
    bothScores: results.filter(r => r.councilScore && r.facesScore).length,
    errors: results.filter(r => r.error).length,
    tierDistribution: {
      council: {} as Record<number, number>,
      faces: {} as Record<number, number>
    }
  };

  // Count tier distributions
  results.forEach(result => {
    if (result.councilTier) {
      stats.tierDistribution.council[result.councilTier] =
        (stats.tierDistribution.council[result.councilTier] || 0) + 1;
    }
    if (result.facesTier) {
      stats.tierDistribution.faces[result.facesTier] =
        (stats.tierDistribution.faces[result.facesTier] || 0) + 1;
    }
  });

  return stats;
}
