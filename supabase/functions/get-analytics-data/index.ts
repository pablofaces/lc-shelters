// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

interface AnalyticsRequest {
  dateFrom?: string
  dateTo?: string
  council?: string
}

interface AnalyticsResponse {
  totalProjects: number
  completedProjects: number
  activeProjects: number
  avgProcessingDays: number
  councils: Array<{ id: string, name: string }>
  statusDistribution: Array<{ name: string, value: number, color: string }>
  councilPerformance: Array<{ name: string, completed: number, active: number, pending: number }>
  monthlyTrends: Array<{ month: string, submissions: number }>
  timelineAnalysis: Array<{ date: string, avgDays: number }>
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }
    })
  }

  try {
    const { dateFrom, dateTo, council }: AnalyticsRequest = await req.json()

    // Build date filter
    let dateFilter = ''
    if (dateFrom && dateTo) {
      dateFilter = `AND created_at >= '${dateFrom}' AND created_at <= '${dateTo}'`
    } else if (dateFrom) {
      dateFilter = `AND created_at >= '${dateFrom}'`
    } else if (dateTo) {
      dateFilter = `AND created_at <= '${dateTo}'`
    }

    // Build council filter
    let councilFilter = ''
    if (council) {
      councilFilter = `AND tenant_id = '${council}'`
    }

    // Get total projects count
    const { count: totalProjects } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .filter('created_at', 'gte', dateFrom || '2020-01-01')
      .filter('created_at', 'lte', dateTo || new Date().toISOString())

    // Get completed projects
    const { count: completedProjects } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .in('status', ['INSTALLED', 'COMPLETE'])

    // Get active projects (not completed)
    const { count: activeProjects } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .not('status', 'in', '("INSTALLED","COMPLETE")')

    // Calculate average processing time (simplified - from creation to completion)
    const { data: completedProjectData } = await supabase
      .from('projects')
      .select('created_at, updated_at, status')
      .in('status', ['INSTALLED', 'COMPLETE'])
      .not('created_at', 'is', null)

    let avgProcessingDays = 0
    if (completedProjectData && completedProjectData.length > 0) {
      const totalDays = completedProjectData.reduce((sum, project) => {
        const created = new Date(project.created_at)
        const completed = project.status === 'INSTALLED' || project.status === 'COMPLETE'
          ? new Date(project.updated_at || project.created_at)
          : new Date()
        const days = Math.max(1, Math.ceil((completed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)))
        return sum + days
      }, 0)
      avgProcessingDays = Math.round(totalDays / completedProjectData.length)
    }

    // Get councils list
    const { data: councils } = await supabase
      .from('tenants')
      .select('id, name')
      .order('name')

    // Status distribution
    const { data: statusData } = await supabase
      .from('projects')
      .select('status')

    const statusCounts: Record<string, number> = {}
    statusData?.forEach(project => {
      statusCounts[project.status] = (statusCounts[project.status] || 0) + 1
    })

    const statusColors: Record<string, string> = {
      'DRAFT': '#94a3b8',
      'AWAITING_FACES_APPROVAL': '#fbbf24',
      'ELIGIBILITY_REVIEW_REQUESTED': '#f59e0b',
      'ELIGIBILITY_REVIEW_SUBMITTED': '#d97706',
      'FACES_APPROVED': '#22c55e',
      'FACES_REJECTED': '#ef4444',
      'SURVEY_REQUESTED': '#3b82f6',
      'SURVEY_COMPLETED': '#1d4ed8',
      'POSITIONING_COMPLETED': '#7c3aed',
      'ARCHITECT_ENGAGED': '#a855f7',
      'PLANNING_APPLICATION_SUBMITTED': '#ec4899',
      'PLANNING_DECISION_REQUESTED': '#f97316',
      'PLANNING_DECISION_RECEIVED': '#ea580c',
      'DECISION_NOTICE_UPLOADED': '#dc2626',
      'DNO_SUBMITTED': '#059669',
      'DNO_APPROVED': '#047857',
      'CIVIL_WORKS_IN_PROGRESS': '#0891b2',
      'CIVIL_WORKS_DONE': '#0e7490',
      'CERTIFIED': '#0369a1',
      'INSTALL_SCHEDULED': '#0284c7',
      'INSTALLED': '#16a34a',
      'COMPLETE': '#15803d'
    }

    const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
      name: status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()),
      value: count,
      color: statusColors[status] || '#6b7280'
    }))

    // Council performance
    const { data: councilData } = await supabase
      .from('projects')
      .select(`
        tenant_id,
        status,
        tenants!inner(name)
      `)

    const councilStats: Record<string, { name: string, completed: number, active: number, pending: number }> = {}

    councilData?.forEach(project => {
      const councilId = project.tenant_id
      const councilName = (project.tenants as any)?.name || 'Unknown'

      if (!councilStats[councilId]) {
        councilStats[councilId] = { name: councilName, completed: 0, active: 0, pending: 0 }
      }

      if (['INSTALLED', 'COMPLETE'].includes(project.status)) {
        councilStats[councilId].completed++
      } else if (['AWAITING_FACES_APPROVAL', 'ELIGIBILITY_REVIEW_REQUESTED', 'ELIGIBILITY_REVIEW_SUBMITTED', 'DRAFT'].includes(project.status)) {
        councilStats[councilId].pending++
      } else {
        councilStats[councilId].active++
      }
    })

    const councilPerformance = Object.values(councilStats)

    // Monthly trends (last 12 months)
    const monthlyTrends = []
    const now = new Date()
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1)
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0)

      const { count } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', startOfMonth.toISOString())
        .lte('created_at', endOfMonth.toISOString())

      monthlyTrends.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        submissions: count || 0
      })
    }

    // Timeline analysis (simplified - processing time trends)
    const timelineAnalysis = []
    for (let i = 29; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)

      const { data: dayProjects } = await supabase
        .from('projects')
        .select('created_at, updated_at, status')
        .in('status', ['INSTALLED', 'COMPLETE'])
        .gte('updated_at', date.toISOString().split('T')[0])
        .lte('updated_at', new Date(date.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0])

      let avgDays = 0
      if (dayProjects && dayProjects.length > 0) {
        const totalDays = dayProjects.reduce((sum, project) => {
          const created = new Date(project.created_at)
          const completed = new Date(project.updated_at || project.created_at)
          const days = Math.max(1, Math.ceil((completed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)))
          return sum + days
        }, 0)
        avgDays = Math.round(totalDays / dayProjects.length)
      }

      timelineAnalysis.push({
        date: date.toISOString().split('T')[0],
        avgDays
      })
    }

    const response: AnalyticsResponse = {
      totalProjects: totalProjects || 0,
      completedProjects: completedProjects || 0,
      activeProjects: activeProjects || 0,
      avgProcessingDays,
      councils: councils || [],
      statusDistribution,
      councilPerformance,
      monthlyTrends,
      timelineAnalysis
    }

    return new Response(
      JSON.stringify(response),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      }
    )

  } catch (error) {
    console.error('Analytics error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      }
    )
  }
})
