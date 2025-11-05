import { OSMJobQueueRepository } from '../infra/repositories/OSMJobQueueRepository';
import { OSMEnrichmentRepository } from '../infra/repositories/OSMEnrichmentRepository';
import { LocationIntelligenceRepository } from '../infra/repositories/LocationIntelligenceRepository';
import { OSMEnrichmentClient } from '../lib/osm';
import { OSMJob, OSMJobInsert } from '../domain/entities/osm-enrichment';
import { createClient } from '@supabase/supabase-js';

export interface JobQueueServiceConfig {
  supabaseUrl?: string;
  supabaseKey?: string;
  maxConcurrentJobs?: number;
  processingIntervalMs?: number;
}

/**
 * Service for managing OSM enrichment job queue
 */
export class OSMJobQueueService {
  private jobRepo: OSMJobQueueRepository;
  private enrichmentRepo: OSMEnrichmentRepository;
  private intelligenceRepo: LocationIntelligenceRepository;
  private osmClient: OSMEnrichmentClient;
  private isProcessing: boolean = false;
  private config: Required<JobQueueServiceConfig>;

  constructor(config: JobQueueServiceConfig = {}) {
    this.config = {
      supabaseUrl: config.supabaseUrl || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
      supabaseKey: config.supabaseKey || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      maxConcurrentJobs: config.maxConcurrentJobs || 5,
      processingIntervalMs: config.processingIntervalMs || 5000 // 5 seconds
    };

    this.jobRepo = new OSMJobQueueRepository(this.config.supabaseUrl, this.config.supabaseKey);
    this.enrichmentRepo = new OSMEnrichmentRepository(this.config.supabaseUrl, this.config.supabaseKey);
    this.intelligenceRepo = new LocationIntelligenceRepository(this.config.supabaseUrl, this.config.supabaseKey);
    this.osmClient = new OSMEnrichmentClient();
  }

  /**
   * Queue enrichment job for a single site
   */
  async queueSiteEnrichment(
    siteId: string,
    radius: number = 500,
    priority: number = 0
  ): Promise<OSMJob> {
    const jobData: OSMJobInsert = {
      site_id: siteId,
      job_type: 'osm_enrichment',
      job_status: 'pending',
      priority,
      total_queries: 1,
      request_config: { radius }
    };

    return await this.jobRepo.create(jobData);
  }

  /**
   * Queue enrichment jobs for all sites
   */
  async queueAllSites(radius: number = 500): Promise<OSMJob[]> {
    const supabase = createClient(this.config.supabaseUrl, this.config.supabaseKey);
    
    // Get all bus stops
    const { data: sites, error } = await supabase
      .from('bus_stop_refs')
      .select('id');

    if (error) {
      throw new Error(`Failed to get sites: ${error.message}`);
    }

    if (!sites || sites.length === 0) {
      throw new Error('No sites found');
    }

    console.log(`Queueing ${sites.length} sites for enrichment...`);

    const jobs: OSMJob[] = [];
    for (const site of sites) {
      try {
        const job = await this.queueSiteEnrichment(site.id, radius);
        jobs.push(job);
      } catch (error) {
        console.error(`Failed to queue site ${site.id}:`, error);
      }
    }

    return jobs;
  }

  /**
   * Queue enrichment for sites that need it (missing or stale data)
   */
  async queueSitesNeedingEnrichment(
    daysOld: number = 180,
    radius: number = 500
  ): Promise<OSMJob[]> {
    const siteIds = await this.enrichmentRepo.getSitesNeedingEnrichment(daysOld);
    
    console.log(`Found ${siteIds.length} sites needing enrichment`);

    const jobs: OSMJob[] = [];
    for (const siteId of siteIds) {
      try {
        const job = await this.queueSiteEnrichment(siteId, radius, 5); // Higher priority
        jobs.push(job);
      } catch (error) {
        console.error(`Failed to queue site ${siteId}:`, error);
      }
    }

    return jobs;
  }

  /**
   * Process pending jobs
   */
  async processPendingJobs(): Promise<void> {
    if (this.isProcessing) {
      console.log('Already processing jobs, skipping...');
      return;
    }

    this.isProcessing = true;

    try {
      const pendingJobs = await this.jobRepo.getPendingJobs(this.config.maxConcurrentJobs);
      
      if (pendingJobs.length === 0) {
        console.log('No pending jobs to process');
        return;
      }

      console.log(`Processing ${pendingJobs.length} jobs...`);

      // Process jobs concurrently
      await Promise.all(
        pendingJobs.map(job => this.processJob(job))
      );

    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single job
   */
  private async processJob(job: OSMJob): Promise<void> {
    try {
      console.log(`Processing job ${job.id} for site ${job.site_id}`);

      // Mark as processing
      await this.jobRepo.updateStatus(job.id, 'processing');

      // Get site coordinates
      const supabase = createClient(this.config.supabaseUrl, this.config.supabaseKey);
      const { data: site, error: siteError } = await supabase
        .from('bus_stop_refs')
        .select('lat, lng, street_name, locality')
        .eq('id', job.site_id)
        .single();

      if (siteError || !site) {
        throw new Error(`Site not found: ${job.site_id}`);
      }

      // Enrich location
      const radius = job.request_config?.radius || 500;
      const result = await this.osmClient.enrichLocation({
        latitude: Number(site.lat),
        longitude: Number(site.lng),
        radius
      });

      // Save enrichment data
      await this.enrichmentRepo.create({
        site_id: job.site_id!,
        query_timestamp: new Date().toISOString(),
        query_radius_meters: radius,
        osm_response: result.raw_response,
        poi_counts_50m: result.poi_counts_50m,
        poi_counts_100m: result.poi_counts_100m,
        poi_counts_250m: result.poi_counts_250m,
        poi_counts_500m: result.poi_counts_500m,
        road_name: result.road_info?.name,
        road_type: result.road_info?.type,
        speed_limit: result.road_info?.speed_limit,
        lanes: result.road_info?.lanes,
        has_sidewalk: result.road_info?.has_sidewalk,
        has_lighting: result.road_info?.has_lighting,
        nearest_intersection_distance: result.nearest_intersection_distance,
        distance_to_coast: result.distance_to_coast,
        nearest_landmark: result.nearest_landmark,
        locality: result.locality || site.locality,
        district: result.district,
        completeness_score: result.completeness_score,
        data_source: 'overpass'
      });

      // Update progress
      await this.jobRepo.updateProgress(job.id, 1, 0);

      // Mark as completed
      await this.jobRepo.updateStatus(job.id, 'completed', {
        result_data: {
          completeness_score: result.completeness_score,
          poi_count: Object.keys(result.poi_counts_500m).length,
          has_road_info: !!result.road_info
        }
      });

      console.log(`✅ Job ${job.id} completed successfully`);

    } catch (error) {
      console.error(`❌ Job ${job.id} failed:`, error);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.jobRepo.markFailed(job.id, errorMessage, {
        error: error instanceof Error ? error.stack : String(error)
      });
    }
  }

  /**
   * Retry failed jobs
   */
  async retryFailedJobs(): Promise<void> {
    const failedJobs = await this.jobRepo.getJobsForRetry();
    
    if (failedJobs.length === 0) {
      console.log('No failed jobs to retry');
      return;
    }

    console.log(`Retrying ${failedJobs.length} failed jobs...`);

    for (const job of failedJobs) {
      // Reset to pending
      await this.jobRepo.updateStatus(job.id, 'pending');
    }
  }

  /**
   * Start continuous processing loop
   */
  startProcessing(): void {
    console.log('Starting job queue processor...');
    
    const processLoop = async () => {
      try {
        await this.processPendingJobs();
        await this.retryFailedJobs();
      } catch (error) {
        console.error('Error in processing loop:', error);
      }

      // Schedule next iteration
      setTimeout(processLoop, this.config.processingIntervalMs);
    };

    // Start the loop
    processLoop();
  }

  /**
   * Get job statistics
   */
  async getStatistics() {
    return await this.jobRepo.getStatistics();
  }

  /**
   * Get job by ID
   */
  async getJob(jobId: string): Promise<OSMJob | null> {
    return await this.jobRepo.getById(jobId);
  }

  /**
   * Get all jobs for a site
   */
  async getSiteJobs(siteId: string): Promise<OSMJob[]> {
    return await this.jobRepo.getBySiteId(siteId);
  }

  /**
   * Cancel a job
   */
  async cancelJob(jobId: string): Promise<void> {
    await this.jobRepo.cancel(jobId);
  }

  /**
   * Cleanup old completed jobs
   */
  async cleanup(daysOld: number = 30): Promise<number> {
    return await this.jobRepo.cleanupOldJobs(daysOld);
  }
}

// Export singleton instance
export const jobQueueService = new OSMJobQueueService();
