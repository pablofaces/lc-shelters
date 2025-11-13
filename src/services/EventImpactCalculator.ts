/**
 * Event Impact Calculator
 * Calculates the impact of events on bus stop impressions
 */

import type { Event, EventStopImpact } from '@/domain/entities/events';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

interface BusStop {
  id: string;
  street_name: string;
  locality: string;
  lat: number;
  lng: number;
}

interface ImpactCalculationResult {
  total_stops_affected: number;
  impacts_created: number;
  average_impact_score: number;
  max_impact_score: number;
  impacts: Partial<EventStopImpact>[];
}

export class EventImpactCalculator {
  
  /**
   * Calculate impacts for a single event on all bus stops
   */
  async calculateEventImpacts(eventId: string): Promise<ImpactCalculationResult> {
    console.log(`🎯 Calculating impacts for event: ${eventId}`);
    
    // Get event details
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .single();
    
    if (eventError || !event) {
      throw new Error(`Event not found: ${eventId}`);
    }
    
    if (!event.lat || !event.lng) {
      throw new Error('Event must have coordinates to calculate impacts');
    }
    
    console.log(`📍 Event: ${event.name} at ${event.locality}`);
    console.log(`   Radius: ${event.impact_radius_meters}m, Multiplier: ${event.impact_multiplier}x`);
    
    // Get all bus stops within maximum possible radius
    const { data: busStops, error: stopsError } = await supabase
      .from('bus_stop_refs')
      .select('id, street_name, locality, lat, lng')
      .not('lat', 'is', null)
      .not('lng', 'is', null);
    
    if (stopsError || !busStops) {
      throw new Error('Failed to fetch bus stops');
    }
    
    console.log(`📊 Checking ${busStops.length} bus stops...`);
    
    // Calculate impact for each stop
    const impacts: Partial<EventStopImpact>[] = [];
    let stopsAffected = 0;
    
    for (const stop of busStops) {
      const impact = this.calculateSingleImpact(event, stop);
      
      if (impact) {
        impacts.push(impact);
        stopsAffected++;
      }
    }
    
    console.log(`✅ ${stopsAffected} stops affected`);
    
    // Save impacts to database
    if (impacts.length > 0) {
      // Delete existing impacts for this event
      await supabase
        .from('event_stop_impacts')
        .delete()
        .eq('event_id', eventId);
      
      // Insert new impacts
      const { error: insertError } = await supabase
        .from('event_stop_impacts')
        .insert(impacts.map(i => ({
          event_id: i.event_id,
          bus_stop_id: i.bus_stop_id,
          distance_meters: i.distance_meters,
          impact_score: i.impact_score,
          impression_boost_pct: i.impression_boost_pct,
          calculation_method: i.calculation_method,
          distance_decay_factor: i.distance_decay_factor,
          attendance_factor: i.attendance_factor,
          category_multiplier: i.category_multiplier,
          is_active: true
        })));
      
      if (insertError) {
        console.error('❌ Error saving impacts:', insertError);
        throw new Error(`Failed to save impacts: ${insertError.message}`);
      }
      
      console.log(`💾 Saved ${impacts.length} impacts to database`);
    }
    
    // Calculate statistics
    const avgImpact = impacts.reduce((sum, i) => sum + i.impact_score, 0) / impacts.length;
    const maxImpact = Math.max(...impacts.map(i => i.impact_score));
    
    return {
      total_stops_affected: stopsAffected,
      impacts_created: impacts.length,
      average_impact_score: avgImpact,
      max_impact_score: maxImpact,
      impacts
    };
  }
  
  /**
   * Calculate impact for a single event-stop pair
   */
  private calculateSingleImpact(
    event: Event,
    stop: BusStop
  ): Partial<EventStopImpact> | null {
    
    // 1. Calculate distance
    const distance = this.calculateDistance(
      event.lat!,
      event.lng!,
      stop.lat,
      stop.lng
    );
    
    // 2. Check if within impact radius
    if (distance > event.impact_radius_meters) {
      return null; // No impact
    }
    
    // 3. Calculate distance decay (linear)
    // Closer = higher impact, at edge = minimal impact
    const distanceDecay = 1 - (distance / event.impact_radius_meters);
    
    // 4. Calculate attendance factor
    // More attendees = higher impact
    const attendanceFactor = event.expected_attendance
      ? Math.min(Math.log10(event.expected_attendance) / 5, 1.0) // Cap at 1.0
      : 0.5; // Default if no attendance data
    
    // 5. Get category multiplier (from event or default)
    const categoryMultiplier = event.impact_multiplier || 1.5;
    
    // 6. Calculate base impact score
    // Formula: base_multiplier × distance_decay × attendance_factor × category_multiplier
    const baseImpact = 1.0; // Start at 1.0 (no change)
    const impactScore = baseImpact + (
      (categoryMultiplier - 1.0) * distanceDecay * attendanceFactor
    );
    
    // 7. Convert to percentage boost
    const impressionBoostPct = Math.round((impactScore - 1.0) * 100);
    
    // Only create impact if there's a meaningful boost (>5%)
    if (impressionBoostPct < 5) {
      return null;
    }
    
    return {
      event_id: event.id,
      bus_stop_id: stop.id,
      distance_meters: Math.round(distance * 100) / 100,
      impact_score: Math.round(impactScore * 100) / 100,
      impression_boost_pct: impressionBoostPct,
      calculation_method: 'distance_decay',
      distance_decay_factor: Math.round(distanceDecay * 1000) / 1000,
      attendance_factor: Math.round(attendanceFactor * 1000) / 1000,
      category_multiplier: categoryMultiplier,
      calculated_at: new Date().toISOString(),
      is_active: true
    } as Partial<EventStopImpact>;
  }
  
  /**
   * Calculate distance between two points using Haversine formula
   * Returns distance in meters
   */
  private calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const R = 6371000; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lng2 - lng1) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  }
  
  /**
   * Calculate impacts for all approved events
   */
  async calculateAllEventImpacts(): Promise<{
    total_events: number;
    successful: number;
    failed: number;
    results: Array<{ event_id: string; event_name: string; stops_affected: number; error?: string }>;
  }> {
    console.log('🎯 Calculating impacts for all approved events...\n');
    
    // Get all approved events
    const { data: events, error } = await supabase
      .from('events')
      .select('id, name')
      .eq('status', 'approved')
      .not('lat', 'is', null)
      .not('lng', 'is', null);
    
    if (error || !events) {
      throw new Error('Failed to fetch events');
    }
    
    console.log(`📊 Found ${events.length} approved events with coordinates\n`);
    
    const results = [];
    let successful = 0;
    let failed = 0;
    
    for (const event of events) {
      try {
        console.log(`\n📍 Processing: ${event.name}`);
        const result = await this.calculateEventImpacts(event.id);
        
        results.push({
          event_id: event.id,
          event_name: event.name,
          stops_affected: result.total_stops_affected
        });
        
        successful++;
        console.log(`✅ Success: ${result.total_stops_affected} stops affected`);
        
      } catch (error: any) {
        results.push({
          event_id: event.id,
          event_name: event.name,
          stops_affected: 0,
          error: error.message
        });
        
        failed++;
        console.error(`❌ Failed: ${error.message}`);
      }
    }
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📊 BATCH CALCULATION COMPLETE`);
    console.log(`${'='.repeat(60)}`);
    console.log(`Total events: ${events.length}`);
    console.log(`Successful: ${successful}`);
    console.log(`Failed: ${failed}`);
    console.log(`${'='.repeat(60)}\n`);
    
    return {
      total_events: events.length,
      successful,
      failed,
      results
    };
  }
  
  /**
   * Get active events affecting a specific bus stop
   */
  async getEventsForStop(
    busStopId: string,
    date: Date = new Date()
  ): Promise<Array<{ event: Event; impact: EventStopImpact }>> {
    const dateStr = date.toISOString().split('T')[0];
    
    const { data, error } = await supabase
      .from('event_stop_impacts')
      .select(`
        *,
        event:events(*)
      `)
      .eq('bus_stop_id', busStopId)
      .eq('is_active', true)
      .gte('event.end_date', dateStr)
      .lte('event.start_date', dateStr)
      .eq('event.status', 'approved')
      .order('impact_score', { ascending: false });
    
    if (error) {
      console.error('Error fetching events for stop:', error);
      return [];
    }
    
    return (data || []).map(item => ({
      event: item.event,
      impact: item
    }));
  }
  
  /**
   * Get total event boost for a bus stop on a specific date
   */
  async getTotalEventBoost(
    busStopId: string,
    date: Date = new Date()
  ): Promise<number> {
    const events = await this.getEventsForStop(busStopId, date);
    
    if (events.length === 0) {
      return 0;
    }
    
    // Use the highest impact (don't stack multiple events)
    // Or use average if you prefer
    const maxBoost = Math.max(...events.map(e => e.impact.impression_boost_pct));
    
    return maxBoost;
  }
}

// Export singleton instance
export const eventImpactCalculator = new EventImpactCalculator();
