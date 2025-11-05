import { useQuery } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "./useTenant"
import { DEFAULT_WORKFLOW_STAGES } from "@/components/dashboard"

export function useDashboardData() {
  const { currentTenant } = useTenant()

  return useQuery({
    queryKey: ['dashboard', currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant?.tenant_id) {
        throw new Error('No tenant selected')
      }

      // Fetch projects for this tenant
      const { data: projects, error } = await supabase
        .from('projects')
        .select('*')
        .eq('tenant_id', currentTenant.tenant_id)

      if (error) throw error

      // Calculate workflow stage counts
      const stageCounts = DEFAULT_WORKFLOW_STAGES.map(stage => ({
        ...stage,
        count: projects?.filter(p => stage.statuses.includes(p.status)).length || 0
      }))

      // Calculate urgent actions
      const mayorApprovalsCount = projects?.filter(p => p.status === 'PENDING_MAYOR_APPROVAL').length || 0
      
      // Get overdue tasks count (simplified for now)
      const { data: tasks } = await supabase
        .from('project_comments')
        .select('*')
        .eq('tenant_id', currentTenant.tenant_id)
        .eq('is_task', true)
        .eq('task_status', 'pending')
        .lt('due_date', new Date().toISOString())

      const overdueTasksCount = tasks?.length || 0

      // Get expiring surveys (within 7 days)
      const sevenDaysFromNow = new Date()
      sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7)
      
      const { data: surveys } = await supabase
        .from('surveyor_invitations')
        .select('*, projects!inner(*)')
        .eq('projects.tenant_id', currentTenant.tenant_id)
        .eq('status', 'pending')
        .lt('expires_at', sevenDaysFromNow.toISOString())
        .gt('expires_at', new Date().toISOString())

      const expiringSurveysCount = surveys?.length || 0

      // Calculate portfolio stats (simplified)
      const installedCount = projects?.filter(p => ['INSTALLED', 'COMPLETE'].includes(p.status)).length || 0
      const inProgressCount = projects?.filter(p => 
        ['INSTALL_SCHEDULED', 'INSTALL_IN_PROGRESS', 'CIVIL_WORKS_IN_PROGRESS', 'CIVIL_WORKS_DONE'].includes(p.status)
      ).length || 0
      const approvedCount = projects?.filter(p => 
        ['FACES_APPROVED', 'DNO_APPROVED', 'PA_APPROVED', 'CERTIFIED'].includes(p.status)
      ).length || 0
      const inApplicationCount = projects?.filter(p => 
        !['INSTALLED', 'COMPLETE', 'INSTALL_SCHEDULED', 'INSTALL_IN_PROGRESS', 
          'CIVIL_WORKS_IN_PROGRESS', 'CIVIL_WORKS_DONE', 'FACES_APPROVED', 
          'DNO_APPROVED', 'PA_APPROVED', 'CERTIFIED'].includes(p.status)
      ).length || 0

      // Get total bus stops for this tenant
      const { count: totalBusStops } = await supabase
        .from('bus_stop_refs')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', currentTenant.tenant_id)

      const coveragePercentage = totalBusStops ? Math.round((installedCount / totalBusStops) * 100) : 0

      return {
        workflowStages: stageCounts,
        urgentActions: {
          mayorApprovalsCount,
          overdueTasksCount,
          expiringSurveysCount,
          missingDocumentsCount: 0 // TODO: Implement
        },
        portfolioStats: {
          installed: installedCount,
          in_progress: inProgressCount,
          approved: approvedCount,
          in_application: inApplicationCount,
          no_shelter: (totalBusStops || 0) - (projects?.length || 0),
          rejected: projects?.filter(p => ['FACES_REJECTED', 'PA_REFUSED'].includes(p.status)).length || 0,
          total_bus_stops: totalBusStops || 0,
          coverage_percentage: coveragePercentage
        },
        stats: {
          total: projects?.length || 0,
          active: projects?.filter(p => !p.completed_at).length || 0,
          completed: projects?.filter(p => p.completed_at).length || 0
        }
      }
    },
    enabled: !!currentTenant?.tenant_id,
    refetchInterval: 30000 // Refetch every 30 seconds
  })
}
