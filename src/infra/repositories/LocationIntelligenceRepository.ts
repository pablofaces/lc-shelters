import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  SiteLocationIntelligence,
  SiteLocationIntelligenceInsert,
  SiteLocationIntelligenceUpdate,
  SiteIntelligenceSummary,
} from '../../domain/entities/osm-enrichment';

export class LocationIntelligenceRepository {
  private supabase: SupabaseClient;

  constructor(supabaseUrl?: string, supabaseKey?: string) {
    this.supabase = createClient(
      supabaseUrl || process.env.NEXT_PUBLIC_SUPABASE_URL!,
      supabaseKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }

  /**
   * Create or update location intelligence for a site
   * Uses upsert since site_id is unique
   */
  async upsert(data: SiteLocationIntelligenceInsert): Promise<SiteLocationIntelligence> {
    const { data: result, error } = await this.supabase
      .from('site_location_intelligence')
      .upsert(data, { onConflict: 'site_id' })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to upsert location intelligence: ${error.message}`);
    }

    return result;
  }

  /**
   * Get location intelligence by ID
   */
  async getById(id: string): Promise<SiteLocationIntelligence | null> {
    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get location intelligence: ${error.message}`);
    }

    return data;
  }

  /**
   * Get location intelligence by site ID
   */
  async getBySiteId(siteId: string): Promise<SiteLocationIntelligence | null> {
    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('site_id', siteId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get location intelligence by site: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all location intelligence records (with pagination)
   */
  async getAll(limit = 100, offset = 0): Promise<SiteLocationIntelligence[]> {
    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .order('calculated_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw new Error(`Failed to get all location intelligence: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get sites by premium tier
   */
  async getByPremiumTier(tier: number): Promise<SiteLocationIntelligence[]> {
    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('premium_tier', tier)
      .order('suggested_cpm', { ascending: false });

    if (error) {
      throw new Error(`Failed to get sites by premium tier: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get sites by zone type
   */
  async getByZoneType(zoneType: string): Promise<SiteLocationIntelligence[]> {
    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('zone_type', zoneType)
      .order('commercial_intensity', { ascending: false });

    if (error) {
      throw new Error(`Failed to get sites by zone type: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get sites by primary audience
   */
  async getByAudience(audience: string): Promise<SiteLocationIntelligence[]> {
    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('audience_primary', audience)
      .order('audience_primary_confidence', { ascending: false });

    if (error) {
      throw new Error(`Failed to get sites by audience: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Search sites by targeting tags
   */
  async searchByTags(tags: string[]): Promise<SiteLocationIntelligence[]> {
    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .contains('targeting_tags', tags);

    if (error) {
      throw new Error(`Failed to search sites by tags: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Update location intelligence
   */
  async update(id: string, data: SiteLocationIntelligenceUpdate): Promise<SiteLocationIntelligence> {
    const { data: result, error } = await this.supabase
      .from('site_location_intelligence')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update location intelligence: ${error.message}`);
    }

    return result;
  }

  /**
   * Delete location intelligence
   */
  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('site_location_intelligence')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete location intelligence: ${error.message}`);
    }
  }

  /**
   * Get intelligence summary view (includes traffic data)
   */
  async getSummary(siteId?: string): Promise<SiteIntelligenceSummary[]> {
    let query = this.supabase
      .from('site_intelligence_summary')
      .select('*');

    if (siteId) {
      query = query.eq('site_id', siteId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get intelligence summary: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get top performing sites by score
   */
  async getTopSites(limit = 10, scoreType: 'commercial' | 'tourism' | 'walkability' = 'commercial'): Promise<SiteLocationIntelligence[]> {
    const orderColumn = scoreType === 'commercial' 
      ? 'commercial_intensity'
      : scoreType === 'tourism'
      ? 'tourism_score'
      : 'walkability_score';

    const { data, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*')
      .not(orderColumn, 'is', null)
      .order(orderColumn, { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get top sites: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get sites needing refresh (intelligence expired or missing)
   */
  async getSitesNeedingRefresh(): Promise<string[]> {
    const now = new Date().toISOString();

    // Get sites with expired intelligence
    const { data: expired, error: expiredError } = await this.supabase
      .from('site_location_intelligence')
      .select('site_id')
      .lt('expires_at', now);

    if (expiredError) {
      throw new Error(`Failed to get expired sites: ${expiredError.message}`);
    }

    // Get all sites
    const { data: allSites, error: sitesError } = await this.supabase
      .from('bus_stop_refs')
      .select('id');

    if (sitesError) {
      throw new Error(`Failed to get all sites: ${sitesError.message}`);
    }

    // Get sites with intelligence
    const { data: withIntelligence, error: intelligenceError } = await this.supabase
      .from('site_location_intelligence')
      .select('site_id');

    if (intelligenceError) {
      throw new Error(`Failed to get sites with intelligence: ${intelligenceError.message}`);
    }

    const expiredSiteIds = expired?.map((s) => s.site_id) || [];
    const intelligenceSiteIds = new Set(withIntelligence?.map((s) => s.site_id) || []);
    const missingSiteIds = allSites
      ?.filter((s) => !intelligenceSiteIds.has(s.id))
      .map((s) => s.id) || [];

    return [...new Set([...expiredSiteIds, ...missingSiteIds])];
  }

  /**
   * Count total intelligence records
   */
  async count(): Promise<number> {
    const { count, error } = await this.supabase
      .from('site_location_intelligence')
      .select('*', { count: 'exact', head: true });

    if (error) {
      throw new Error(`Failed to count location intelligence: ${error.message}`);
    }

    return count || 0;
  }
}
