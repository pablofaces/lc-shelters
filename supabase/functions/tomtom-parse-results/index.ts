// Traffic Priority Scoring System - TomTom Parse Results Edge Function
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: supabase/functions/tomtom-parse-results/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { TomTomTrafficDensityClient } from '../../../src/lib/tomtom/traffic-density-client.ts';
import { tomTomJobsRepository, siteTrafficDataRepository, potentialSitesRepository } from '../../../src/infrastructure/repositories/SiteRepository.ts';
import { TomTomResultParser } from '../../../src/lib/tomtom/result-parser.ts';

interface ParseResultsRequest {
  jobId?: string;     // Specific job ID to parse
  maxJobs?: number;   // Maximum completed jobs to parse (default: 5)
  force?: boolean;    // Force parsing even if already processed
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
    const requestBody: ParseResultsRequest = await req.json();
    const maxJobs = requestBody.maxJobs || 5;

    // Initialize TomTom client
    const tomTomClient = new TomTomTrafficDensityClient(
      Deno.env.get('TOMTOM_API_KEY')
    );

    let jobsToParse: any[];

    if (requestBody.jobId) {
      // Parse specific job
      const job = await tomTomJobsRepository.findById(requestBody.jobId);
      if (!job) {
        return new Response(
          JSON.stringify({ error: 'Job not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }
      jobsToParse = [job];
    } else {
      // Parse completed jobs
      const completedJobs = await tomTomJobsRepository.findByStatus('completed');
      jobsToParse = completedJobs.slice(0, maxJobs);
    }

    if (jobsToParse.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No completed jobs to parse',
          parsed: 0
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log(`Parsing results for ${jobsToParse.length} completed TomTom jobs`);

    // Parse results concurrently
    const results = await Promise.allSettled(
      jobsToParse.map(job => parseJobResults(job, tomTomClient))
    );

    // Analyze results
    const successful: Array<{ jobId: string; siteId: string; trafficDataId?: string }> = [];
    const failed: Array<{ jobId: string; error: string }> = [];
    const skipped: string[] = [];

    results.forEach((result, index) => {
      const jobId = jobsToParse[index].id;

      if (result.status === 'fulfilled') {
        successful.push(result.value);
      } else {
        failed.push({
          jobId,
          error: result.reason instanceof Error ? result.reason.message : 'Parse failed'
        });
      }
    });

    console.log(`Results parsing complete: ${successful.length} successful, ${failed.length} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Parsed results for ${jobsToParse.length} jobs`,
        results: {
          total: jobsToParse.length,
          successful: successful.length,
          failed: failed.length,
          skipped: skipped.length,
          successfulParses: successful,
          failedParses: failed,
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
    console.error('Error in tomtom-parse-results:', error);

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
 * Parse results for a single completed job
 */
async function parseJobResults(
  job: any,
  tomTomClient: TomTomTrafficDensityClient
): Promise<{ jobId: string; siteId: string; trafficDataId?: string }> {
  try {
    console.log(`Parsing results for job ${job.id} (TomTom: ${job.tomtom_job_id})`);

    // Check if results already exist in the job record
    let results = job.response_data;

    if (!results) {
      // Download results if not already stored
      console.log(`Downloading results for job ${job.tomtom_job_id}`);
      results = await tomTomClient.downloadResults(job.tomtom_job_id);
    }

    // Validate results structure
    const validation = TomTomResultParser.validateResult(results);
    if (!validation.valid) {
      throw new Error(`Invalid results structure: ${validation.errors.join(', ')}`);
    }

    // Get site information
    const site = await potentialSitesRepository.findById(job.site_id);
    if (!site) {
      throw new Error(`Site ${job.site_id} not found`);
    }

    // Check if traffic data already exists for this site and quarter
    const existingTrafficData = await siteTrafficDataRepository.findBySiteId(site.id, true);
    const existingForQuarter = existingTrafficData.find(data =>
      data.quarter === (job.date_range?.name || 'Q4_2024')
    );

    if (existingForQuarter && !job.force) {
      console.log(`Traffic data already exists for site ${site.id} quarter ${existingForQuarter.quarter}, skipping`);
      return { jobId: job.id, siteId: site.id };
    }

    // Parse traffic data from results
    const trafficData = TomTomResultParser.parseTrafficData(
      results,
      site.latitude,
      site.longitude,
      {
        quarter: job.date_range?.name || 'Q4_2024',
        isBaseline: job.job_type === 'bulk_import',
        isCurrent: true,
      }
    );

    // If this is new data for the site, mark existing data as not current
    if (!existingForQuarter) {
      await siteTrafficDataRepository.markAsNotCurrent(site.id);
    }

    // Save traffic data
    const savedTrafficData = await siteTrafficDataRepository.create({
      site_id: site.id,
      ...trafficData,
    });

    console.log(`Successfully parsed and saved traffic data for site ${site.id}: ${savedTrafficData.id}`);

    return {
      jobId: job.id,
      siteId: site.id,
      trafficDataId: savedTrafficData.id
    };

  } catch (error) {
    console.error(`Error parsing results for job ${job.id}:`, error);

    // Update job with error information
    await tomTomJobsRepository.update(job.id, {
      error_message: error instanceof Error ? error.message : 'Parse failed',
    });

    throw error;
  }
}
