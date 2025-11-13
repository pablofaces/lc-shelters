/**
 * Complete Bus Stop Impression Calculator
 * Integrates ALL data sources: Passengers, OSM, TomTom, Tourism, Google Places
 */

import type { LocalityTourismData, Month } from '../types/tourism';
import { getCurrentMonth } from '../utils/seasonality';
import { mapLocalityName } from '../utils/locality-mapping';
import { applyTemporalAdjustment, getTemporalContext } from '../utils/temporal-patterns';

/**
 * Bus stop data from database
 */
interface BusStopData {
  id: string;
  street_name: string;
  lat: number;
  lng: number;
  locality: string;
  
  // Passenger data
  annual_passengers?: number;
  
  // OSM enrichment data
  osm_data?: {
    road_name?: string;
    road_type?: string;  // highway, arterial, collector, local, residential
    speed_limit?: number;
    lanes?: number;
    has_sidewalk?: boolean;
    has_lighting?: boolean;
    poi_counts_250m?: Record<string, number>;
    buildings?: {
      total: number;
      residential: number;
      commercial: number;
    };
  };
  
  // TomTom traffic data
  tomtom_data?: {
    avg_daily_vehicles?: number;
    peak_hour_vehicles?: number;
    traffic_density?: 'high' | 'medium' | 'low';
  };
  
  // Google Places data
  google_data?: {
    place_id?: string;
    rating?: number;
    nearby_pois?: number;
  };
}

/**
 * Complete impression breakdown
 */
export interface CompleteImpressionBreakdown {
  total: number;
  
  // By source
  bus_passengers: number;
  vehicular_traffic: number;
  pedestrian_traffic: number;
  catchment_residents: number;
  catchment_tourists: number;
  
  // Metadata
  daily_passengers: number;
  daily_vehicles: number;
  daily_pedestrians: number;
  
  // Data quality
  data_sources_used: string[];
  confidence_score: number;  // 0-1
  
  // Breakdown percentages
  passenger_pct: number;
  vehicular_pct: number;
  pedestrian_pct: number;
  catchment_pct: number;
  
  // Temporal information
  temporal_multipliers?: {
    vehicular: number;
    pedestrian: number;
    passenger: number;
  };
  temporal_context?: {
    isWeekend: boolean;
    isPublicHoliday: boolean;
    timeOfDay: string;
  };
}

/**
 * Road type classifications
 */
const ROAD_CLASSIFICATIONS = {
  // OSM highway types mapped to our categories
  motorway: 'highway',
  trunk: 'highway',
  primary: 'arterial',
  secondary: 'arterial',
  tertiary: 'collector',
  unclassified: 'local',
  residential: 'residential',
  service: 'residential',
};

/**
 * Base traffic volumes by road type (vehicles/day)
 */
const BASE_TRAFFIC_VOLUMES = {
  highway: 50000,
  arterial: 25000,
  collector: 10000,
  local: 3000,
  residential: 500,
};

/**
 * Estimate vehicular traffic from available data
 */
function estimateVehicularTraffic(
  stop: BusStopData,
  locality: LocalityTourismData
): { daily_vehicles: number; impressions: number; confidence: number } {
  
  let dailyVehicles = 0;
  let confidence = 0;
  
  // Priority 1: Use TomTom data if available (highest confidence)
  if (stop.tomtom_data?.avg_daily_vehicles) {
    dailyVehicles = stop.tomtom_data.avg_daily_vehicles;
    confidence = 0.95;
  }
  // Priority 2: Estimate from OSM road data
  else if (stop.osm_data?.road_type) {
    const osmRoadType = stop.osm_data.road_type;
    const roadCategory = ROAD_CLASSIFICATIONS[osmRoadType as keyof typeof ROAD_CLASSIFICATIONS] || 'local';
    
    dailyVehicles = BASE_TRAFFIC_VOLUMES[roadCategory as keyof typeof BASE_TRAFFIC_VOLUMES];
    
    // Adjust by lanes
    if (stop.osm_data.lanes) {
      const laneMultiplier = Math.min(stop.osm_data.lanes / 2, 2.0);
      dailyVehicles *= laneMultiplier;
    }
    
    // Adjust by locality characteristics
    if (locality.locality_type === 'urban_tourist' || locality.locality_type === 'city_center') {
      dailyVehicles *= 1.3;
    }
    
    // Commercial areas (based on POI density)
    const commercialPOIs = (stop.osm_data.poi_counts_250m?.shops || 0) + 
                          (stop.osm_data.poi_counts_250m?.restaurants || 0);
    if (commercialPOIs > 10) {
      dailyVehicles *= 1.2;
    }
    
    confidence = 0.7;
  }
  // Priority 3: Estimate from locality type
  else {
    const localityMultipliers = {
      urban_tourist: 15000,
      city_center: 12000,
      beach_resort: 8000,
      residential: 3000,
    };
    dailyVehicles = localityMultipliers[locality.locality_type];
    confidence = 0.4;
  }
  
  // Calculate impressions
  const occupancyRate = 1.5; // Average people per vehicle
  
  // Visibility factor based on speed
  let visibilityFactor = 0.7;
  if (stop.osm_data?.speed_limit) {
    if (stop.osm_data.speed_limit > 60) visibilityFactor = 0.5;
    else if (stop.osm_data.speed_limit > 40) visibilityFactor = 0.7;
    else visibilityFactor = 0.9;
  }
  
  // Attention factor (percentage who notice ads)
  const attentionFactor = 0.3;
  
  const impressions = Math.round(
    dailyVehicles * occupancyRate * visibilityFactor * attentionFactor
  );
  
  return { daily_vehicles: dailyVehicles, impressions, confidence };
}

/**
 * Estimate pedestrian traffic
 */
function estimatePedestrianTraffic(
  stop: BusStopData,
  locality: LocalityTourismData,
  month: Month
): { daily_pedestrians: number; impressions: number; confidence: number } {
  
  let dailyPedestrians = 0;
  let confidence = 0;
  
  // Base pedestrian traffic from locality type
  const baseTraffic = {
    urban_tourist: 1000,
    city_center: 800,
    beach_resort: 600,
    residential: 100,
  };
  dailyPedestrians = baseTraffic[locality.locality_type];
  
  // Adjust by commercial density (from OSM)
  if (stop.osm_data?.buildings?.commercial) {
    const commercialRatio = stop.osm_data.buildings.commercial / 
                           (stop.osm_data.buildings.total || 1);
    dailyPedestrians *= (1 + commercialRatio);
  }
  
  // Adjust by POI density
  if (stop.osm_data?.poi_counts_250m) {
    const totalPOIs = Object.values(stop.osm_data.poi_counts_250m)
      .reduce((sum, count) => sum + count, 0);
    
    if (totalPOIs > 20) dailyPedestrians *= 1.5;
    else if (totalPOIs > 10) dailyPedestrians *= 1.2;
  }
  
  // Tourist multiplier
  const touristRatio = locality.monthly_tourists[month] / locality.population;
  dailyPedestrians *= (1 + touristRatio * 0.5);
  
  // Sidewalk bonus
  if (stop.osm_data?.has_sidewalk) {
    dailyPedestrians *= 1.2;
  }
  
  confidence = stop.osm_data ? 0.6 : 0.3;
  
  // Visibility for pedestrians (higher than vehicles)
  const visibilityFactor = 0.7;
  const impressions = Math.round(dailyPedestrians * visibilityFactor);
  
  return { daily_pedestrians: Math.round(dailyPedestrians), impressions, confidence };
}

/**
 * Calculate passenger impressions
 */
function calculatePassengerImpressions(
  stop: BusStopData
): { daily_passengers: number; impressions: number; confidence: number } {
  
  if (!stop.annual_passengers) {
    return { daily_passengers: 0, impressions: 0, confidence: 0 };
  }
  
  const dailyPassengers = stop.annual_passengers / 365;
  
  // Views per passenger (waiting + boarding)
  const viewsPerPassenger = 2;
  
  // Attention factor (people waiting notice ads more)
  const attentionFactor = 0.8;
  
  const impressions = Math.round(
    dailyPassengers * viewsPerPassenger * attentionFactor
  );
  
  return { 
    daily_passengers: Math.round(dailyPassengers), 
    impressions, 
    confidence: 1.0  // Passenger data is most reliable
  };
}

/**
 * Calculate catchment area impressions
 */
function calculateCatchmentImpressions(
  stop: BusStopData,
  locality: LocalityTourismData,
  month: Month,
  radius: number = 500
): { residents: number; tourists: number; confidence: number } {
  
  // Estimate catchment as percentage of locality
  // This is simplified - ideally would use GIS
  let catchmentRatio = 0.1; // Default 10%
  
  // Adjust based on locality size
  if (locality.population < 5000) catchmentRatio = 0.2;
  else if (locality.population > 20000) catchmentRatio = 0.05;
  
  const catchmentPopulation = locality.population * catchmentRatio;
  const catchmentTourists = locality.monthly_tourists[month] * catchmentRatio;
  
  // Daily exposure rates
  const residentExposureRate = 0.05;  // 5% pass by daily
  const touristExposureRate = 0.12;   // 12% (higher mobility)
  
  // Visibility
  const visibilityFactor = 0.6;
  
  const residents = Math.round(
    catchmentPopulation * residentExposureRate * visibilityFactor
  );
  const tourists = Math.round(
    catchmentTourists * touristExposureRate * visibilityFactor
  );
  
  return { residents, tourists, confidence: 0.5 };
}

/**
 * Get mapped locality name for NSO data lookup
 */
export function getMappedLocalityName(stop: BusStopData): string {
  return mapLocalityName(stop.locality);
}

/**
 * Calculate complete stop impressions
 */
export function calculateCompleteStopImpressions(
  stop: BusStopData,
  locality: LocalityTourismData,
  month?: Month
): CompleteImpressionBreakdown {
  
  const calculationMonth = month || getCurrentMonth();
  
  // Calculate each component
  const passengers = calculatePassengerImpressions(stop);
  const vehicular = estimateVehicularTraffic(stop, locality);
  const pedestrian = estimatePedestrianTraffic(stop, locality, calculationMonth);
  const catchment = calculateCatchmentImpressions(stop, locality, calculationMonth);
  
  // Total impressions
  const total = 
    passengers.impressions +
    vehicular.impressions +
    pedestrian.impressions +
    catchment.residents +
    catchment.tourists;
  
  // Track data sources used
  const data_sources_used: string[] = ['locality_data'];
  if (stop.annual_passengers) data_sources_used.push('passenger_data');
  if (stop.osm_data) data_sources_used.push('osm');
  if (stop.tomtom_data) data_sources_used.push('tomtom');
  if (stop.google_data) data_sources_used.push('google_places');
  
  // Calculate overall confidence score
  const weights = {
    passengers: 0.3,
    vehicular: 0.4,
    pedestrian: 0.2,
    catchment: 0.1,
  };
  
  const confidence_score = 
    passengers.confidence * weights.passengers +
    vehicular.confidence * weights.vehicular +
    pedestrian.confidence * weights.pedestrian +
    catchment.confidence * weights.catchment;
  
  // Apply temporal adjustments
  const baseImpressions = {
    vehicular: vehicular.impressions,
    pedestrian: pedestrian.impressions,
    passenger: passengers.impressions
  };
  
  const temporalAdjustment = applyTemporalAdjustment(baseImpressions);
  const temporalContext = getTemporalContext(new Date());
  
  // Use temporally adjusted values
  const adjusted_total = 
    temporalAdjustment.passenger +
    temporalAdjustment.vehicular +
    temporalAdjustment.pedestrian +
    catchment.residents +
    catchment.tourists;
  
  // Recalculate percentages with adjusted values
  const adjusted_passenger_pct = (temporalAdjustment.passenger / adjusted_total) * 100;
  const adjusted_vehicular_pct = (temporalAdjustment.vehicular / adjusted_total) * 100;
  const adjusted_pedestrian_pct = (temporalAdjustment.pedestrian / adjusted_total) * 100;
  const adjusted_catchment_pct = ((catchment.residents + catchment.tourists) / adjusted_total) * 100;

  return {
    total: adjusted_total,
    bus_passengers: temporalAdjustment.passenger,
    vehicular_traffic: temporalAdjustment.vehicular,
    pedestrian_traffic: temporalAdjustment.pedestrian,
    catchment_residents: catchment.residents,
    catchment_tourists: catchment.tourists,
    daily_passengers: passengers.daily_passengers,
    daily_vehicles: vehicular.daily_vehicles,
    daily_pedestrians: pedestrian.daily_pedestrians,
    data_sources_used,
    confidence_score,
    passenger_pct: adjusted_passenger_pct,
    vehicular_pct: adjusted_vehicular_pct,
    pedestrian_pct: adjusted_pedestrian_pct,
    catchment_pct: adjusted_catchment_pct,
    temporal_multipliers: temporalAdjustment.multipliers,
    temporal_context: {
      isWeekend: temporalContext.isWeekend,
      isPublicHoliday: temporalContext.isPublicHoliday,
      timeOfDay: temporalContext.timeOfDay
    }
  };
}

/**
 * Validate impressions against passenger data
 */
export function validateImpressions(
  impressions: number,
  dailyPassengers: number
): {
  valid: boolean;
  ratio: number;
  warning?: string;
} {
  if (dailyPassengers === 0) {
    return { valid: true, ratio: 0 };
  }
  
  const ratio = impressions / dailyPassengers;
  
  // Realistic range: 10-50x daily passengers
  // (Most impressions come from vehicular traffic)
  if (ratio < 10) {
    return {
      valid: false,
      ratio,
      warning: 'Impressions too low compared to passengers'
    };
  }
  
  if (ratio > 1000) {
    return {
      valid: false,
      ratio,
      warning: 'Impressions unrealistically high compared to passengers'
    };
  }
  
  return { valid: true, ratio };
}

/**
 * Get data quality report
 */
export function getDataQualityReport(stop: BusStopData): {
  overall_quality: 'excellent' | 'good' | 'fair' | 'poor';
  available_data: string[];
  missing_data: string[];
  recommendations: string[];
} {
  const available: string[] = [];
  const missing: string[] = [];
  const recommendations: string[] = [];
  
  // Check each data source
  if (stop.annual_passengers) {
    available.push('Passenger data');
  } else {
    missing.push('Passenger data');
    recommendations.push('Add passenger count data for more accurate calculations');
  }
  
  if (stop.osm_data) {
    available.push('OSM road data');
    if (!stop.osm_data.lanes) {
      recommendations.push('OSM data missing lane count - consider manual verification');
    }
  } else {
    missing.push('OSM enrichment');
    recommendations.push('Run OSM enrichment to get road and POI data');
  }
  
  if (stop.tomtom_data) {
    available.push('TomTom traffic data');
  } else {
    missing.push('TomTom traffic data');
    recommendations.push('Consider TomTom traffic analysis for precise vehicle counts');
  }
  
  if (stop.google_data) {
    available.push('Google Places data');
  } else {
    missing.push('Google Places data');
  }
  
  // Determine overall quality
  let overall_quality: 'excellent' | 'good' | 'fair' | 'poor';
  if (available.length >= 3) overall_quality = 'excellent';
  else if (available.length === 2) overall_quality = 'good';
  else if (available.length === 1) overall_quality = 'fair';
  else overall_quality = 'poor';
  
  return {
    overall_quality,
    available_data: available,
    missing_data: missing,
    recommendations
  };
}
