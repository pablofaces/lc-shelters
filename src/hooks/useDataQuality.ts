/**
 * Hook to fetch and calculate data quality metrics
 * Shows enrichment status, reconciliation, and vision progress
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataReconciliationService } from '@/services/DataReconciliationService';

export function useDataQuality(stopId: string | undefined) {
  return useQuery({
    queryKey: ['data-quality', stopId],
    queryFn: async () => {
      if (!stopId) return null;

      // Fetch bus stop data
      const { data: busStop, error: busStopError } = await supabase
        .from('bus_stop_refs')
        .select('*')
        .eq('id', stopId)
        .single();

      if (busStopError || !busStop) {
        throw busStopError;
      }

      // Fetch OSM enrichment data
      // Note: Some stops have multiple OSM records, so we use limit(1)
      const { data: osmDataArray } = await supabase
        .from('osm_enrichment_data')
        .select('*')
        .eq('site_id', stopId)
        .order('created_at', { ascending: false })
        .limit(1);
      
      const osmData = osmDataArray && osmDataArray.length > 0 ? osmDataArray[0] : null;

      // Fetch passenger data from separate table
      const { data: passengerData } = await supabase
        .from('bus_stop_passenger_data')
        .select('passenger_count')
        .eq('bus_stop_id', stopId)
        .limit(1);

      const hasPassengerData = passengerData && passengerData.length > 0;
      
      // Fetch NSO demographics data
      // First get the NSO locality name from mapping
      const { data: localityMapping } = await supabase
        .from('locality_name_mapping')
        .select('nso_name')
        .eq('bus_stop_name', busStop.locality)
        .maybeSingle();
      
      // Then fetch NSO data using the mapped name
      const { data: nsoData } = await supabase
        .from('nso_locality_data')
        .select('*')
        .eq('locality', localityMapping?.nso_name || busStop.locality)
        .maybeSingle();
      
      const hasNSOData = !!nsoData;

      // Calculate data sources status
      const dataSources = [
        {
          name: 'Passenger Data',
          status: hasPassengerData ? 'available' : 'missing',
          coverage: hasPassengerData ? 100 : 0,
          lastUpdated: busStop.updated_at
        },
        {
          name: 'OSM Enrichment',
          status: osmData ? 'available' : 'missing',
          coverage: osmData ? 100 : 0,
          lastUpdated: osmData?.created_at
        },
        {
          name: 'Google Places',
          status: busStop.google_place_id ? 'available' : 'missing',
          coverage: busStop.google_place_id ? 100 : 0,
          lastUpdated: busStop.google_last_updated
        },
        {
          name: 'Locality Data',
          status: busStop.locality ? 'available' : 'missing',
          coverage: busStop.locality ? 100 : 0,
          lastUpdated: undefined
        },
        {
          name: 'NSO Demographics',
          status: hasNSOData ? 'available' : 'missing',
          coverage: hasNSOData ? 100 : 0,
          lastUpdated: nsoData?.created_at
        }
      ];

      // Extract POI data (including essential categories)
      const osmPOIs = osmData?.poi_counts_100m ? {
        source: 'OSM' as const,
        restaurants: (osmData.poi_counts_100m as any)?.restaurants || 0,
        cafes: (osmData.poi_counts_100m as any)?.cafes || 0,
        bars: (osmData.poi_counts_100m as any)?.bars || 0,
        retail: (osmData.poi_counts_100m as any)?.shops || 0,
        hotels: (osmData.poi_counts_100m as any)?.hotels || 0,
        schools: (osmData.poi_counts_100m as any)?.schools || 0,
        offices: (osmData.poi_counts_100m as any)?.offices || 0,
        banks: (osmData.poi_counts_100m as any)?.banks || 0,
        healthcare: (osmData.poi_counts_100m as any)?.healthcare || 0,
        parking: (osmData.poi_counts_100m as any)?.parking || 0,
        total: 0
      } : undefined;

      if (osmPOIs) {
        osmPOIs.total = osmPOIs.restaurants + osmPOIs.cafes + osmPOIs.bars + osmPOIs.retail + osmPOIs.hotels + osmPOIs.schools + osmPOIs.offices + osmPOIs.banks + osmPOIs.healthcare + osmPOIs.parking;
      }

      const googlePOIs = (busStop as any).google_nearby_pois ? {
        source: 'Google' as const,
        restaurants: (busStop as any).google_nearby_pois?.restaurants || 0,
        cafes: (busStop as any).google_nearby_pois?.cafes || 0,
        bars: (busStop as any).google_nearby_pois?.bars || 0,
        retail: (busStop as any).google_nearby_pois?.retail || 0,
        hotels: (busStop as any).google_nearby_pois?.hotels || 0,
        schools: (busStop as any).google_nearby_pois?.schools || 0,
        offices: (busStop as any).google_nearby_pois?.offices || 0,
        banks: (busStop as any).google_nearby_pois?.banks || 0,
        healthcare: (busStop as any).google_nearby_pois?.healthcare || 0,
        parking: (busStop as any).google_nearby_pois?.parking || 0,
        total: (busStop as any).google_nearby_pois?.total || 0
      } : undefined;

      // Use Google Places as primary POI source (most accurate with pagination)
      // Keep OSM for reference/comparison only
      let reconciledPOIs = undefined;
      let reconciliation = undefined;

      if (googlePOIs) {
        // Use Google POIs directly as the primary source
        reconciledPOIs = {
          source: 'Google' as const,
          restaurants: googlePOIs.restaurants,
          cafes: googlePOIs.cafes,
          bars: googlePOIs.bars,
          retail: googlePOIs.retail,
          hotels: googlePOIs.hotels,
          schools: googlePOIs.schools,
          offices: googlePOIs.offices,
          banks: googlePOIs.banks,
          healthcare: googlePOIs.healthcare,
          parking: googlePOIs.parking,
          total: googlePOIs.total
        };

        // Show comparison with OSM if available (for reference only)
        if (osmPOIs) {
          const osmTotal = osmPOIs.total;
          const googleTotal = googlePOIs.total;
          const discrepancy = googleTotal > 0 ? Math.abs(osmTotal - googleTotal) / googleTotal : 0;
          
          reconciliation = {
            hasConflict: discrepancy > 0.3, // Only flag if >30% difference
            discrepancy: discrepancy,
            confidence: 0.95, // High confidence in Google data
            notes: osmTotal > 0 
              ? `Using Google Places data (${googleTotal} POIs). OSM shows ${osmTotal} POIs for reference.`
              : `Using Google Places data (${googleTotal} POIs). OSM data not available.`
          };
        } else {
          reconciliation = {
            hasConflict: false,
            discrepancy: 0,
            confidence: 0.95,
            notes: `Using Google Places data (${googlePOIs.total} POIs with pagination).`
          };
        }
      } else if (osmPOIs) {
        // Fallback to OSM if Google not available
        reconciledPOIs = {
          source: 'OSM' as const,
          restaurants: osmPOIs.restaurants,
          cafes: osmPOIs.cafes,
          bars: osmPOIs.bars,
          retail: osmPOIs.retail,
          hotels: osmPOIs.hotels,
          schools: osmPOIs.schools,
          offices: osmPOIs.offices,
          banks: osmPOIs.banks,
          healthcare: osmPOIs.healthcare,
          parking: osmPOIs.parking,
          total: osmPOIs.total
        };

        reconciliation = {
          hasConflict: false,
          discrepancy: 0,
          confidence: 0.7, // Lower confidence without Google verification
          notes: `Using OSM data only (${osmPOIs.total} POIs). Google Places not available.`
        };
      }

      // Calculate vision analysis progress
      const visionProgress = {
        components: {
          // Foundation Layer (Phase 0)
          osm: osmData ? 100 : 0,
          googlePlaces: busStop.google_place_id ? 100 : 0,
          locality: busStop.locality ? 100 : 0,
          passengers: hasPassengerData ? 100 : 0,
          coordinates: (busStop as any).coordinate_source === 'google_places' ? 100 : 50,
          pois: (osmPOIs || googlePOIs) ? 100 : 0,
          nso: hasNSOData ? 100 : 0,
          events: 0 // Phase 1 - Not implemented yet
        },
        overall: 0
      };

      // Calculate overall progress
      const componentValues = Object.values(visionProgress.components);
      visionProgress.overall = Math.round(
        componentValues.reduce((sum, val) => sum + val, 0) / componentValues.length
      );

      return {
        dataSources,
        osmPOIs,
        googlePOIs,
        reconciledPOIs,
        reconciliation,
        visionProgress
      };
    },
    enabled: !!stopId,
    staleTime: 5 * 60 * 1000 // 5 minutes
  });
}
