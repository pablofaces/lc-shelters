// Traffic Priority Scoring System - TomTom Poll Status Edge Function
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: supabase/functions/tomtom-poll-status/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { TomTomTrafficDensityClient } from '../../../src/lib/tomtom/traffic-density-client.ts';
import { tomTomJobsRepository } from '../../../src/infrastructure/repositories/SiteRepository.ts';

interface PollStatusRequest {
  jobIds?: string[]; // Specific job IDs to poll (optional)
  maxJobs?: number;  // Maximum jobs to poll (default: 10)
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
    const requestBody: PollStatusRequest = await req.json();
    const maxJobs = requestBody.maxJobs || 10;

    // Initialize TomTom client
    const tomTomClient = new TomTomTrafficDensityClient(
      Deno.env.get('TOMTOM_API_KEY')
    );

    let jobsToPoll: any[];

    if (requestBody.jobIds && requestBody.jobIds.length > 0) {
      // Poll specific jobs
      const jobPromises = requestBody.jobIds.map(id => tomTomJobsRepository.findById(id));
      const jobs = await Promise.all(jobPromises);
      jobsToPoll = jobs.filter(job => job && job.job_status === 'processing');
    } else {
      // Poll processing jobs
      jobsToPoll = await tomTomJobsRepository.findByStatus('processing');
      jobsToPoll = jobsToPoll.slice(0, maxJobs);
    }

    if (jobsToPoll.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No jobs to poll',
          polled: 0,
          updated: 0
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log(`Polling status for ${jobsToPoll.length} TomTom jobs`);

    // Poll job statuses concurrently
    const pollPromises = jobsToPoll.map(async (job) => {
      try {
        const status = await tomTomClient.checkJobStatus(job.tomtom_job_id);
        return { job, status, success: true };
      } catch (error) {
        console.error(`Failed to poll job ${job.id}:`, error);
        return {
          job,
          error: error instanceof Error ? error.message : 'Poll failed',
          success: false
        };
      }
    });

    const pollResults = await Promise.all(pollPromises);

    // Process results and update database
    const updates: Array<{ jobId: string; newStatus: string }> = [];
    const completed: string[] = [];
    const failed: string[] = [];
    const stillProcessing: string[] = [];

    for (const result of pollResults) {
      if (!result.success) {
        failed.push(result.job.id);
        continue;
      }

      const { job, status } = result;
      let newStatus = job.job_status;

      switch (status.jobState) {
        case 'DONE':
          newStatus = 'completed';
          completed.push(job.id);
          break;
        case 'ERROR':
        case 'REJECTED':
          newStatus = 'failed';
          failed.push(job.id);
          break;
        case 'CANCELLED':
          newStatus = 'cancelled';
          break;
        default:
          // Still processing
          stillProcessing.push(job.id);
          break;
      }

      if (newStatus !== job.job_status) {
        await tomTomJobsRepository.update(job.id, {
          job_status: newStatus,
          response_data: status,
          completed_at: newStatus === 'completed' ? new Date().toISOString() : undefined,
        });

        updates.push({
          jobId: job.id,
          newStatus,
        });
      }
    }

    console.log(`Poll complete: ${updates.length} updated, ${completed.length} completed, ${failed.length} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Polled ${jobsToPoll.length} jobs`,
        results: {
          polled: jobsToPoll.length,
          updated: updates.length,
          completed: completed.length,
          failed: failed.length,
          stillProcessing: stillProcessing.length,
          updates,
          completedJobs: completed,
          failedJobs: failed,
        },
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in tomtom-poll-status:', error);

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
