// Traffic Priority Scoring System - Repository Layer
// Phase 1: Foundation (Week 1-2)
// File: src/infrastructure/repositories/SiteRepository.ts

import { supabase } from '@/integrations/supabase/client';
import {
  PotentialSite,
  CreatePotentialSiteData,
  UpdatePotentialSiteData,
  SiteTrafficData,
  CreateSiteTrafficData,
  UpdateSiteTrafficData,
  SiteCouncilPriorityScore,
  CreateSiteCouncilPriorityScore,
  UpdateSiteCouncilPriorityScore,
  SiteFacesPriorityScore,
  CreateSiteFacesPriorityScore,
  UpdateSiteFacesPriorityScore,
  ShelvedProject,
  CreateShelvedProject,
  UpdateShelvedProject,
  TomTomJob,
  CreateTomTomJob,
  UpdateTomTomJob,
  TrafficDataRefreshLog,
  CreateTrafficDataRefreshLog,
  JobStatus,
  JobType,
  RefreshReason,

  // Repository interfaces
  PotentialSitesRepository,
  SiteTrafficDataRepository,
  PriorityScoresRepository,
  TomTomJobsRepository,
} from '@/domain/entities/traffic-priority';

// =====================================================
// POTENTIAL SITES REPOSITORY
// =====================================================

export class PotentialSitesRepositoryImpl implements PotentialSitesRepository {
  async findById(id: string): Promise<PotentialSite | null> {
    const { data, error } = await supabase
      .from('potential_sites')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findByCode(siteCode: string): Promise<PotentialSite | null> {
    const { data, error } = await supabase
      .from('potential_sites')
      .select('*')
      .eq('site_code', siteCode)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findByLocation(lat: number, lon: number, radiusKm: number = 1): Promise<PotentialSite[]> {
    // PostGIS distance query (radius in meters)
    const radiusMeters = radiusKm * 1000;

    const { data, error } = await supabase.rpc('find_sites_within_distance', {
      center_lat: lat,
      center_lon: lon,
      radius_meters: radiusMeters
    });

    if (error) throw error;
    return data || [];
  }

  async findAll(limit: number = 100, offset: number = 0): Promise<PotentialSite[]> {
    const { data, error } = await supabase
      .from('potential_sites')
      .select('*')
      .order('site_code')
      .limit(limit)
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return data || [];
  }

  async create(data: CreatePotentialSiteData): Promise<PotentialSite> {
    const { data: result, error } = await supabase
      .from('potential_sites')
      .insert([data])
      .select()
      .single();

    if (error) throw error;
    return result;
  }

  async update(id: string, data: UpdatePotentialSiteData): Promise<PotentialSite> {
    const { data: result, error } = await supabase
      .from('potential_sites')
      .update(data)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return result;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('potential_sites')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}

// =====================================================
// SITE TRAFFIC DATA REPOSITORY
// =====================================================

export class SiteTrafficDataRepositoryImpl implements SiteTrafficDataRepository {
  async findBySiteId(siteId: string, includeHistorical: boolean = false): Promise<SiteTrafficData[]> {
    let query = supabase
      .from('site_traffic_data')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('site_id', siteId)
      .order('created_at', { ascending: false });

    if (!includeHistorical) {
      query = query.eq('is_current', true);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async findCurrentBySiteId(siteId: string): Promise<SiteTrafficData | null> {
    const { data, error } = await supabase
      .from('site_traffic_data')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('site_id', siteId)
      .eq('is_current', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findBaselineBySiteId(siteId: string): Promise<SiteTrafficData | null> {
    const { data, error } = await supabase
      .from('site_traffic_data')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('site_id', siteId)
      .eq('is_baseline', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async create(data: CreateSiteTrafficData): Promise<SiteTrafficData> {
    const { data: result, error } = await supabase
      .from('site_traffic_data')
      .insert([data])
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async update(id: string, data: UpdateSiteTrafficData): Promise<SiteTrafficData> {
    const { data: result, error } = await supabase
      .from('site_traffic_data')
      .update(data)
      .eq('id', id)
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async markAsNotCurrent(siteId: string): Promise<void> {
    const { error } = await supabase
      .from('site_traffic_data')
      .update({ is_current: false })
      .eq('site_id', siteId)
      .eq('is_current', true);

    if (error) throw error;
  }
}

// =====================================================
// PRIORITY SCORES REPOSITORY
// =====================================================

export class PriorityScoresRepositoryImpl implements PriorityScoresRepository {
  async findCouncilBySiteId(siteId: string): Promise<SiteCouncilPriorityScore | null> {
    const { data, error } = await supabase
      .from('site_council_priority_scores')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('site_id', siteId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findFacesBySiteId(siteId: string): Promise<SiteFacesPriorityScore | null> {
    const { data, error } = await supabase
      .from('site_faces_priority_scores')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('site_id', siteId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async createCouncil(data: CreateSiteCouncilPriorityScore): Promise<SiteCouncilPriorityScore> {
    const { data: result, error } = await supabase
      .from('site_council_priority_scores')
      .insert([data])
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async createFaces(data: CreateSiteFacesPriorityScore): Promise<SiteFacesPriorityScore> {
    const { data: result, error } = await supabase
      .from('site_faces_priority_scores')
      .insert([data])
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async updateCouncil(id: string, data: UpdateSiteCouncilPriorityScore): Promise<SiteCouncilPriorityScore> {
    const { data: result, error } = await supabase
      .from('site_council_priority_scores')
      .update(data)
      .eq('id', id)
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async updateFaces(id: string, data: UpdateSiteFacesPriorityScore): Promise<SiteFacesPriorityScore> {
    const { data: result, error } = await supabase
      .from('site_faces_priority_scores')
      .update(data)
      .eq('id', id)
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }
}

// =====================================================
// TOMTOM JOBS REPOSITORY
// =====================================================

export class TomTomJobsRepositoryImpl implements TomTomJobsRepository {
  async findById(id: string): Promise<TomTomJob | null> {
    const { data, error } = await supabase
      .from('tomtom_job_queue')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findByTomTomJobId(tomtomJobId: string): Promise<TomTomJob | null> {
    const { data, error } = await supabase
      .from('tomtom_job_queue')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('tomtom_job_id', tomtomJobId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findPending(limit: number = 5): Promise<TomTomJob[]> {
    const { data, error } = await supabase
      .from('tomtom_job_queue')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .in('job_status', ['pending', 'submitted'])
      .order('created_at')
      .limit(limit);

    if (error) throw error;
    return data || [];
  }

  async findBySiteId(siteId: string): Promise<TomTomJob[]> {
    const { data, error } = await supabase
      .from('tomtom_job_queue')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('site_id', siteId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async findByStatus(status: JobStatus): Promise<TomTomJob[]> {
    const { data, error } = await supabase
      .from('tomtom_job_queue')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('job_status', status)
      .order('created_at');

    if (error) throw error;
    return data || [];
  }

  async create(data: CreateTomTomJob): Promise<TomTomJob> {
    const { data: result, error } = await supabase
      .from('tomtom_job_queue')
      .insert([data])
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async update(id: string, data: UpdateTomTomJob): Promise<TomTomJob> {
    const { data: result, error } = await supabase
      .from('tomtom_job_queue')
      .update(data)
      .eq('id', id)
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async incrementAttempts(id: string): Promise<TomTomJob> {
    const { data: result, error } = await supabase.rpc('increment_job_attempts', {
      job_id: id
    });

    if (error) throw error;
    return result;
  }
}

// =====================================================
// SHELVED PROJECTS REPOSITORY
// =====================================================

export class ShelvedProjectsRepository {
  async findById(id: string): Promise<ShelvedProject | null> {
    const { data, error } = await supabase
      .from('shelved_projects_registry')
      .select(`
        *,
        project:projects(id, status, bus_stop_id, created_at, bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality))
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findByProjectId(projectId: string): Promise<ShelvedProject | null> {
    const { data, error } = await supabase
      .from('shelved_projects_registry')
      .select(`
        *,
        project:projects(id, status, bus_stop_id, created_at, bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality))
      `)
      .eq('project_id', projectId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findAll(limit: number = 100, offset: number = 0): Promise<ShelvedProject[]> {
    const { data, error } = await supabase
      .from('shelved_projects_registry')
      .select(`
        *,
        project:projects(id, status, bus_stop_id, created_at, bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality))
      `)
      .order('shelved_at', { ascending: false })
      .limit(limit)
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return data || [];
  }

  async findCoFundingCandidates(): Promise<ShelvedProject[]> {
    const { data, error } = await supabase
      .from('shelved_projects_registry')
      .select(`
        *,
        project:projects(id, status, bus_stop_id, created_at, bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality))
      `)
      .eq('cofunding_candidate', true)
      .order('cofunding_potential_score', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async create(data: CreateShelvedProject): Promise<ShelvedProject> {
    const { data: result, error } = await supabase
      .from('shelved_projects_registry')
      .insert([data])
      .select(`
        *,
        project:projects(id, status, bus_stop_id, created_at, bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality))
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async update(id: string, data: UpdateShelvedProject): Promise<ShelvedProject> {
    const { data: result, error } = await supabase
      .from('shelved_projects_registry')
      .update(data)
      .eq('id', id)
      .select(`
        *,
        project:projects(id, status, bus_stop_id, created_at, bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality))
      `)
      .single();

    if (error) throw error;
    return result;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('shelved_projects_registry')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}

// =====================================================
// TRAFFIC DATA REFRESH LOG REPOSITORY
// =====================================================

export class TrafficDataRefreshLogRepository {
  async findById(id: string): Promise<TrafficDataRefreshLog | null> {
    const { data, error } = await supabase
      .from('traffic_data_refresh_log')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  async findBySiteId(siteId: string, limit: number = 10): Promise<TrafficDataRefreshLog[]> {
    const { data, error } = await supabase
      .from('traffic_data_refresh_log')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .eq('site_id', siteId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  }

  async findAll(limit: number = 100, offset: number = 0): Promise<TrafficDataRefreshLog[]> {
    const { data, error } = await supabase
      .from('traffic_data_refresh_log')
      .select(`
        *,
        site:potential_sites(*)
      `)
      .order('created_at', { ascending: false })
      .limit(limit)
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return data || [];
  }

  async create(data: CreateTrafficDataRefreshLog): Promise<TrafficDataRefreshLog> {
    const { data: result, error } = await supabase
      .from('traffic_data_refresh_log')
      .insert([data])
      .select(`
        *,
        site:potential_sites(*)
      `)
      .single();

    if (error) throw error;
    return result;
  }
}

// =====================================================
// SINGLETON INSTANCES (Repository Pattern)
// =====================================================

export const potentialSitesRepository = new PotentialSitesRepositoryImpl();
export const siteTrafficDataRepository = new SiteTrafficDataRepositoryImpl();
export const priorityScoresRepository = new PriorityScoresRepositoryImpl();
export const tomTomJobsRepository = new TomTomJobsRepositoryImpl();
export const shelvedProjectsRepository = new ShelvedProjectsRepository();
export const trafficDataRefreshLogRepository = new TrafficDataRefreshLogRepository();

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

// Helper function to calculate distance between coordinates (Haversine formula)
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in kilometers
}

// Helper function to create PostGIS geography point
export function createGeographyPoint(lat: number, lon: number): string {
  return `POINT(${lon} ${lat})`; // PostGIS format: POINT(lon lat)
}
