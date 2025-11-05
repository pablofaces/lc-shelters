// Enhanced Status Transition Hook with Notifications
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'
import { ProjectStatus } from '@/domain/entities/types'
import { NotificationService } from '@/services/NotificationService'

interface StatusTransitionParams {
  projectId: string
  newStatus: ProjectStatus
  notes?: string
}

export function useStatusTransition() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ projectId, newStatus, notes }: StatusTransitionParams) => {
      // Get current project data
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('*, bus_stop:bus_stops_ref(tm_ref, street_name)')
        .eq('id', projectId)
        .single()

      if (projectError) throw projectError

      const oldStatus = project.status
      const busStopId = project.bus_stop?.tm_ref || 'Unknown'

      // Update project status
      const { error: updateError } = await supabase
        .from('projects')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', projectId)

      if (updateError) throw updateError

      // Log activity
      await supabase.from('activity_log').insert({
        entity_type: 'project',
        entity_id: projectId,
        action_type: 'updated',
        description: `Status changed from ${oldStatus} to ${newStatus}${notes ? `: ${notes}` : ''}`,
        metadata: {
          old_status: oldStatus,
          new_status: newStatus,
          notes
        }
      })

      // Send notifications based on status change
      await sendStatusChangeNotifications(projectId, newStatus, oldStatus, busStopId, project)

      return { success: true }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['timeline'] })
    }
  })
}

async function sendStatusChangeNotifications(
  projectId: string,
  newStatus: ProjectStatus,
  oldStatus: ProjectStatus,
  busStopId: string,
  project: any
) {
  // Always send generic status change notification
  await NotificationService.notifyStatusChange(projectId, newStatus, oldStatus, busStopId)

  // Send specific notifications based on new status
  switch (newStatus) {
    case 'PENDING_MAYOR_APPROVAL':
      // Notify mayor that authorization is required
      if (project.tenant_id) {
        // Get mayor user ID from tenant
        const { data: mayor } = await supabase
          .from('tenant_members')
          .select('user_id, users(email)')
          .eq('tenant_id', project.tenant_id)
          .eq('role', 'Mayor')
          .eq('active', true)
          .single()

        if (mayor) {
          await NotificationService.notifyMayorAuthorizationRequired(
            mayor.user_id,
            project.tenant_id,
            projectId,
            busStopId,
            'Council Team'
          )
        }
      }
      break

    case 'ELIGIBILITY_SUBMITTED':
      // Notify Faces that new application submitted
      const { data: tenant } = await supabase
        .from('tenants')
        .select('name')
        .eq('id', project.tenant_id)
        .single()

      await NotificationService.notifyApplicationSubmitted(
        projectId,
        busStopId,
        tenant?.name || 'Council',
        project.priority_score
      )
      break

    case 'FACES_APPROVED':
      // Notify council that Faces approved
      await NotificationService.notifyFacesApproved(
        projectId,
        busStopId,
        project.priority_score || 0
      )
      break

    case 'FACES_REJECTED':
      // Notify council that Faces rejected
      await NotificationService.notifyFacesRejected(
        projectId,
        busStopId,
        'Application did not meet eligibility criteria'
      )
      break

    case 'SURVEY_REQUESTED':
      // Notify about surveyor invitation
      if (project.surveyor_email) {
        await NotificationService.notifySurveyorInvited(
          projectId,
          busStopId,
          project.surveyor_email
        )
      }
      break

    case 'SURVEY_COMPLETED':
      // Notify that survey is ready for review
      await NotificationService.notifySurveySubmitted(
        projectId,
        busStopId,
        project.surveyor_email || 'Surveyor'
      )
      break

    case 'TECHNICAL_PACK_READY':
      // Notify council that technical pack is ready
      await NotificationService.notifyTechnicalPackReady(
        projectId,
        busStopId
      )
      break

    case 'ARCHITECT_INVITED':
      // Notify about architect invitation
      if (project.architect_email) {
        await NotificationService.notifyArchitectInvited(
          projectId,
          busStopId,
          project.architect_email
        )
      }
      break

    case 'ARCHITECT_DRAFT_SUBMITTED':
      // Notify council that PA draft is ready
      await NotificationService.notifyPADraftSubmitted(
        projectId,
        busStopId,
        project.architect_email || 'Architect'
      )
      break

    case 'PA_APPROVED':
    case 'PA_APPROVED_WITH_CONDITIONS':
      // Notify that PA was approved
      await NotificationService.notifyPAApproved(
        projectId,
        busStopId,
        project.pa_reference || 'PA/XXXX/XX'
      )
      break

    case 'INSTALL_SCHEDULED':
      // Notify that installation is scheduled
      if (project.installation_date && project.contractor_name) {
        await NotificationService.notifyInstallationScheduled(
          projectId,
          busStopId,
          new Date(project.installation_date).toLocaleDateString(),
          project.contractor_name
        )
      }
      break

    case 'COMPLETE':
      // Notify that project is complete
      const durationDays = Math.floor(
        (new Date().getTime() - new Date(project.created_at).getTime()) / (1000 * 60 * 60 * 24)
      )
      await NotificationService.notifyProjectCompleted(
        projectId,
        busStopId,
        durationDays
      )
      break
  }
}
