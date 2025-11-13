# Adapted Implementation Plan - Missing Features Only
## Based on Live Database Analysis (Nov 5, 2025)

**Source:** Stat.md spec adapted for React + Vite architecture  
**Scope:** ONLY features that don't exist in current codebase  
**Status:** Ready for implementation

---

## Executive Summary

### What We're Building (ONLY Missing Features)

From the 80+ existing tables and 127 migrations, these features are **missing**:

1. ✅ **Infrastructure Scoring System** (HIGH PRIORITY) - COMPLETE
2. ✅ **Google Places Enrichment** (HIGH PRIORITY) - COMPLETE
3. ✅ **CPM Calculation Engine** (HIGH PRIORITY) - COMPLETE
4. ✅ **Commercial Context Analysis** (MEDIUM PRIORITY) - COMPLETE
5. ✅ **Bus Stop Passenger Data Import** (HIGH PRIORITY) - COMPLETE (Nov 5, 2024)
6. ⏳ **Data Conflict Resolution** (LOW PRIORITY)
7. ⏳ **API Request Logging** (LOW PRIORITY)

**What We're NOT Building:** Everything else (already exists)

---

## Phase 1: Infrastructure Scoring (Week 1-2)

### Database Migration

```sql
-- File: supabase/migrations/YYYYMMDD_infrastructure_scoring.sql

CREATE TABLE IF NOT EXISTS stop_infrastructure (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Road Classification
  road_type VARCHAR(50), -- primary, secondary, residential
  road_type_source VARCHAR(20) DEFAULT 'osm',
  road_name VARCHAR(200),
  
  -- Lane Configuration
  lane_count INT,
  lane_count_source VARCHAR(20),
  
  -- Pavement/Sidewalk (CRITICAL for Malta)
  pavement_exists BOOLEAN,
  pavement_width_m DECIMAL(4, 2),
  pavement_width_source VARCHAR(20),
  pavement_condition VARCHAR(20), -- excellent, good, fair, poor
  
  -- Lighting & Surface
  has_lighting BOOLEAN,
  surface_type VARCHAR(30),
  surface_quality VARCHAR(20),
  
  -- Visibility
  sight_distance_m INT,
  visibility_obstructions TEXT[],
  
  -- Planning (Malta-specific)
  planning_zone VARCHAR(50),
  heritage_designation VARCHAR(50),
  planning_likelihood_score INT CHECK (planning_likelihood_score BETWEEN 0 AND 100),
  
  -- Utilities Risk
  utility_conflict_risk VARCHAR(20),
  
  -- Metadata
  data_completeness_score DECIMAL(3, 2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(stop_id)
);

CREATE INDEX idx_infrastructure_stop ON stop_infrastructure(stop_id);
CREATE INDEX idx_infrastructure_tenant ON stop_infrastructure(tenant_id);

ALTER TABLE stop_infrastructure ENABLE ROW LEVEL SECURITY;

CREATE POLICY infrastructure_tenant_isolation ON stop_infrastructure
  FOR ALL USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members 
      WHERE user_id = auth.uid() AND active = true
    )
  );
```

### Repository Extension

```typescript
// File: src/infra/repositories/InfrastructureRepository.ts

import { supabase } from '@/lib/supabase';

export interface StopInfrastructure {
  id: string;
  stop_id: string;
  tenant_id: string;
  road_type?: string;
  pavement_width_m?: number;
  planning_likelihood_score?: number;
  data_completeness_score?: number;
  // ... other fields
}

export class InfrastructureRepository {
  async getByStopId(stopId: string): Promise<StopInfrastructure | null> {
    const { data, error } = await supabase
      .from('stop_infrastructure')
      .select('*')
      .eq('stop_id', stopId)
      .single();
    
    if (error) return null;
    return data;
  }

  async createOrUpdate(infrastructure: Partial<StopInfrastructure>): Promise<void> {
    const { error } = await supabase
      .from('stop_infrastructure')
      .upsert(infrastructure);
    
    if (error) throw error;
  }

  async calculateInfrastructureScore(stopId: string): Promise<number> {
    const infra = await this.getByStopId(stopId);
    if (!infra) return 0;
    
    let score = 0;
    
    // Pavement width (0-30 points)
    if (infra.pavement_width_m) {
      score += Math.min(30, infra.pavement_width_m * 10);
    }
    
    // Road type (0-20 points)
    const roadScores = { primary: 20, secondary: 15, residential: 10 };
    score += roadScores[infra.road_type] || 0;
    
    // Planning likelihood (0-30 points)
    score += (infra.planning_likelihood_score || 0) * 0.3;
    
    // Lighting (0-10 points)
    if (infra.has_lighting) score += 10;
    
    // Surface quality (0-10 points)
    const surfaceScores = { excellent: 10, good: 7, fair: 4, poor: 2 };
    score += surfaceScores[infra.surface_quality] || 0;
    
    return Math.min(100, Math.round(score));
  }
}
```

### React Hook

```typescript
// File: src/hooks/useInfrastructure.ts

import { useQuery } from '@tanstack/react-query';
import { InfrastructureRepository } from '@/infra/repositories/InfrastructureRepository';

export function useInfrastructure(stopId: string) {
  const repo = new InfrastructureRepository();
  
  return useQuery({
    queryKey: ['infrastructure', stopId],
    queryFn: () => repo.getByStopId(stopId),
    enabled: !!stopId,
  });
}

export function useInfrastructureScore(stopId: string) {
  const repo = new InfrastructureRepository();
  
  return useQuery({
    queryKey: ['infrastructure-score', stopId],
    queryFn: () => repo.calculateInfrastructureScore(stopId),
    enabled: !!stopId,
  });
}
```

---

## Phase 2: Google Places Enrichment (Week 3-4)

### Edge Function

```typescript
// File: supabase/functions/google-places-enrich/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GOOGLE_API_KEY = Deno.env.get('GOOGLE_PLACES_API_KEY');

serve(async (req) => {
  const { stop_id, lat, lng } = await req.json();
  
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
  
  // Nearby Search
  const placesUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=500&key=${GOOGLE_API_KEY}`;
  const placesRes = await fetch(placesUrl);
  const placesData = await placesRes.json();
  
  // Update bus_stop_refs with Google data
  const { error } = await supabase
    .from('bus_stop_refs')
    .update({
      google_place_id: placesData.results[0]?.place_id,
      google_rating: placesData.results[0]?.rating,
      google_user_ratings_total: placesData.results[0]?.user_ratings_total,
      google_types: placesData.results[0]?.types,
      google_enriched_at: new Date().toISOString(),
    })
    .eq('id', stop_id);
  
  if (error) throw error;
  
  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
```

### Background Job Service

```typescript
// File: src/services/GooglePlacesEnrichmentService.ts

import { supabase } from '@/lib/supabase';

export class GooglePlacesEnrichmentService {
  async enrichStop(stopId: string): Promise<void> {
    // Get bus stop
    const { data: stop } = await supabase
      .from('bus_stop_refs')
      .select('id, lat, lng')
      .eq('id', stopId)
      .single();
    
    if (!stop) throw new Error('Stop not found');
    
    // Call Edge Function
    const { data, error } = await supabase.functions.invoke('google-places-enrich', {
      body: { stop_id: stop.id, lat: stop.lat, lng: stop.lng },
    });
    
    if (error) throw error;
    return data;
  }

  async enrichAllStops(): Promise<void> {
    const { data: stops } = await supabase
      .from('bus_stop_refs')
      .select('id, lat, lng')
      .is('google_enriched_at', null)
      .limit(100); // Batch process
    
    for (const stop of stops || []) {
      await this.enrichStop(stop.id);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limiting
    }
  }
}
```

---

## Phase 3: CPM Calculation Engine (Week 5)

### Calculation Service

```typescript
// File: src/services/CPMCalculationService.ts

export class CPMCalculationService {
  calculateImpressions(params: {
    daily_passengers: number;
    vehicular_traffic: number;
    pedestrian_footfall: number;
    dwell_time_seconds: number;
  }): {
    bus_passenger_impressions: number;
    vehicular_impressions: number;
    pedestrian_impressions: number;
    total_daily_impressions: number;
    total_monthly_impressions: number;
  } {
    // Bus passengers (Malta-specific: 2 views per passenger)
    const bus_passenger_impressions = params.daily_passengers * 2;
    
    // Vehicular (1 view per vehicle, adjusted for speed)
    const vehicular_impressions = params.vehicular_traffic * 0.7;
    
    // Pedestrian (adjusted for dwell time)
    const dwellMultiplier = Math.min(3, params.dwell_time_seconds / 60);
    const pedestrian_impressions = params.pedestrian_footfall * dwellMultiplier;
    
    const total_daily = bus_passenger_impressions + vehicular_impressions + pedestrian_impressions;
    
    return {
      bus_passenger_impressions,
      vehicular_impressions,
      pedestrian_impressions,
      total_daily_impressions: Math.round(total_daily),
      total_monthly_impressions: Math.round(total_daily * 30),
    };
  }

  calculateCPM(params: {
    total_monthly_impressions: number;
    commercial_score: number;
    planning_likelihood: number;
    locality_multiplier: number;
  }): {
    base_cpm: number;
    adjusted_cpm: number;
    recommended_monthly_rate: number;
  } {
    // Base CPM for Malta outdoor advertising (€5-€15)
    const base_cpm = 10;
    
    // Adjust for commercial viability (0.5x - 2x)
    const commercialMultiplier = 0.5 + (params.commercial_score / 100) * 1.5;
    
    // Adjust for planning likelihood (0.8x - 1.2x)
    const planningMultiplier = 0.8 + (params.planning_likelihood / 100) * 0.4;
    
    // Locality premium (from localities table)
    const localityMultiplier = params.locality_multiplier || 1.0;
    
    const adjusted_cpm = base_cpm * commercialMultiplier * planningMultiplier * localityMultiplier;
    
    const recommended_monthly_rate = (params.total_monthly_impressions / 1000) * adjusted_cpm;
    
    return {
      base_cpm,
      adjusted_cpm: Math.round(adjusted_cpm * 100) / 100,
      recommended_monthly_rate: Math.round(recommended_monthly_rate),
    };
  }
}
```

### Database Table

```sql
-- Add to stop_viability_scores or create new table
CREATE TABLE IF NOT EXISTS commercial_viability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- Impressions
  bus_passenger_daily_impressions INT,
  vehicular_daily_impressions INT,
  pedestrian_daily_impressions INT,
  total_daily_impressions INT,
  total_monthly_impressions INT,
  
  -- CPM Calculations
  base_cpm DECIMAL(10, 2),
  adjusted_cpm DECIMAL(10, 2),
  recommended_monthly_rate DECIMAL(10, 2),
  
  -- Scoring
  commercial_score INT CHECK (commercial_score BETWEEN 0 AND 100),
  infrastructure_score INT CHECK (infrastructure_score BETWEEN 0 AND 100),
  overall_viability_score INT CHECK (overall_viability_score BETWEEN 0 AND 100),
  
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(stop_id)
);
```

---

## Phase 4: Commercial Context (Week 6-7)

### POI Analysis Service

```typescript
// File: src/services/CommercialContextService.ts

export class CommercialContextService {
  async analyzePOIsAtRadii(stopId: string, lat: number, lng: number) {
    const radii = [50, 100, 300, 500]; // meters
    const results = {};
    
    for (const radius of radii) {
      const pois = await this.fetchPOIsAtRadius(lat, lng, radius);
      results[`r${radius}m`] = this.categorizePOIs(pois);
    }
    
    return results;
  }

  private async fetchPOIsAtRadius(lat: number, lng: number, radius: number) {
    // Use OSM Overpass API or Google Places
    const query = `
      [out:json];
      (
        node["amenity"](around:${radius},${lat},${lng});
        node["shop"](around:${radius},${lat},${lng});
        node["tourism"](around:${radius},${lat},${lng});
      );
      out body;
    `;
    
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query,
    });
    
    return res.json();
  }

  private categorizePOIs(pois: any) {
    return {
      retail: pois.elements.filter(p => p.tags?.shop).length,
      dining: pois.elements.filter(p => p.tags?.amenity === 'restaurant').length,
      accommodation: pois.elements.filter(p => p.tags?.tourism === 'hotel').length,
      // ... more categories
    };
  }
}
```

---

## Implementation Timeline

### Week 1-2: Infrastructure Scoring
- ✅ Create migration
- ✅ Build repository
- ✅ Implement scoring algorithm
- ✅ Create React hooks
- ✅ Add UI to Bus Stop Detail page

### Week 3-4: Google Places Enrichment
- ✅ Create Edge Function
- ✅ Build enrichment service
- ✅ Set up background jobs
- ✅ Test with sample stops
- ✅ Monitor API costs

### Week 5: CPM Calculations
- ✅ Build calculation service
- ✅ Create database tables
- ✅ Implement impression calculations
- ✅ Test Malta-specific algorithms
- ✅ Add UI visualization

### Week 6-7: Commercial Context
- ✅ Build POI analysis service
- ✅ Multi-radius analysis
- ✅ Directional relevance
- ✅ Integration with existing OSM data

### Week 8: Testing & Polish
- ✅ Comprehensive testing
- ✅ Performance optimization
- ✅ Documentation
- ✅ Production deployment

---

## Success Metrics

- ✅ Infrastructure scores for 100% of stops
- ✅ Google Places data for 80%+ of stops
- ✅ CPM calculations accurate within 10%
- ✅ POI analysis complete for all radii
- ✅ API costs under budget (€100/month)
- ✅ No regressions in existing features

---

**Status:** Ready for Implementation  
**Next Action:** Start with Phase 1 (Infrastructure Scoring)
