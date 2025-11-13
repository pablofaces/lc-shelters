/**
 * Data Reconciliation Service
 * Implements conflict resolution between OSM and Google Places data
 * Following the strategy defined in DATA_RECONCILIATION_STRATEGY.md
 */

export interface OSMPOIData {
  poi_counts_100m?: {
    restaurants?: number;
    cafes?: number;
    bars?: number;
    shops?: number;
    hotels?: number;
    entertainment?: number;
    services?: number;
    transit?: number;
  };
  poi_counts_50m?: any;
  poi_counts_250m?: any;
  poi_counts_500m?: any;
}

export interface GooglePOIData {
  restaurants?: number;
  cafes?: number;
  bars?: number;
  retail?: number;
  hotels?: number;
  entertainment?: number;
  services?: number;
  transit?: number;
  total?: number;
}

export interface ReconciledPOIData {
  restaurants: number;
  cafes: number;
  bars: number;
  retail: number;
  hotels: number;
  entertainment: number;
  services: number;
  transit: number;
  total: number;
  sources: {
    osm: boolean;
    google: boolean;
  };
  discrepancy: number;
  confidence: 'high' | 'medium' | 'low';
  notes?: string;
}

export class DataReconciliationService {
  
  /**
   * Reconcile POI counts from OSM and Google Places
   * Rule: Use weighted average (70% OSM, 30% Google) when both exist
   * OSM is weighted higher as it's comprehensive (no API limits)
   * Google is weighted lower but provides quality signal (curated, top 20)
   * Flag discrepancies > 50%
   */
  static reconcilePOICounts(
    osmData: OSMPOIData | null,
    googleData: GooglePOIData | null
  ): ReconciledPOIData {
    
    // Extract 100m POI counts from OSM (matching Google's radius)
    const osm = osmData?.poi_counts_100m || {};
    const google = googleData || {};
    
    // Check which sources we have
    const hasOSM = !!osmData?.poi_counts_100m;
    const hasGoogle = !!googleData;
    
    // Reconciliation logic
    const reconciled = {
      restaurants: this.reconcileValue(osm.restaurants, google.restaurants, hasOSM, hasGoogle),
      cafes: this.reconcileValue(osm.cafes, google.cafes, hasOSM, hasGoogle),
      bars: this.reconcileValue(osm.bars, google.bars, hasOSM, hasGoogle),
      retail: this.reconcileValue(osm.shops, google.retail, hasOSM, hasGoogle), // OSM uses 'shops', Google uses 'retail'
      hotels: this.reconcileValue(osm.hotels, google.hotels, hasOSM, hasGoogle),
      schools: this.reconcileValue(osm.schools, google.schools, hasOSM, hasGoogle),
      offices: this.reconcileValue(osm.offices, google.offices, hasOSM, hasGoogle),
      banks: this.reconcileValue(osm.banks, google.banks, hasOSM, hasGoogle),
      healthcare: this.reconcileValue(osm.healthcare, google.healthcare, hasOSM, hasGoogle),
      parking: this.reconcileValue(osm.parking, google.parking, hasOSM, hasGoogle),
      entertainment: this.reconcileValue(osm.entertainment, google.entertainment, hasOSM, hasGoogle),
      services: this.reconcileValue(osm.services, google.services, hasOSM, hasGoogle),
      transit: this.reconcileValue(osm.transit, google.transit, hasOSM, hasGoogle),
      total: 0
    };
    
    // Calculate total
    reconciled.total = Object.values(reconciled).reduce((sum, val) => sum + val, 0);
    
    // Calculate discrepancy
    const discrepancy = this.calculatePOIDiscrepancy(osm, google);
    
    // Assign confidence based on discrepancy
    let confidence: 'high' | 'medium' | 'low';
    if (discrepancy < 0.2) {
      confidence = 'high'; // Less than 20% difference
    } else if (discrepancy < 0.5) {
      confidence = 'medium'; // 20-50% difference
    } else {
      confidence = 'low'; // More than 50% difference
    }
    
    // Track which sources we have
    const sources = {
      osm: !!osmData?.poi_counts_100m,
      google: !!googleData
    };
    
    // Add notes for significant discrepancies
    let notes: string | undefined;
    if (discrepancy > 0.5 && sources.osm && sources.google) {
      notes = `Large discrepancy detected (${Math.round(discrepancy * 100)}%). Reconciled using weighted average (70% OSM, 30% Google). OSM provides comprehensive data, Google provides curated top 20.`;
    } else if (sources.osm && sources.google) {
      notes = 'Reconciled using weighted average (70% OSM comprehensive data, 30% Google curated data).';
    } else if (!sources.osm && !sources.google) {
      notes = 'No POI data available from either source.';
    } else if (!sources.osm) {
      notes = 'Using Google Places data only (OSM not available).';
    } else if (!sources.google) {
      notes = 'Using OSM data only (Google Places not available).';
    }
    
    return {
      ...reconciled,
      sources,
      discrepancy,
      confidence,
      notes
    };
  }
  
  /**
   * Reconcile a single POI value using weighted average
   * 70% OSM (comprehensive, no limits) + 30% Google (curated, quality signal)
   */
  private static reconcileValue(
    osmValue: number | undefined,
    googleValue: number | undefined,
    hasOSM: boolean,
    hasGoogle: boolean
  ): number {
    const osm = osmValue || 0;
    const google = googleValue || 0;
    
    // If we have both sources, use weighted average
    if (hasOSM && hasGoogle && (osm > 0 || google > 0)) {
      return Math.round(osm * 0.7 + google * 0.3);
    }
    
    // If we only have one source, use it
    return osm || google;
  }
  
  /**
   * Calculate discrepancy between OSM and Google POI counts
   * Returns a value between 0 (perfect agreement) and 1 (complete disagreement)
   */
  private static calculatePOIDiscrepancy(
    osm: any,
    google: any
  ): number {
    // If we don't have both sources, return 0 (no discrepancy to measure)
    if (!osm || !google) {
      return 0;
    }
    
    const categories = ['restaurants', 'cafes', 'bars', 'hotels', 'entertainment', 'services', 'transit'];
    let totalDifference = 0;
    let totalMax = 0;
    let categoriesCompared = 0;
    
    for (const category of categories) {
      const osmValue = osm[category] || osm.shops || 0; // Handle 'shops' vs 'retail'
      const googleValue = google[category] || google.retail || 0;
      
      // Only compare if at least one source has data for this category
      if (osmValue > 0 || googleValue > 0) {
        const maxValue = Math.max(osmValue, googleValue);
        const difference = Math.abs(osmValue - googleValue);
        
        totalDifference += difference;
        totalMax += maxValue;
        categoriesCompared++;
      }
    }
    
    // If no categories to compare, return 0
    if (categoriesCompared === 0 || totalMax === 0) {
      return 0;
    }
    
    // Return average discrepancy as a percentage
    return totalDifference / totalMax;
  }
  
  /**
   * Reconcile coordinates
   * Rule: Google Places > Database > OSM
   */
  static reconcileCoordinates(
    dbLat: number | null,
    dbLng: number | null,
    osmLat: number | null,
    osmLng: number | null,
    googleLat: number | null,
    googleLng: number | null
  ): {
    lat: number;
    lng: number;
    source: 'google' | 'database' | 'osm';
    accuracy: 'high' | 'medium' | 'low';
  } {
    
    // Priority: Google > Database > OSM
    if (googleLat && googleLng) {
      return {
        lat: googleLat,
        lng: googleLng,
        source: 'google',
        accuracy: 'high' // Google uses professional GPS surveying
      };
    }
    
    if (dbLat && dbLng) {
      return {
        lat: dbLat,
        lng: dbLng,
        source: 'database',
        accuracy: 'medium'
      };
    }
    
    if (osmLat && osmLng) {
      return {
        lat: osmLat,
        lng: osmLng,
        source: 'osm',
        accuracy: 'low' // OSM can be less accurate
      };
    }
    
    // Fallback (should never happen)
    throw new Error('No coordinates available from any source');
  }
  
  /**
   * Calculate overall data confidence score
   * Based on agreement between multiple sources
   */
  static calculateOverallConfidence(
    hasOSM: boolean,
    hasGoogle: boolean,
    hasPassenger: boolean,
    poiDiscrepancy: number
  ): {
    score: number; // 0-100
    level: 'high' | 'medium' | 'low';
    sources: number; // Number of data sources
  } {
    
    // Count data sources
    const sources = [hasOSM, hasGoogle, hasPassenger].filter(Boolean).length;
    
    // Base score on number of sources
    let score = sources * 25; // 25 points per source
    
    // Bonus for having multiple sources
    if (sources >= 2) {
      score += 10;
    }
    if (sources === 3) {
      score += 15;
    }
    
    // Penalty for high POI discrepancy (if we have both OSM and Google)
    if (hasOSM && hasGoogle) {
      const discrepancyPenalty = poiDiscrepancy * 30; // Up to 30 point penalty
      score -= discrepancyPenalty;
    }
    
    // Ensure score is between 0-100
    score = Math.max(0, Math.min(100, score));
    
    // Determine level
    let level: 'high' | 'medium' | 'low';
    if (score >= 75) {
      level = 'high';
    } else if (score >= 50) {
      level = 'medium';
    } else {
      level = 'low';
    }
    
    return { score, level, sources };
  }
}
