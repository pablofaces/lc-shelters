// Traffic Priority Scoring System - TomTom Traffic Density Client
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: src/lib/tomtom/traffic-density-client.ts

import {
  TomTomTrafficDensityRequest,
  TomTomTrafficDensityResponse,
  TomTomJobStatusResponse,
  TomTomTrafficDensityResult,
  CreateTomTomJob,
  JobStatus,
  JobType,
} from '@/domain/entities/traffic-priority';
import { createTomTomGeometry, formatPolygonForTomTom } from './geometry-helper';
import { tomTomJobsRepository } from '@/infrastructure/repositories/SiteRepository';

/**
 * TomTom Traffic Density API Client
 * Handles communication with TomTom's Traffic Density API for historical traffic analysis
 */
export class TomTomTrafficDensityClient {
  private readonly baseUrl = 'https://api.tomtom.com/traffic/trafficstats/trafficdensity/1';
  private readonly apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.TOMTOM_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('TomTom API key not configured');
    }
  }

  /**
   * Submits a traffic density analysis job for a bus stop
   */
  async submitJob(
    siteId: string,
    siteName: string,
    latitude: number,
    longitude: number,
    dateRange: { from: string; to: string },
    options: {
      radiusMeters?: number;
      shape?: 'square' | 'circle';
    } = {}
  ): Promise<string> {
    try {
      // Create buffer polygon around bus stop
      const geometry = createTomTomGeometry(latitude, longitude, options);
      const formattedGeometry = formatPolygonForTomTom(geometry);

      // Build TomTom API request
      const request: TomTomTrafficDensityRequest = {
        jobName: `Site ${siteId} - ${siteName}`,
        distanceUnit: 'KILOMETERS',
        network: {
          name: siteName,
          timeZoneId: 'Europe/Malta',
          frcs: ['0', '1', '2', '3', '4', '5', '6', '7'], // All road classes
          probeSource: 'ALL', // Passenger + Fleet vehicles
          geometry: {
            type: 'Polygon',
            coordinates: formattedGeometry,
          },
        },
        dateRange: {
          name: `Traffic Analysis ${dateRange.from} to ${dateRange.to}`,
          from: dateRange.from,
          to: dateRange.to,
          exclusions: [], // No exclusions by default
        },
        timeSets: [
          {
            name: 'Full Day Analysis',
            timeGroups: [{
              days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
              times: ['00:00-24:00'], // Full day analysis
            }],
          },
        ],
        mapType: 'ORBIS', // Newer map data
        acceptMode: 'AUTO', // Auto-accept results
      };

      // Submit job to TomTom API
      const response = await this.makeRequest<TomTomTrafficDensityResponse>('', {
        method: 'POST',
        body: JSON.stringify(request),
      });

      if (!response.jobId) {
        throw new Error('TomTom API did not return a jobId');
      }

      // Create database record for tracking
      const jobData: CreateTomTomJob = {
        site_id: siteId,
        job_status: 'submitted',
        job_type: 'bulk_import',
        request_payload: request,
        date_range: dateRange,
        submitted_at: new Date().toISOString(),
      };

      const dbJob = await tomTomJobsRepository.create(jobData);

      // Update with TomTom job ID
      await tomTomJobsRepository.update(dbJob.id, {
        tomtom_job_id: response.jobId,
        job_status: 'submitted',
      });

      console.log(`Submitted TomTom job for site ${siteId}: ${response.jobId}`);
      return response.jobId;

    } catch (error) {
      console.error(`Failed to submit TomTom job for site ${siteId}:`, error);
      throw new Error(`TomTom job submission failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Checks the status of a submitted job
   */
  async checkJobStatus(jobId: string): Promise<TomTomJobStatusResponse> {
    try {
      const response = await this.makeRequest<TomTomJobStatusResponse>(`/status/1/${jobId}`);

      // Update database with current status
      const dbJob = await tomTomJobsRepository.findByTomTomJobId(jobId);
      if (dbJob) {
        let newStatus: JobStatus = dbJob.job_status;

        switch (response.jobState) {
          case 'NEW':
          case 'SCHEDULED':
            newStatus = 'submitted';
            break;
          case 'MAPMATCHING':
          case 'READING_GEOBASE':
          case 'CALCULATIONS':
            newStatus = 'processing';
            break;
          case 'DONE':
            newStatus = 'completed';
            break;
          case 'ERROR':
          case 'REJECTED':
            newStatus = 'failed';
            break;
          case 'CANCELLED':
            newStatus = 'cancelled';
            break;
        }

        if (newStatus !== dbJob.job_status) {
          await tomTomJobsRepository.update(dbJob.id, {
            job_status: newStatus,
            ...(response.urls && { response_data: { urls: response.urls } }),
            ...(response.jobState === 'DONE' && { completed_at: new Date().toISOString() }),
          });
        }
      }

      return response;

    } catch (error) {
      console.error(`Failed to check status for TomTom job ${jobId}:`, error);
      throw error;
    }
  }

  /**
   * Downloads the results of a completed job
   */
  async downloadResults(jobId: string): Promise<TomTomTrafficDensityResult> {
    try {
      // First, get the job status to find the download URLs
      const status = await this.checkJobStatus(jobId);

      if (status.jobState !== 'DONE') {
        throw new Error(`Job ${jobId} is not ready. Status: ${status.jobState}`);
      }

      if (!status.urls || status.urls.length === 0) {
        throw new Error(`No download URLs available for job ${jobId}`);
      }

      // Download from the first URL (usually JSON format)
      const downloadUrl = status.urls[0];
      const response = await fetch(downloadUrl);

      if (!response.ok) {
        throw new Error(`Failed to download results: HTTP ${response.status}`);
      }

      const results: TomTomTrafficDensityResult = await response.json();

      // Update database with results
      const dbJob = await tomTomJobsRepository.findByTomTomJobId(jobId);
      if (dbJob) {
        await tomTomJobsRepository.update(dbJob.id, {
          response_data: results,
          completed_at: new Date().toISOString(),
        });
      }

      console.log(`Downloaded results for TomTom job ${jobId}`);
      return results;

    } catch (error) {
      console.error(`Failed to download results for TomTom job ${jobId}:`, error);
      throw error;
    }
  }

  /**
   * Cancels a running job
   */
  async cancelJob(jobId: string): Promise<void> {
    try {
      await this.makeRequest(`/cancel/1/${jobId}`, {
        method: 'POST',
      });

      // Update database status
      const dbJob = await tomTomJobsRepository.findByTomTomJobId(jobId);
      if (dbJob) {
        await tomTomJobsRepository.update(dbJob.id, {
          job_status: 'cancelled',
        });
      }

      console.log(`Cancelled TomTom job ${jobId}`);

    } catch (error) {
      console.error(`Failed to cancel TomTom job ${jobId}:`, error);
      throw error;
    }
  }

  /**
   * Gets job statistics for monitoring
   */
  async getJobStats(): Promise<{
    total: number;
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  }> {
    try {
      const [pending, processing, completed, failed] = await Promise.all([
        tomTomJobsRepository.findByStatus('pending'),
        tomTomJobsRepository.findByStatus('processing'),
        tomTomJobsRepository.findByStatus('completed'),
        tomTomJobsRepository.findByStatus('failed'),
      ]);

      return {
        total: pending.length + processing.length + completed.length + failed.length,
        pending: pending.length,
        processing: processing.length,
        completed: completed.length,
        failed: failed.length,
      };

    } catch (error) {
      console.error('Failed to get job statistics:', error);
      throw error;
    }
  }

  /**
   * Makes an HTTP request to the TomTom API
   */
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}?key=${this.apiKey}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `TomTom API request failed: ${response.status} ${response.statusText}\n${errorText}`
      );
    }

    return response.json();
  }

  /**
   * Validates API configuration
   */
  async validateConfiguration(): Promise<{
    valid: boolean;
    message: string;
    quotaRemaining?: number;
  }> {
    try {
      // Try a simple status check to validate API key
      const testResponse = await this.makeRequest('/status/1/test', {
        method: 'GET',
      });

      return {
        valid: true,
        message: 'TomTom API configuration is valid',
      };

    } catch (error) {
      return {
        valid: false,
        message: `TomTom API configuration error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }
}

// Export singleton instance
export const tomTomClient = new TomTomTrafficDensityClient();

// Export class for testing with custom API keys
export { TomTomTrafficDensityClient };
