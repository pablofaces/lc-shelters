/**
 * Events System - Type Definitions
 * Created: November 12, 2025
 */

// =====================================================
// EVENT CATEGORY
// =====================================================

export interface EventCategory {
  id: string;
  name: string;
  display_name: string;
  icon?: string;
  color?: string;
  default_impact_multiplier: number;
  default_radius_meters: number;
  description?: string;
  created_at: string;
  updated_at: string;
}

export type EventCategoryName =
  | 'festival'
  | 'concert'
  | 'sports'
  | 'religious'
  | 'cultural'
  | 'market'
  | 'parade'
  | 'fireworks'
  | 'conference'
  | 'exhibition';

// =====================================================
// EVENT
// =====================================================

export interface Event {
  id: string;
  
  // Basic Info
  name: string;
  description?: string;
  event_type: string;
  category?: EventCategoryName;
  
  // Location
  locality?: string;
  venue_name?: string;
  venue_address?: string;
  lat?: number;
  lng?: number;
  
  // Timing
  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  is_multi_day: boolean;
  is_recurring: boolean;
  recurrence_pattern?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  
  // Attendance
  expected_attendance?: number;
  actual_attendance?: number;
  attendance_source?: 'estimated' | 'ticket_sales' | 'historical' | 'official';
  attendance_confidence?: number; // 0.00 to 1.00
  
  // Impact Parameters
  impact_radius_meters: number;
  impact_multiplier: number;
  peak_hours?: PeakHour[];
  
  // Source
  source: 'manual' | 'visitmalta' | 'showshappening' | 'entertainment' | 'facebook';
  source_url?: string;
  source_id?: string;
  last_scraped_at?: string;
  
  // Status & Verification
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed';
  verified: boolean;
  verified_by?: string;
  verified_at?: string;
  rejection_reason?: string;
  
  // Additional Data
  tags?: string[];
  images?: EventImage[];
  ticket_url?: string;
  ticket_price_range?: string;
  organizer?: string;
  contact_email?: string;
  contact_phone?: string;
  website_url?: string;
  social_media?: SocialMedia;
  
  // SEO & Marketing
  seo_keywords?: string[];
  target_audience?: string;
  accessibility_info?: string;
  
  // Audit
  created_at: string;
  updated_at: string;
  created_by?: string;
}

export interface PeakHour {
  start: string; // HH:MM format
  end: string;
  multiplier: number;
}

export interface EventImage {
  url: string;
  caption?: string;
  source?: string;
}

export interface SocialMedia {
  facebook?: string;
  instagram?: string;
  twitter?: string;
}

// =====================================================
// EVENT STOP IMPACT
// =====================================================

export interface EventStopImpact {
  id: string;
  event_id: string;
  bus_stop_id: string;
  
  // Impact Calculation
  distance_meters: number;
  impact_score: number; // Multiplier
  impression_boost_pct: number; // Percentage
  
  // Time-based Impact
  affected_dates?: string[];
  peak_hours?: PeakHour[];
  hourly_multipliers?: Record<number, number>; // hour -> multiplier
  
  // Calculation Details
  calculation_method: string;
  distance_decay_factor?: number;
  attendance_factor?: number;
  category_multiplier?: number;
  
  // Metadata
  calculated_at: string;
  is_active: boolean;
  
  // Audit
  created_at: string;
  updated_at: string;
}

// =====================================================
// EVENT SCRAPING LOG
// =====================================================

export interface EventScrapingLog {
  id: string;
  source: string;
  scrape_started_at: string;
  scrape_completed_at?: string;
  status: 'running' | 'completed' | 'failed';
  
  events_found: number;
  events_new: number;
  events_updated: number;
  events_skipped: number;
  
  error_message?: string;
  error_details?: any;
  
  created_at: string;
}

// =====================================================
// CSV IMPORT
// =====================================================

export interface CSVEventRow {
  Name: string;
  Description?: string;
  Type: string;
  Category: string;
  Locality: string;
  Venue?: string;
  'Start Date': string;
  'End Date': string;
  'Start Time'?: string;
  'End Time'?: string;
  'Expected Attendance'?: string;
  'Impact Radius'?: string;
  'Impact Multiplier'?: string;
  Source: string;
  'Ticket URL'?: string;
  'Website URL'?: string;
  Organizer?: string;
  Tags?: string; // Comma-separated
}

export interface EventImportResult {
  success: boolean;
  total_rows: number;
  imported: number;
  skipped: number;
  errors: EventImportError[];
  events: Event[];
}

export interface EventImportError {
  row: number;
  field?: string;
  message: string;
  data?: any;
}

// =====================================================
// EVENT FILTERS
// =====================================================

export interface EventFilters {
  category?: EventCategoryName;
  locality?: string;
  start_date?: string;
  end_date?: string;
  status?: Event['status'];
  source?: Event['source'];
  min_attendance?: number;
  search?: string;
}

// =====================================================
// EVENT WITH IMPACTS
// =====================================================

export interface EventWithImpacts extends Event {
  impacts?: EventStopImpact[];
  affected_stops_count?: number;
  total_impression_boost?: number;
}

// =====================================================
// BUS STOP WITH EVENTS
// =====================================================

export interface BusStopWithEvents {
  id: string;
  street_name: string;
  locality: string;
  active_events?: EventWithImpact[];
  total_event_boost_pct?: number;
  highest_impact_event?: EventWithImpact;
}

export interface EventWithImpact {
  event: Event;
  impact: EventStopImpact;
}

// =====================================================
// EVENT CALENDAR
// =====================================================

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  category: EventCategoryName;
  color: string;
  extendedProps: {
    event: Event;
    affected_stops?: number;
    total_boost?: number;
  };
}

// =====================================================
// EVENT STATISTICS
// =====================================================

export interface EventStatistics {
  total_events: number;
  approved_events: number;
  pending_events: number;
  upcoming_events: number;
  active_events: number;
  
  by_category: Record<EventCategoryName, number>;
  by_locality: Record<string, number>;
  by_source: Record<string, number>;
  
  total_expected_attendance: number;
  avg_impact_multiplier: number;
  
  top_events_by_attendance: Event[];
  top_events_by_impact: EventWithImpacts[];
}

// All types are exported inline above
