/**
 * Event Deduplication Service
 * Prevents duplicate events from multiple scrapers
 */

import { createClient } from '@supabase/supabase-js';
import type { Event } from '@/domain/entities/events';

// Lazy initialization to support both Vite and Node.js environments
let supabase: any = null;

function getSupabaseClient() {
  if (!supabase) {
    const supabaseUrl = typeof import.meta !== 'undefined' && import.meta.env 
      ? import.meta.env.VITE_SUPABASE_URL 
      : process.env.VITE_SUPABASE_URL;
    const supabaseKey = typeof import.meta !== 'undefined' && import.meta.env 
      ? import.meta.env.VITE_SUPABASE_ANON_KEY 
      : process.env.VITE_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase URL and key must be set in environment variables');
    }
    
    supabase = createClient(supabaseUrl, supabaseKey);
  }
  return supabase;
}

interface DuplicateCheckResult {
  isDuplicate: boolean;
  existingEvent?: Event;
  matchScore: number;
  matchReasons: string[];
}

export class EventDeduplicationService {
  
  /**
   * Check if an event is a duplicate
   * Uses multiple matching strategies
   */
  async checkDuplicate(
    newEvent: Partial<Event>
  ): Promise<DuplicateCheckResult> {
    
    // Strategy 1: Check source_id (exact match from same source)
    if (newEvent.source && newEvent.source_id) {
      const exactMatch = await this.checkSourceId(newEvent.source, newEvent.source_id);
      if (exactMatch) {
        return {
          isDuplicate: true,
          existingEvent: exactMatch,
          matchScore: 1.0,
          matchReasons: ['Exact source ID match']
        };
      }
    }
    
    // Strategy 2: Check similar events (fuzzy matching)
    const similarEvents = await this.findSimilarEvents(newEvent);
    
    if (similarEvents.length > 0) {
      // Score each similar event
      const scoredEvents = similarEvents.map(event => ({
        event,
        score: this.calculateSimilarityScore(newEvent, event),
        reasons: this.getMatchReasons(newEvent, event)
      }));
      
      // Sort by score
      scoredEvents.sort((a, b) => b.score - a.score);
      
      const bestMatch = scoredEvents[0];
      
      // Consider it a duplicate if score > 0.8
      if (bestMatch.score > 0.8) {
        return {
          isDuplicate: true,
          existingEvent: bestMatch.event,
          matchScore: bestMatch.score,
          matchReasons: bestMatch.reasons
        };
      }
    }
    
    return {
      isDuplicate: false,
      matchScore: 0,
      matchReasons: []
    };
  }
  
  /**
   * Check for exact source ID match
   */
  private async checkSourceId(
    source: string,
    sourceId: string
  ): Promise<Event | null> {
    const { data } = await getSupabaseClient()
      .from('events')
      .select('*')
      .eq('source', source)
      .eq('source_id', sourceId)
      .single();
    
    return data;
  }
  
  /**
   * Find potentially similar events
   * Uses date range and locality to narrow search
   */
  private async findSimilarEvents(
    newEvent: Partial<Event>
  ): Promise<Event[]> {
    if (!newEvent.start_date || !newEvent.locality) {
      return [];
    }
    
    // Search for events in same locality within ±7 days
    const startDate = new Date(newEvent.start_date);
    const searchStart = new Date(startDate);
    searchStart.setDate(searchStart.getDate() - 7);
    const searchEnd = new Date(startDate);
    searchEnd.setDate(searchEnd.getDate() + 7);
    
    const { data } = await getSupabaseClient()
      .from('events')
      .select('*')
      .eq('locality', newEvent.locality)
      .gte('start_date', searchStart.toISOString())
      .lte('start_date', searchEnd.toISOString());
    
    return data || [];
  }
  
  /**
   * Calculate similarity score between two events
   * Returns 0.0 to 1.0
   */
  private calculateSimilarityScore(
    event1: Partial<Event>,
    event2: Event
  ): number {
    let score = 0;
    let factors = 0;
    
    // 1. Name similarity (40% weight)
    if (event1.name && event2.name) {
      const nameSimilarity = this.stringSimilarity(
        event1.name.toLowerCase(),
        event2.name.toLowerCase()
      );
      score += nameSimilarity * 0.4;
      factors += 0.4;
    }
    
    // 2. Date similarity (30% weight)
    if (event1.start_date && event2.start_date) {
      const dateSimilarity = this.dateSimilarity(
        new Date(event1.start_date),
        new Date(event2.start_date)
      );
      score += dateSimilarity * 0.3;
      factors += 0.3;
    }
    
    // 3. Locality match (20% weight)
    if (event1.locality && event2.locality) {
      if (event1.locality.toLowerCase() === event2.locality.toLowerCase()) {
        score += 0.2;
      }
      factors += 0.2;
    }
    
    // 4. Venue similarity (10% weight)
    if (event1.venue_name && event2.venue_name) {
      const venueSimilarity = this.stringSimilarity(
        event1.venue_name.toLowerCase(),
        event2.venue_name.toLowerCase()
      );
      score += venueSimilarity * 0.1;
      factors += 0.1;
    }
    
    return factors > 0 ? score / factors : 0;
  }
  
  /**
   * Get reasons why events match
   */
  private getMatchReasons(
    event1: Partial<Event>,
    event2: Event
  ): string[] {
    const reasons: string[] = [];
    
    // Name similarity
    if (event1.name && event2.name) {
      const similarity = this.stringSimilarity(
        event1.name.toLowerCase(),
        event2.name.toLowerCase()
      );
      if (similarity > 0.8) {
        reasons.push(`Similar name (${(similarity * 100).toFixed(0)}% match)`);
      }
    }
    
    // Same dates
    if (event1.start_date && event2.start_date) {
      const date1 = new Date(event1.start_date).toDateString();
      const date2 = new Date(event2.start_date).toDateString();
      if (date1 === date2) {
        reasons.push('Same start date');
      }
    }
    
    // Same locality
    if (event1.locality && event2.locality) {
      if (event1.locality.toLowerCase() === event2.locality.toLowerCase()) {
        reasons.push('Same locality');
      }
    }
    
    // Same venue
    if (event1.venue_name && event2.venue_name) {
      const similarity = this.stringSimilarity(
        event1.venue_name.toLowerCase(),
        event2.venue_name.toLowerCase()
      );
      if (similarity > 0.8) {
        reasons.push('Same venue');
      }
    }
    
    // Same category
    if (event1.category && event2.category) {
      if (event1.category === event2.category) {
        reasons.push('Same category');
      }
    }
    
    return reasons;
  }
  
  /**
   * Calculate string similarity using Levenshtein distance
   * Returns 0.0 to 1.0
   */
  private stringSimilarity(str1: string, str2: string): number {
    const distance = this.levenshteinDistance(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);
    
    if (maxLength === 0) return 1.0;
    
    return 1 - (distance / maxLength);
  }
  
  /**
   * Levenshtein distance algorithm
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }
  
  /**
   * Calculate date similarity
   * Returns 1.0 for same day, decreases with distance
   */
  private dateSimilarity(date1: Date, date2: Date): number {
    const diffMs = Math.abs(date1.getTime() - date2.getTime());
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    
    if (diffDays === 0) return 1.0;
    if (diffDays <= 1) return 0.9;
    if (diffDays <= 3) return 0.7;
    if (diffDays <= 7) return 0.5;
    
    return 0.0;
  }
  
  /**
   * Merge duplicate event data
   * Keeps best data from both events
   */
  async mergeDuplicates(
    existingEvent: Event,
    newEvent: Partial<Event>
  ): Promise<Event> {
    
    // Merge strategy: Keep most complete/reliable data
    const merged: Partial<Event> = {
      ...existingEvent
    };
    
    // Update description if new one is longer
    if (newEvent.description && 
        (!merged.description || newEvent.description.length > merged.description.length)) {
      merged.description = newEvent.description;
    }
    
    // Update attendance if new one is higher (more reliable)
    if (newEvent.expected_attendance && 
        (!merged.expected_attendance || newEvent.expected_attendance > merged.expected_attendance)) {
      merged.expected_attendance = newEvent.expected_attendance;
      merged.attendance_source = newEvent.attendance_source;
    }
    
    // Add new source URL if different
    if (newEvent.source_url && newEvent.source_url !== merged.source_url) {
      // Store both URLs in a JSON field or concatenate
      merged.source_url = merged.source_url 
        ? `${merged.source_url}, ${newEvent.source_url}`
        : newEvent.source_url;
    }
    
    // Merge tags
    if (newEvent.tags && newEvent.tags.length > 0) {
      const existingTags = merged.tags || [];
      const newTags = newEvent.tags.filter(tag => !existingTags.includes(tag));
      merged.tags = [...existingTags, ...newTags];
    }
    
    // Merge images
    if (newEvent.images && newEvent.images.length > 0) {
      const existingImages = merged.images || [];
      merged.images = [...existingImages, ...newEvent.images];
    }
    
    // Update coordinates if missing
    if (!merged.lat && newEvent.lat) {
      merged.lat = newEvent.lat;
      merged.lng = newEvent.lng;
    }
    
    // Update venue if missing
    if (!merged.venue_name && newEvent.venue_name) {
      merged.venue_name = newEvent.venue_name;
      merged.venue_address = newEvent.venue_address;
    }
    
    // Update URLs if missing
    if (!merged.ticket_url && newEvent.ticket_url) {
      merged.ticket_url = newEvent.ticket_url;
    }
    if (!merged.website_url && newEvent.website_url) {
      merged.website_url = newEvent.website_url;
    }
    
    // Update last_scraped_at
    merged.last_scraped_at = new Date().toISOString();
    
    // Save merged event
    const { data, error } = await getSupabaseClient()
      .from('events')
      .update(merged)
      .eq('id', existingEvent.id)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Failed to merge events: ${error.message}`);
    }
    
    return data;
  }
  
  /**
   * Process scraped event with deduplication
   */
  async processScrapedEvent(
    scrapedEvent: Partial<Event>
  ): Promise<{
    action: 'created' | 'updated' | 'skipped';
    event?: Event;
    message: string;
  }> {
    
    // Check for duplicates
    const duplicateCheck = await this.checkDuplicate(scrapedEvent);
    
    if (duplicateCheck.isDuplicate && duplicateCheck.existingEvent) {
      // Merge with existing event
      const merged = await this.mergeDuplicates(
        duplicateCheck.existingEvent,
        scrapedEvent
      );
      
      return {
        action: 'updated',
        event: merged,
        message: `Updated existing event (${duplicateCheck.matchScore.toFixed(2)} match: ${duplicateCheck.matchReasons.join(', ')})`
      };
    } else {
      // Create new event
      const { data, error } = await getSupabaseClient()
        .from('events')
        .insert(scrapedEvent)
        .select()
        .single();
      
      if (error) {
        throw new Error(`Failed to create event: ${error.message}`);
      }
      
      return {
        action: 'created',
        event: data,
        message: 'Created new event'
      };
    }
  }
}

// Export singleton instance
export const eventDeduplicationService = new EventDeduplicationService();
