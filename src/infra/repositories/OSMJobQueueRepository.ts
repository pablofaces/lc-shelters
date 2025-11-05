import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  OSMJob,
  OSMJobInsert,
  OSMJobUpdate,
} from '../../domain/entities/osm-enrichment';

export class OSMJobQueueRepository {
  private supabase: SupabaseClient;

  constructor(supabaseUrl?: string, supabaseKey?: string) {
    this.supabase = createClient(
      supabaseUrl || process.env.NEXT_PUBLIC_SUPABASE_URL!,
      supabaseKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }

  /**
   * Create a new job
   */
  async create(data: OSMJobInsert): Promise<OSMJob> {
    const { data: result, error } = await this.supabase
      .from('osm_job_queue')
      .insert(data)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create job: ${error.message}`);
    }

    return result;
  }

  /**
   * Get job by ID
   */
  async getById(id: string): Promise<OSMJob | null> {
    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get job: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all jobs for a site
   */
  async getBySiteId(siteId: string): Promise<OSMJob[]> {
    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .select('*')
      .eq('site_id', siteId)
      .order('submitted_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get jobs for site: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get jobs by status
   */
  async getByStatus(status: OSMJob['job_status']): Promise<OSMJob[]> {
    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .select('*')
      .eq('job_status', status)
      .order('priority', { ascending: false })
      .order('submitted_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get jobs by status: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get pending jobs (ordered by priority)
   */
  async getPendingJobs(limit = 10): Promise<OSMJob[]> {
    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .select('*')
      .eq('job_status', 'pending')
      .order('priority', { ascending: false })
      .order('submitted_at', { ascending: true })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get pending jobs: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get failed jobs ready for retry
   */
  async getJobsForRetry(): Promise<OSMJob[]> {
    const now = new Date().toISOString();

    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .select('*')
      .eq('job_status', 'failed')
      .lte('next_retry_at', now)
      .lt('retry_count', this.supabase.rpc('max_retries'))
      .order('next_retry_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get jobs for retry: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Update job status
   */
  async updateStatus(
    id: string,
    status: OSMJob['job_status'],
    additionalData?: Partial<OSMJob>
  ): Promise<OSMJob> {
    const updateData: any = {
      job_status: status,
      updated_at: new Date().toISOString(),
      ...additionalData,
    };

    // Set timestamps based on status
    if (status === 'processing' && !additionalData?.started_at) {
      updateData.started_at = new Date().toISOString();
    } else if (status === 'completed' && !additionalData?.completed_at) {
      updateData.completed_at = new Date().toISOString();
    } else if (status === 'failed' && !additionalData?.failed_at) {
      updateData.failed_at = new Date().toISOString();
    }

    const { data: result, error } = await this.supabase
      .from('osm_job_queue')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update job status: ${error.message}`);
    }

    return result;
  }

  /**
   * Update job progress
   */
  async updateProgress(
    id: string,
    completedQueries: number,
    failedQueries: number = 0
  ): Promise<OSMJob> {
    const { data: result, error } = await this.supabase
      .from('osm_job_queue')
      .update({
        completed_queries: completedQueries,
        failed_queries: failedQueries,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update job progress: ${error.message}`);
    }

    return result;
  }

  /**
   * Mark job as failed and schedule retry
   */
  async markFailed(
    id: string,
    errorMessage: string,
    errorDetails?: Record<string, any>
  ): Promise<OSMJob> {
    const job = await this.getById(id);
    if (!job) {
      throw new Error(`Job ${id} not found`);
    }

    const retryCount = (job.retry_count || 0) + 1;
    const maxRetries = job.max_retries || 3;

    // Calculate next retry time (exponential backoff)
    const nextRetryAt = new Date();
    nextRetryAt.setMinutes(nextRetryAt.getMinutes() + Math.pow(2, retryCount) * 5);

    const updateData: any = {
      job_status: 'failed',
      error_message: errorMessage,
      error_details: errorDetails,
      retry_count: retryCount,
      failed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Only set next_retry_at if we haven't exceeded max retries
    if (retryCount < maxRetries) {
      updateData.next_retry_at = nextRetryAt.toISOString();
    }

    const { data: result, error } = await this.supabase
      .from('osm_job_queue')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to mark job as failed: ${error.message}`);
    }

    return result;
  }

  /**
   * Update job with result data
   */
  async updateResult(id: string, resultData: Record<string, any>): Promise<OSMJob> {
    const { data: result, error } = await this.supabase
      .from('osm_job_queue')
      .update({
        result_data: resultData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update job result: ${error.message}`);
    }

    return result;
  }

  /**
   * Cancel a job
   */
  async cancel(id: string): Promise<OSMJob> {
    return this.updateStatus(id, 'cancelled');
  }

  /**
   * Delete a job
   */
  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('osm_job_queue')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete job: ${error.message}`);
    }
  }

  /**
   * Get job statistics
   */
  async getStatistics(): Promise<{
    total: number;
    pending: number;
    processing: number;
    completed: number;
    failed: number;
    cancelled: number;
  }> {
    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .select('job_status');

    if (error) {
      throw new Error(`Failed to get job statistics: ${error.message}`);
    }

    const stats = {
      total: data?.length || 0,
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
    };

    data?.forEach((job) => {
      stats[job.job_status as keyof typeof stats]++;
    });

    return stats;
  }

  /**
   * Clean up old completed jobs
   */
  async cleanupOldJobs(daysOld = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .delete()
      .in('job_status', ['completed', 'cancelled'])
      .lt('completed_at', cutoffDate.toISOString())
      .select();

    if (error) {
      throw new Error(`Failed to cleanup old jobs: ${error.message}`);
    }

    return data?.length || 0;
  }

  /**
   * Get all jobs (with pagination)
   */
  async getAll(limit = 100, offset = 0): Promise<OSMJob[]> {
    const { data, error } = await this.supabase
      .from('osm_job_queue')
      .select('*')
      .order('submitted_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw new Error(`Failed to get all jobs: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Count total jobs
   */
  async count(): Promise<number> {
    const { count, error } = await this.supabase
      .from('osm_job_queue')
      .select('*', { count: 'exact', head: true });

    if (error) {
      throw new Error(`Failed to count jobs: ${error.message}`);
    }

    return count || 0;
  }
}
