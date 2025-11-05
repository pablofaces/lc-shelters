import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  OSMEnrichmentData,
  OSMEnrichmentDataInsert,
  OSMEnrichmentDataUpdate,
} from '../../domain/entities/osm-enrichment';

export class OSMEnrichmentRepository {
  private supabase: SupabaseClient;

  constructor(supabaseUrl?: string, supabaseKey?: string) {
    this.supabase = createClient(
      supabaseUrl || process.env.NEXT_PUBLIC_SUPABASE_URL!,
      supabaseKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }

  /**
   * Create a new OSM enrichment record
   */
  async create(data: OSMEnrichmentDataInsert): Promise<OSMEnrichmentData> {
    const { data: result, error } = await this.supabase
      .from('osm_enrichment_data')
      .insert(data)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create OSM enrichment data: ${error.message}`);
    }

    return result;
  }

  /**
   * Get OSM enrichment data by ID
   */
  async getById(id: string): Promise<OSMEnrichmentData | null> {
    const { data, error } = await this.supabase
      .from('osm_enrichment_data')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get OSM enrichment data: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all OSM enrichment data for a site
   */
  async getBySiteId(siteId: string): Promise<OSMEnrichmentData[]> {
    const { data, error } = await this.supabase
      .from('osm_enrichment_data')
      .select('*')
      .eq('site_id', siteId)
      .order('query_timestamp', { ascending: false });

    if (error) {
      throw new Error(`Failed to get OSM enrichment data for site: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get the latest OSM enrichment data for a site
   */
  async getLatestBySiteId(siteId: string): Promise<OSMEnrichmentData | null> {
    const { data, error } = await this.supabase
      .from('osm_enrichment_data')
      .select('*')
      .eq('site_id', siteId)
      .order('query_timestamp', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get latest OSM enrichment data: ${error.message}`);
    }

    return data;
  }

  /**
   * Get OSM enrichment data by radius
   */
  async getByRadius(radius: number): Promise<OSMEnrichmentData[]> {
    const { data, error } = await this.supabase
      .from('osm_enrichment_data')
      .select('*')
      .eq('query_radius_meters', radius)
      .order('query_timestamp', { ascending: false });

    if (error) {
      throw new Error(`Failed to get OSM enrichment data by radius: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Update OSM enrichment data
   */
  async update(id: string, data: OSMEnrichmentDataUpdate): Promise<OSMEnrichmentData> {
    const { data: result, error } = await this.supabase
      .from('osm_enrichment_data')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update OSM enrichment data: ${error.message}`);
    }

    return result;
  }

  /**
   * Delete OSM enrichment data
   */
  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('osm_enrichment_data')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete OSM enrichment data: ${error.message}`);
    }
  }

  /**
   * Get all enrichment data (with pagination)
   */
  async getAll(limit = 100, offset = 0): Promise<OSMEnrichmentData[]> {
    const { data, error } = await this.supabase
      .from('osm_enrichment_data')
      .select('*')
      .order('query_timestamp', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw new Error(`Failed to get all OSM enrichment data: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Count total enrichment records
   */
  async count(): Promise<number> {
    const { count, error } = await this.supabase
      .from('osm_enrichment_data')
      .select('*', { count: 'exact', head: true });

    if (error) {
      throw new Error(`Failed to count OSM enrichment data: ${error.message}`);
    }

    return count || 0;
  }

  /**
   * Get sites that need enrichment (no data or data older than X days)
   */
  async getSitesNeedingEnrichment(daysOld = 180): Promise<string[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    // Get all sites
    const { data: sites, error: sitesError } = await this.supabase
      .from('bus_stop_refs')
      .select('id');

    if (sitesError) {
      throw new Error(`Failed to get sites: ${sitesError.message}`);
    }

    // Get sites with recent enrichment
    const { data: enriched, error: enrichedError } = await this.supabase
      .from('osm_enrichment_data')
      .select('site_id')
      .gte('query_timestamp', cutoffDate.toISOString());

    if (enrichedError) {
      throw new Error(`Failed to get enriched sites: ${enrichedError.message}`);
    }

    const enrichedSiteIds = new Set(enriched?.map((e) => e.site_id) || []);
    const sitesNeedingEnrichment = sites
      ?.filter((s) => !enrichedSiteIds.has(s.id))
      .map((s) => s.id) || [];

    return sitesNeedingEnrichment;
  }
}
