import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  AlertCircle, 
  Clock, 
  FileWarning, 
  UserCheck,
  ChevronRight
} from "lucide-react"
import { cn } from "@/lib/utils"

interface UrgentAction {
  id: string
  type: 'mayor_approval' | 'overdue_task' | 'expiring_survey' | 'missing_document'
  title: string
  count: number
  description: string
  link: string
  icon: React.ComponentType<{ className?: string }>
  color: string
}

interface UrgentActionsPanelProps {
  actions: UrgentAction[]
  isLoading?: boolean
}

export function UrgentActionsPanel({ actions, isLoading }: UrgentActionsPanelProps) {
  const navigate = useNavigate()

  // Filter to only show actions with count > 0
  const urgentActions = actions.filter(action => action.count > 0)

  if (isLoading) {
    return (
      <Card className="border-red-200 bg-red-50/50">
        <CardHeader>
          <CardTitle className="text-red-700 flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Urgent Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </CardContent>
      </Card>
    )
  }

  if (urgentActions.length === 0) {
    return (
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-100 shadow-sm">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-green-500 flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-green-900">All Clear!</h3>
          </div>
          <p className="text-sm text-green-700 ml-13">
            No urgent actions required at this time.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-red-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="p-6 border-b border-red-50 bg-gradient-to-r from-red-50 to-orange-50">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center shadow-sm">
            <AlertCircle className="h-5 w-5 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-red-900">Requires Attention</h3>
        </div>
        <p className="text-sm text-red-700 ml-13">
          {urgentActions.length} item{urgentActions.length !== 1 ? 's' : ''} need{urgentActions.length === 1 ? 's' : ''} your immediate action
        </p>
      </div>
      <div className="p-6 space-y-2">
        {urgentActions.map((action) => {
          const Icon = action.icon

          return (
            <button
              key={action.id}
              onClick={() => navigate(action.link)}
              className={cn(
                "group w-full flex items-center gap-4 p-4 rounded-xl transition-all",
                "hover:shadow-md hover:-translate-y-0.5 cursor-pointer text-left duration-200",
                "bg-gray-50 hover:bg-white border border-gray-100 hover:border-gray-200"
              )}
            >
              {/* Icon */}
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm",
                "group-hover:scale-110 transition-transform duration-200",
                action.color
              )}>
                <Icon className="h-6 w-6 text-white" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-gray-900">{action.title}</span>
                  <span className="px-2 py-0.5 text-xs font-bold bg-red-500 text-white rounded-full">
                    {action.count}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {action.description}
                </p>
              </div>

              {/* Arrow */}
              <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 group-hover:translate-x-1 transition-all flex-shrink-0" />
            </button>
          )
        })}

        {/* View All Button */}
        {urgentActions.length > 3 && (
          <button
            onClick={() => navigate('/app/tasks?filter=urgent')}
            className="w-full mt-4 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm transition-colors"
          >
            View All Urgent Items
          </button>
        )}
      </div>
    </div>
  )
}

// Helper function to generate urgent actions from data
export function generateUrgentActions(data: {
  mayorApprovalsCount: number
  overdueTasksCount: number
  expiringSurveysCount: number
  missingDocumentsCount: number
}): UrgentAction[] {
  return [
    {
      id: 'mayor_approval',
      type: 'mayor_approval',
      title: 'Mayor Approval Needed',
      count: data.mayorApprovalsCount,
      description: 'Applications awaiting mayor authorization',
      link: '/app/mayor-approvals',
      icon: UserCheck,
      color: 'bg-purple-500'
    },
    {
      id: 'overdue_tasks',
      type: 'overdue_task',
      title: 'Overdue Tasks',
      count: data.overdueTasksCount,
      description: 'Tasks past their due date',
      link: '/app/tasks?filter=overdue',
      icon: Clock,
      color: 'bg-red-500'
    },
    {
      id: 'expiring_surveys',
      type: 'expiring_survey',
      title: 'Expiring Surveys',
      count: data.expiringSurveysCount,
      description: 'Survey invitations expiring within 7 days',
      link: '/app/projects?filter=survey_expiring',
      icon: AlertCircle,
      color: 'bg-orange-500'
    },
    {
      id: 'missing_documents',
      type: 'missing_document',
      title: 'Missing Documents',
      count: data.missingDocumentsCount,
      description: 'Projects with required documents missing',
      link: '/app/projects?filter=missing_docs',
      icon: FileWarning,
      color: 'bg-yellow-600'
    }
  ]
}
