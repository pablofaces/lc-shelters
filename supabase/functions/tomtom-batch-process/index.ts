// Traffic Priority Scoring System - TomTom Batch Process Edge Function
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: supabase/functions/tomtom-batch-process/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { TomTomTrafficDensityClient } from '../../../src/lib/tomtom/traffic-density-client.ts';
import { tomTomJobsRepository, siteTrafficDataRepository, potentialSitesRepository } from '../../../src/infrastructure/repositories/SiteRepository.ts';
import { TomTomResultParser } from '../../../src/lib/tomtom/result-parser.ts';

interface BatchProcessRequest {
  maxJobs?: number; // Maximum jobs to process (default: 5)
  force?: boolean;  // Force processing even if at limit
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Validate request method
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        {
          status: 405,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Parse request body
    const requestBody: BatchProcessRequest = await req.json();
    const maxJobs = requestBody.maxJobs || 5;

    // Initialize TomTom client
    const tomTomClient = new TomTomTrafficDensityClient(
      Deno.env.get('TOMTOM_API_KEY')
    );

    // Get pending jobs (limit to maxJobs)
    const pendingJobs = await tomTomJobsRepository.findPending(maxJobs);

    if (pendingJobs.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No pending jobs to process',
          processed: 0,
          totalPending: 0
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log(`Processing ${pendingJobs.length} TomTom jobs`);

    // Process jobs concurrently (with rate limiting)
    const results = await Promise.allSettled(
      pendingJobs.map(job => processJob(job, tomTomClient))
    );

    // Analyze results
    const successful: string[] = [];
    const failed: Array<{ jobId: string; error: string }> = [];
    const skipped: string[] = [];

    results.forEach((result, index) => {
      const jobId = pendingJobs[index].id;

      if (result.status === 'fulfilled') {
        successful.push(jobId);
      } else {
        failed.push({
          jobId,
          error: result.reason instanceof Error ? result.reason.message : 'Unknown error'
        });
      }
    });

    console.log(`Batch processing complete: ${successful.length} successful, ${failed.length} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${pendingJobs.length} jobs`,
        results: {
          total: pendingJobs.length,
          successful: successful.length,
          failed: failed.length,
          skipped: skipped.length,
          successfulJobs: successful,
          failedJobs: failed,
          skippedJobs: skipped
        },
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in tomtom-batch-process:', error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Internal server error',
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

/**
 * Process a single TomTom job
 */
async function processJob(job: any, tomTomClient: TomTomTrafficDensityClient): Promise<void> {
  try {
    console.log(`Processing job ${job.id} for site ${job.site_id}`);

    // Check current job status
    const status = await tomTomClient.checkJobStatus(job.tomtom_job_id);

    if (status.jobState === 'DONE') {
      // Job is complete, download results
      console.log(`Job ${job.tomtom_job_id} is complete, downloading results`);

      const results = await tomTomClient.downloadResults(job.tomtom_job_id);

      // Get site information
      const site = await potentialSitesRepository.findById(job.site_id);
      if (!site) {
        throw new Error(`Site ${job.site_id} not found`);
      }

      // Parse traffic data
      const trafficData = TomTomResultParser.parseTrafficData(
        results,
        site.latitude,
        site.longitude,
        {
          quarter: job.date_range?.name || 'Q4_2024',
          isBaseline: true,
          isCurrent: true,
        }
      );

      // Mark existing data as not current
      await siteTrafficDataRepository.markAsNotCurrent(job.site_id);

      // Save new traffic data
      await siteTrafficDataRepository.create({
        site_id: job.site_id,
        ...trafficData,
      });

      console.log(`Successfully processed traffic data for site ${job.site_id}`);

    } else if (status.jobState === 'ERROR' || status.jobState === 'REJECTED') {
      // Job failed, update status
      console.error(`Job ${job.tomtom_job_id} failed with status: ${status.jobState}`);

      await tomTomJobsRepository.update(job.id, {
        job_status: 'failed',
        response_data: { error: status },
      });

    } else {
      // Job still processing, just update status
      console.log(`Job ${job.tomtom_job_id} still processing: ${status.jobState}`);
    }

  } catch (error) {
    console.error(`Error processing job ${job.id}:`, error);

    // Increment attempt counter
    await tomTomJobsRepository.incrementAttempts(job.id);

    // Mark as failed if max attempts reached
    const updatedJob = await tomTomJobsRepository.findById(job.id);
    if (updatedJob && updatedJob.processing_attempts >= updatedJob.max_attempts) {
      await tomTomJobsRepository.update(job.id, {
        job_status: 'failed',
        error_message: error instanceof Error ? error.message : 'Processing failed',
      });
    }

    throw error;
  }
}
