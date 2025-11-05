import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Target, CheckCircle2, Circle, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

interface Milestone {
  id: string
  name: string
  status: 'pending' | 'in_progress' | 'completed'
  progress: number
  projectCount: number
  dueDate?: string
  color: string
}

interface MilestoneWindowProps {
  milestones: Milestone[]
  isLoading?: boolean
}

export function MilestoneWindow({ milestones, isLoading }: MilestoneWindowProps) {
  const navigate = useNavigate()

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />
      case 'in_progress':
        return <Circle className="h-4 w-4 text-blue-600 fill-blue-600" />
      default:
        return <Circle className="h-4 w-4 text-gray-400" />
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">Milestones</h3>
          </div>
        </div>
        <div className="p-5">
          <div className="text-sm text-gray-500">Loading milestones...</div>
        </div>
      </div>
    )
  }

  if (milestones.length === 0) {
    return (
      <div className="bg-white border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">Milestones</h3>
          </div>
        </div>
        <div className="p-5">
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">No milestones defined</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">Milestones</h3>
          </div>
          <span className="text-xs text-gray-500">{milestones.length} active</span>
        </div>
      </div>

      {/* Milestone List */}
      <div className="divide-y divide-gray-100">
        {milestones.map((milestone) => (
          <button
            key={milestone.id}
            onClick={() => navigate(`/app/projects?status=${milestone.id}`)}
            className="w-full px-5 py-4 hover:bg-gray-50 transition-colors text-left group"
          >
            <div className="flex items-start gap-3">
              {/* Status Icon */}
              <div className="mt-0.5">
                {getStatusIcon(milestone.status)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-900 font-medium group-hover:text-blue-600 transition-colors">
                    {milestone.name}
                  </p>
                  <span className="text-xs text-gray-500 ml-2">
                    {milestone.projectCount} projects
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">Progress</span>
                    <span className="font-medium text-gray-900">{milestone.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={cn("h-full transition-all duration-300", milestone.color)}
                      style={{ width: `${milestone.progress}%` }}
                    />
                  </div>
                </div>

                {/* Due Date */}
                {milestone.dueDate && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <Clock className="h-3.5 w-3.5 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      Due {new Date(milestone.dueDate).toLocaleDateString('en-GB', { 
                        day: 'numeric', 
                        month: 'short' 
                      })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-gray-200 bg-gray-50">
        <button
          onClick={() => navigate('/app/projects')}
          className="text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          View all projects →
        </button>
      </div>
    </div>
  )
}

// Default milestones based on workflow stages
export const DEFAULT_MILESTONES: Milestone[] = [
  {
    id: 'mayor-approval',
    name: 'Mayor Approval',
    status: 'in_progress',
    progress: 65,
    projectCount: 5,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    color: 'bg-blue-500'
  },
  {
    id: 'survey-completion',
    name: 'Survey Completion',
    status: 'in_progress',
    progress: 40,
    projectCount: 8,
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    color: 'bg-orange-500'
  },
  {
    id: 'faces-approval',
    name: 'Faces Approval',
    status: 'in_progress',
    progress: 80,
    projectCount: 3,
    dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    color: 'bg-green-500'
  },
  {
    id: 'installation',
    name: 'Installation Phase',
    status: 'pending',
    progress: 20,
    projectCount: 2,
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    color: 'bg-purple-500'
  }
]
