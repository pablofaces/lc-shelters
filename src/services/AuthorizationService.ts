import { supabase } from '@/integrations/supabase/client'
import { Result } from '@/domain/Result'
import type { ResultType } from '@/domain/Result'
import { ApplicationAuthorization, UserRole } from '@/domain/entities/legal'

export class AuthorizationService {
  /**
   * Check if user has permission to submit applications
   */
  static async canSubmitApplication(userId: string, tenantId: string): Promise<Result<boolean>> {
    try {
      const { data, error} = await supabase
        .from('tenant_members')
        .select('role')
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .eq('active', true)
        .single()

      if (error) {
        return Result.fail(error.message)
      }

      // Only Executive Secretary can submit applications
      const canSubmit = data.role === 'Executive_Secretary'
      return Result.ok(canSubmit)
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }

  /**
   * Get the Mayor for a tenant (for authorization)
   */
  static async getMayorForTenant(tenantId: string): Promise<Result<{ user_id: string; email: string }>> {
    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .select(`
          user_id,
          users:user_id (
            email
          )
        `)
        .eq('tenant_id', tenantId)
        .eq('role', 'Mayor')
        .eq('active', true)
        .single()

      if (error) {
        return Result.fail('No active Mayor found for this council. Please assign a Mayor before submitting applications.')
      }

      if (!data || !data.users) {
        return Result.fail('Mayor user data not found')
      }

      return Result.ok({
        user_id: data.user_id,
        email: (data.users as any).email
      })
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }

  /**
   * Create authorization request when Executive Secretary submits application
   */
  static async createAuthorizationRequest(params: {
    projectId: string
    tenantId: string
    submittedByUserId: string
    submittedByRole: UserRole
    requiresAuthorizationByUserId: string
    requiresAuthorizationByRole: UserRole
    councilResolutionNumber?: string
    councilResolutionDate?: string
    legalDisclaimersAccepted: boolean
    rollingAgreementAcknowledged: boolean
    submissionIpAddress?: string
  }): Promise<Result<ApplicationAuthorization>> {
    try {
      // Set expiry to 7 days from now
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      const { data, error } = await supabase
        .from('application_authorizations')
        .insert({
          project_id: params.projectId,
          tenant_id: params.tenantId,
          submitted_by_user_id: params.submittedByUserId,
          submitted_by_role: params.submittedByRole,
          submitted_at: new Date().toISOString(),
          submission_ip_address: params.submissionIpAddress,
          requires_authorization_by_user_id: params.requiresAuthorizationByUserId,
          requires_authorization_by_role: params.requiresAuthorizationByRole,
          authorization_status: 'pending_mayor_approval',
          legal_disclaimers_accepted: params.legalDisclaimersAccepted,
          rolling_agreement_acknowledged: params.rollingAgreementAcknowledged,
          council_resolution_number: params.councilResolutionNumber,
          council_resolution_date: params.councilResolutionDate,
          expires_at: expiresAt.toISOString()
        })
        .select()
        .single()

      if (error) {
        return Result.fail(error.message)
      }

      return Result.ok(data as ApplicationAuthorization)
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }

  /**
   * Authorize application (Mayor action)
   */
  static async authorizeApplication(params: {
    authorizationId: string
    authorizedByUserId: string
    authorizationNotes?: string
    authorizationIpAddress?: string
  }): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('application_authorizations')
        .update({
          authorization_status: 'approved',
          authorized_by_user_id: params.authorizedByUserId,
          authorized_at: new Date().toISOString(),
          authorization_ip_address: params.authorizationIpAddress,
          authorization_notes: params.authorizationNotes
        })
        .eq('id', params.authorizationId)

      if (error) {
        return Result.fail(error.message)
      }

      return Result.ok(undefined)
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }

  /**
   * Reject application (Mayor action)
   */
  static async rejectApplication(params: {
    authorizationId: string
    rejectionReason: string
  }): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('application_authorizations')
        .update({
          authorization_status: 'rejected',
          rejection_reason: params.rejectionReason,
          rejected_at: new Date().toISOString()
        })
        .eq('id', params.authorizationId)

      if (error) {
        return Result.fail(error.message)
      }

      return Result.ok(undefined)
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }

  /**
   * Get pending authorizations for a user (Mayor)
   */
  static async getPendingAuthorizationsForUser(userId: string): Promise<Result<ApplicationAuthorization[]>> {
    try {
      const { data, error } = await supabase
        .from('application_authorizations')
        .select(`
          *,
          projects (
            id,
            bus_stop_id,
            status,
            bus_stops (
              tm_ref,
              street_name,
              locality
            )
          ),
          submitted_by:submitted_by_user_id (
            email
          )
        `)
        .eq('requires_authorization_by_user_id', userId)
        .eq('authorization_status', 'pending_mayor_approval')
        .order('submitted_at', { ascending: false })

      if (error) {
        return Result.fail(error.message)
      }

      return Result.ok(data as any)
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }

  /**
   * Get authorization for a project
   */
  static async getAuthorizationForProject(projectId: string): Promise<Result<ApplicationAuthorization | null>> {
    try {
      const { data, error } = await supabase
        .from('application_authorizations')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error) {
        return Result.fail(error.message)
      }

      return Result.ok(data as ApplicationAuthorization | null)
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }

  /**
   * Create task for Mayor to authorize application
   */
  static async createAuthorizationTask(params: {
    projectId: string
    tenantId: string
    mayorUserId: string
    executiveSecretaryUserId: string
    busStopId: string
  }): Promise<Result<void>> {
    try {
      // Check if a task already exists for this project to prevent duplicates
      const { data: existingTasks, error: checkError } = await supabase
        .from('project_comments')
        .select('id')
        .eq('project_id', params.projectId)
        .eq('is_task', true)
        .eq('comment_type', 'PA_RESPONSE_NEEDED')
        .in('task_status', ['pending', 'in_progress'])

      if (checkError) {
        return Result.fail(checkError.message)
      }

      // If a pending task already exists, don't create a duplicate
      if (existingTasks && existingTasks.length > 0) {
        console.log('Authorization task already exists for project:', params.projectId)
        return Result.ok(undefined)
      }

      const dueDate = new Date()
      dueDate.setDate(dueDate.getDate() + 7) // 7 days to authorize

      const { error } = await supabase
        .from('project_comments')
        .insert({
          project_id: params.projectId,
          user_id: params.executiveSecretaryUserId, // Created by Executive Secretary
          tenant_id: params.tenantId,
          comment_text: 'Application requires Mayor authorization before submission to Faces NGO. Please review the eligibility criteria and legal disclaimers.',
          comment_type: 'PA_RESPONSE_NEEDED',
          visibility: 'internal',
          is_task: true,
          task_status: 'pending',
          priority: 'critical',
          due_date: dueDate.toISOString(),
          assigned_to_tenant_id: params.tenantId
        })

      if (error) {
        return Result.fail(error.message)
      }

      return Result.ok(undefined)
    } catch (error: any) {
      return Result.fail(error.message)
    }
  }
}
