// =====================================================
// GOOGLE PLACES ENRICHMENT SERVICE
// =====================================================
// Service for enriching bus stops with Google Places data
// Handles individual and batch enrichment operations
// =====================================================

import { supabase } from '@/integrations/supabase/client';

export interface EnrichmentResult {
  success: boolean;
  site_id: string;
  place_id?: string;
  has_photo?: boolean;
  rating?: number;
  reviews_count?: number;
  photo_url?: string;
  error?: string;
}

export interface BatchEnrichmentResult {
  total: number;
  successful: number;
  failed: number;
  results: EnrichmentResult[];
  errors: { site_id: string; error: string }[];
}

export class GooglePlacesEnrichmentService {
  /**
   * Enrich a single bus stop with Google Places data
   */
  async enrichStop(stopId: string): Promise<EnrichmentResult> {
    try {
      console.log(`Enriching bus stop ${stopId} with Google Places data`);

      // Get bus stop details
      const { data: stop, error: stopError } = await supabase
        .from('bus_stop_refs')
        .select('id, street_name, lat, lng')
        .eq('id', stopId)
        .single();

      if (stopError || !stop) {
        throw new Error(`Bus stop not found: ${stopId}`);
      }

      if (!stop.lat || !stop.lng) {
        throw new Error(`Bus stop ${stopId} has no coordinates`);
      }

      // Call the Edge Function
      const { data, error } = await supabase.functions.invoke('google-places-enrich', {
        body: {
          site_id: stop.id,
          latitude: stop.lat,
          longitude: stop.lng,
          stop_name: stop.street_name,
        },
      });

      if (error) {
        console.error('Edge function error:', error);
        return {
          success: false,
          site_id: stopId,
          error: error.message || 'Edge function call failed',
        };
      }

      if (!data || !data.success) {
        console.error('Edge function returned error:', data);
        return {
          success: false,
          site_id: stopId,
          error: data?.error || 'Edge function returned unsuccessful result',
        };
      }

      console.log(`✓ Successfully enriched bus stop ${stopId}`);
      return {
        success: true,
        site_id: stopId,
        place_id: data.data?.place_id,
        has_photo: data.data?.has_photo,
        rating: data.data?.rating,
        reviews_count: data.data?.reviews_count,
        photo_url: data.data?.photo_url,
      };

    } catch (error) {
      console.error(`Error enriching bus stop ${stopId}:`, error);
      return {
        success: false,
        site_id: stopId,
        error: (error as Error).message,
      };
    }
  }

  /**
   * Enrich multiple bus stops in batch
   * Processes stops sequentially to avoid rate limiting
   */
  async enrichStopsBatch(stopIds: string[], delayMs: number = 1000): Promise<BatchEnrichmentResult> {
    const results: EnrichmentResult[] = [];
    const errors: { site_id: string; error: string }[] = [];
    let successful = 0;
    let failed = 0;

    console.log(`Starting batch enrichment of ${stopIds.length} bus stops`);

    for (const stopId of stopIds) {
      const result = await this.enrichStop(stopId);
      results.push(result);

      if (result.success) {
        successful++;
        console.log(`✓ ${successful}/${stopIds.length} - Enriched ${stopId}`);
      } else {
        failed++;
        errors.push({ site_id: stopId, error: result.error || 'Unknown error' });
        console.log(`✗ ${failed} failed - ${stopId}: ${result.error}`);
      }

      // Rate limiting delay between requests
      if (delayMs > 0 && stopId !== stopIds[stopIds.length - 1]) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    console.log(`Batch enrichment completed: ${successful} successful, ${failed} failed`);

    return {
      total: stopIds.length,
      successful,
      failed,
      results,
      errors,
    };
  }

  /**
   * Enrich all bus stops that haven't been enriched yet
   * Filters by stops without google_place_id
   */
  async enrichAllUnprocessedStops(batchSize: number = 10, delayMs: number = 2000): Promise<BatchEnrichmentResult> {
    try {
      console.log('Finding unprocessed bus stops...');

      // Get stops that haven't been enriched yet
      const { data: stops, error } = await supabase
        .from('bus_stop_refs')
        .select('id')
        .is('google_place_id', null)
        .limit(1000); // Safety limit

      if (error) {
        throw new Error(`Failed to fetch unprocessed stops: ${error.message}`);
      }

      if (!stops || stops.length === 0) {
        console.log('No unprocessed stops found');
        return {
          total: 0,
          successful: 0,
          failed: 0,
          results: [],
          errors: [],
        };
      }

      console.log(`Found ${stops.length} unprocessed bus stops`);

      // Process in batches
      const allResults: EnrichmentResult[] = [];
      const allErrors: { site_id: string; error: string }[] = [];
      let totalSuccessful = 0;
      let totalFailed = 0;

      for (let i = 0; i < stops.length; i += batchSize) {
        const batch = stops.slice(i, i + batchSize);
        const batchIds = batch.map(stop => stop.id);

        console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(stops.length / batchSize)} (${batchIds.length} stops)`);

        const batchResult = await this.enrichStopsBatch(batchIds, delayMs);

        allResults.push(...batchResult.results);
        allErrors.push(...batchResult.errors);
        totalSuccessful += batchResult.successful;
        totalFailed += batchResult.failed;

        // Progress logging
        const processed = i + batch.length;
        const progress = Math.round((processed / stops.length) * 100);
        console.log(`Progress: ${processed}/${stops.length} (${progress}%) - Success: ${totalSuccessful}, Failed: ${totalFailed}`);
      }

      return {
        total: stops.length,
        successful: totalSuccessful,
        failed: totalFailed,
        results: allResults,
        errors: allErrors,
      };

    } catch (error) {
      console.error('Error in batch enrichment:', error);
      throw error;
    }
  }

  /**
   * Get enrichment statistics
   */
  async getEnrichmentStats(): Promise<{
    total_stops: number;
    enriched_stops: number;
    unenriched_stops: number;
    enrichment_rate: number;
    avg_rating?: number;
    stops_with_photos: number;
  }> {
    try {
      // Get total count
      const { count: totalStops } = await supabase
        .from('bus_stop_refs')
        .select('*', { count: 'exact', head: true });

      // Get enriched count
      const { count: enrichedStops } = await supabase
        .from('bus_stop_refs')
        .select('*', { count: 'exact', head: true })
        .not('google_place_id', 'is', null);

      // Get average rating and photo stats
      const { data: stats } = await supabase
        .from('bus_stop_refs')
        .select('google_rating, google_photo_url')
        .not('google_place_id', 'is', null);

      const unenrichedStops = (totalStops || 0) - (enrichedStops || 0);
      const enrichmentRate = totalStops ? Math.round(((enrichedStops || 0) / totalStops) * 100) : 0;

      const ratings = stats?.filter(s => s.google_rating).map(s => s.google_rating) || [];
      const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : undefined;

      const stopsWithPhotos = stats?.filter(s => s.google_photo_url).length || 0;

      return {
        total_stops: totalStops || 0,
        enriched_stops: enrichedStops || 0,
        unenriched_stops: unenrichedStops,
        enrichment_rate: enrichmentRate,
        avg_rating: avgRating,
        stops_with_photos: stopsWithPhotos,
      };

    } catch (error) {
      console.error('Error getting enrichment stats:', error);
      throw error;
    }
  }

  /**
   * Check if a bus stop has been enriched
   */
  async isStopEnriched(stopId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('bus_stop_refs')
        .select('google_place_id')
        .eq('id', stopId)
        .single();

      if (error) return false;
      return !!data?.google_place_id;
    } catch (error) {
      return false;
    }
  }

  /**
   * Re-enrich a stop (useful for updating data)
   */
  async reEnrichStop(stopId: string): Promise<EnrichmentResult> {
    // Same as enrichStop - the Edge Function handles updates
    return this.enrichStop(stopId);
  }
}
