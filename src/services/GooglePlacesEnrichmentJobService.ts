// =====================================================
// GOOGLE PLACES ENRICHMENT JOB SERVICE
// =====================================================
// Background job service for batch Google Places enrichment
// Can be triggered manually or scheduled
// =====================================================

import { GooglePlacesEnrichmentService, BatchEnrichmentResult } from './GooglePlacesEnrichmentService';

export interface EnrichmentJobConfig {
  batchSize?: number;
  delayMs?: number;
  maxRetries?: number;
  onProgress?: (progress: EnrichmentJobProgress) => void;
}

export interface EnrichmentJobProgress {
  total: number;
  processed: number;
  successful: number;
  failed: number;
  currentBatch: number;
  totalBatches: number;
  estimatedTimeRemaining?: number;
  currentStopId?: string;
}

export interface EnrichmentJobResult {
  jobId: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  result: BatchEnrichmentResult;
  status: 'completed' | 'failed' | 'cancelled';
  error?: string;
}

export class GooglePlacesEnrichmentJobService {
  private enrichmentService: GooglePlacesEnrichmentService;
  private isRunning: boolean = false;
  private currentJobId: string | null = null;

  constructor() {
    this.enrichmentService = new GooglePlacesEnrichmentService();
  }

  /**
   * Start a background enrichment job for all unprocessed stops
   */
  async startBatchEnrichmentJob(config: EnrichmentJobConfig = {}): Promise<string> {
    if (this.isRunning) {
      throw new Error('A batch enrichment job is already running');
    }

    const jobId = `google-places-batch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.currentJobId = jobId;
    this.isRunning = true;

    console.log(`Starting Google Places enrichment job: ${jobId}`);

    // Run the job asynchronously
    this.runBatchEnrichmentJob(jobId, config).catch(error => {
      console.error(`Batch enrichment job ${jobId} failed:`, error);
    });

    return jobId;
  }

  /**
   * Stop the currently running job
   */
  async stopCurrentJob(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    console.log(`Stopping Google Places enrichment job: ${this.currentJobId}`);
    this.isRunning = false;
    this.currentJobId = null;
  }

  /**
   * Get the status of the current job
   */
  getCurrentJobStatus(): { isRunning: boolean; jobId: string | null } {
    return {
      isRunning: this.isRunning,
      jobId: this.currentJobId,
    };
  }

  /**
   * Run the batch enrichment job
   */
  private async runBatchEnrichmentJob(
    jobId: string,
    config: EnrichmentJobConfig
  ): Promise<EnrichmentJobResult> {
    const startTime = new Date();
    let result: BatchEnrichmentResult;

    try {
      console.log(`[${jobId}] Fetching unprocessed stops...`);

      // Get unprocessed stops
      const stopsResponse = await fetch('/api/google-places/unprocessed-stops');
      if (!stopsResponse.ok) {
        throw new Error('Failed to fetch unprocessed stops');
      }

      const { stopIds } = await stopsResponse.json();
      console.log(`[${jobId}] Found ${stopIds.length} unprocessed stops`);

      if (stopIds.length === 0) {
        result = {
          total: 0,
          successful: 0,
          failed: 0,
          results: [],
          errors: [],
        };
      } else {
        // Process in batches with progress tracking
        result = await this.processStopsInBatches(jobId, stopIds, config);
      }

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      const jobResult: EnrichmentJobResult = {
        jobId,
        startTime,
        endTime,
        duration,
        result,
        status: 'completed',
      };

      console.log(`[${jobId}] Job completed in ${duration}ms: ${result.successful} successful, ${result.failed} failed`);

      // Clean up
      this.isRunning = false;
      this.currentJobId = null;

      return jobResult;

    } catch (error) {
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();

      const jobResult: EnrichmentJobResult = {
        jobId,
        startTime,
        endTime,
        duration,
        result: {
          total: 0,
          successful: 0,
          failed: 0,
          results: [],
          errors: [],
        },
        status: 'failed',
        error: (error as Error).message,
      };

      console.error(`[${jobId}] Job failed after ${duration}ms:`, error);

      // Clean up
      this.isRunning = false;
      this.currentJobId = null;

      return jobResult;
    }
  }

  /**
   * Process stops in batches with progress tracking
   */
  private async processStopsInBatches(
    jobId: string,
    stopIds: string[],
    config: EnrichmentJobConfig
  ): Promise<BatchEnrichmentResult> {
    const {
      batchSize = 10,
      delayMs = 2000,
      maxRetries = 3,
      onProgress,
    } = config;

    const results: any[] = [];
    const errors: { site_id: string; error: string }[] = [];
    let successful = 0;
    let failed = 0;
    let processed = 0;

    const totalBatches = Math.ceil(stopIds.length / batchSize);

    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      if (!this.isRunning) {
        throw new Error('Job was cancelled');
      }

      const batchStart = batchIndex * batchSize;
      const batchEnd = Math.min(batchStart + batchSize, stopIds.length);
      const batchStopIds = stopIds.slice(batchStart, batchEnd);

      console.log(`[${jobId}] Processing batch ${batchIndex + 1}/${totalBatches} (${batchStopIds.length} stops)`);

      // Report progress
      const progress: EnrichmentJobProgress = {
        total: stopIds.length,
        processed,
        successful,
        failed,
        currentBatch: batchIndex + 1,
        totalBatches,
        estimatedTimeRemaining: this.estimateTimeRemaining(
          processed,
          stopIds.length,
          Date.now()
        ),
      };

      onProgress?.(progress);

      // Process batch with retries
      for (const stopId of batchStopIds) {
        if (!this.isRunning) {
          throw new Error('Job was cancelled');
        }

        progress.currentStopId = stopId;
        onProgress?.(progress);

        let attempt = 0;
        let success = false;

        while (attempt < maxRetries && !success) {
          try {
            const enrichmentResult = await this.enrichmentService.enrichStop(stopId);

            if (enrichmentResult.success) {
              results.push(enrichmentResult);
              successful++;
              success = true;
            } else {
              throw new Error(enrichmentResult.error || 'Unknown error');
            }
          } catch (error) {
            attempt++;
            console.warn(`[${jobId}] Attempt ${attempt}/${maxRetries} failed for ${stopId}:`, error);

            if (attempt >= maxRetries) {
              errors.push({
                site_id: stopId,
                error: (error as Error).message,
              });
              failed++;
            } else {
              // Wait before retry
              await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
          }
        }

        processed++;

        // Rate limiting delay between individual stops
        if (delayMs > 0 && !(batchIndex === totalBatches - 1 && stopId === batchStopIds[batchStopIds.length - 1])) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
      }
    }

    return {
      total: stopIds.length,
      successful,
      failed,
      results,
      errors,
    };
  }

  /**
   * Estimate remaining time based on current progress
   */
  private estimateTimeRemaining(
    processed: number,
    total: number,
    startTime: number,
    currentTime: number = Date.now()
  ): number {
    if (processed === 0) return 0;

    const elapsed = currentTime - startTime;
    const rate = processed / elapsed; // stops per millisecond
    const remaining = total - processed;
    const estimated = remaining / rate;

    return Math.round(estimated / 1000); // seconds
  }

  /**
   * Get job statistics and history
   */
  async getJobStats(): Promise<{
    currentJob?: { jobId: string; progress: EnrichmentJobProgress };
    recentJobs: EnrichmentJobResult[];
    enrichmentStats: any;
  }> {
    const currentJob = this.isRunning && this.currentJobId ? {
      jobId: this.currentJobId,
      progress: {} as EnrichmentJobProgress, // Would need to track progress state
    } : undefined;

    // Get enrichment statistics
    const enrichmentStats = await this.enrichmentService.getEnrichmentStats();

    return {
      currentJob,
      recentJobs: [], // Would need to persist job history
      enrichmentStats,
    };
  }
}

// Singleton instance for global use
export const googlePlacesEnrichmentJobService = new GooglePlacesEnrichmentJobService();
