/**
 * Tourism Data Types
 * Types for tourism-enhanced calculations
 */

export type LocalityType = 'beach_resort' | 'urban_tourist' | 'city_center' | 'residential';

export type Month = 
  | 'january' | 'february' | 'march' | 'april' 
  | 'may' | 'june' | 'july' | 'august' 
  | 'september' | 'october' | 'november' | 'december';

export interface MonthlyTourists {
  january: number;
  february: number;
  march: number;
  april: number;
  may: number;
  june: number;
  july: number;
  august: number;
  september: number;
  october: number;
  november: number;
  december: number;
}

export interface SeasonalIndices {
  january: number;
  february: number;
  march: number;
  april: number;
  may: number;
  june: number;
  july: number;
  august: number;
  september: number;
  october: number;
  november: number;
  december: number;
}

export interface LocalityTourismData {
  id: string;
  locality: string;
  
  // Demographics
  population: number;
  households: number;
  
  // Age distribution
  age_0_14_pct: number;
  age_15_24_pct: number;
  age_25_44_pct: number;
  age_45_64_pct: number;
  age_65_plus_pct: number;
  
  // Nationality
  maltese_pct: number;
  foreign_pct: number;
  
  // Gender
  male_pct: number;
  female_pct: number;
  
  // Tourism
  locality_type: LocalityType;
  airbnb_capacity: number;
  hotel_capacity: number;
  total_tourist_capacity: number;
  annual_avg_tourists: number;
  peak_month: string;
  low_month: string;
  monthly_tourists: MonthlyTourists;
  seasonal_indices: SeasonalIndices;
}

export interface ImpressionBreakdown {
  total: number;
  residents: number;
  tourists: number;
  demographic_multiplier: number;
  seasonal_index: number;
  month: Month;
}

export interface CPMBreakdown {
  cpm: number;
  base_rate: number;
  tourist_multiplier: number;
  seasonal_multiplier: number;
  demographic_multiplier: number;
  locality_type_multiplier: number;
}

export interface TourismImpact {
  locality: string;
  month: Month;
  impressions: ImpressionBreakdown;
  cpm: CPMBreakdown;
  revenue_potential: number;
}
