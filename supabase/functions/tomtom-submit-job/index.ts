// Traffic Priority Scoring System - TomTom Submit Job Edge Function
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: supabase/functions/tomtom-submit-job/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { TomTomTrafficDensityClient } from '../../../src/lib/tomtom/traffic-density-client.ts';
import { tomTomJobsRepository } from '../../../src/infrastructure/repositories/SiteRepository.ts';

interface SubmitJobRequest {
  siteId: string;
  latitude: number;
  longitude: number;
  dateRange?: {
    from: string;
    to: string;
  };
  options?: {
    radiusMeters?: number;
    shape?: 'square' | 'circle';
  };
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
    const requestBody: SubmitJobRequest = await req.json();

    // Validate required fields
    if (!requestBody.siteId || !requestBody.latitude || !requestBody.longitude) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: siteId, latitude, longitude'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Get site information from database
    const site = await tomTomJobsRepository.findById(requestBody.siteId);
    if (!site) {
      return new Response(
        JSON.stringify({ error: 'Site not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Default date range (Q4 2024 for baseline)
    const dateRange = requestBody.dateRange || {
      from: '2024-10-01',
      to: '2024-12-31'
    };

    // Initialize TomTom client
    const tomTomClient = new TomTomTrafficDensityClient(
      Deno.env.get('TOMTOM_API_KEY')
    );

    // Submit job to TomTom
    const jobId = await tomTomClient.submitJob(
      requestBody.siteId,
      site.site_name || `Site ${requestBody.siteId}`,
      requestBody.latitude,
      requestBody.longitude,
      dateRange,
      requestBody.options
    );

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        jobId,
        message: `TomTom job submitted successfully for site ${requestBody.siteId}`,
        siteId: requestBody.siteId,
        submittedAt: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in tomtom-submit-job:', error);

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
