import * as React from "react"
import { useNavigate } from "react-router-dom"
import { CheckSquare, Circle, CheckCircle2, Clock, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

interface Task {
  id: string
  title: string
  status: 'pending' | 'in_progress' | 'completed'
  priority: 'low' | 'normal' | 'high' | 'urgent'
  dueDate: string
  projectId: string
  projectName: string
}

interface TaskWindowProps {
  tasks: Task[]
  isLoading?: boolean
}

export function TaskWindow({ tasks, isLoading }: TaskWindowProps) {
  const navigate = useNavigate()

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />
      case 'in_progress':
        return <Circle className="h-4 w-4 text-blue-600" />
      default:
        return <Circle className="h-4 w-4 text-gray-400" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'text-red-600'
      case 'high':
        return 'text-orange-600'
      case 'normal':
        return 'text-blue-600'
      default:
        return 'text-gray-600'
    }
  }

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate)
    const today = new Date()
    const diffTime = due.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays < 0) return { text: 'Overdue', color: 'text-red-600' }
    if (diffDays === 0) return { text: 'Today', color: 'text-orange-600' }
    if (diffDays === 1) return { text: 'Tomorrow', color: 'text-orange-600' }
    return { text: `${diffDays}d`, color: 'text-gray-600' }
  }

  if (isLoading) {
    return (
      <div className="bg-white border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">Tasks</h3>
          </div>
        </div>
        <div className="p-5">
          <div className="text-sm text-gray-500">Loading tasks...</div>
        </div>
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="bg-white border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">Tasks</h3>
          </div>
        </div>
        <div className="p-5">
          <div className="text-center py-8">
            <CheckSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">No tasks assigned</p>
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
            <CheckSquare className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">Tasks</h3>
          </div>
          <span className="text-xs text-gray-500">{tasks.length} items</span>
        </div>
      </div>

      {/* Task List */}
      <div className="divide-y divide-gray-100">
        {tasks.slice(0, 5).map((task) => {
          const dueStatus = getDaysUntilDue(task.dueDate)
          
          return (
            <button
              key={task.id}
              onClick={() => navigate(`/app/projects/${task.projectId}`)}
              className="w-full px-5 py-3 hover:bg-gray-50 transition-colors text-left group"
            >
              <div className="flex items-start gap-3">
                {/* Status Icon */}
                <div className="mt-0.5">
                  {getStatusIcon(task.status)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 font-medium line-clamp-1 group-hover:text-blue-600 transition-colors">
                    {task.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                    {task.projectName}
                  </p>
                </div>

                {/* Due Date */}
                <div className="flex items-center gap-1.5">
                  <Clock className={cn("h-3.5 w-3.5", dueStatus.color)} />
                  <span className={cn("text-xs font-medium", dueStatus.color)}>
                    {dueStatus.text}
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Footer */}
      {tasks.length > 5 && (
        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50">
          <button
            onClick={() => navigate('/app/tasks')}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            View all {tasks.length} tasks →
          </button>
        </div>
      )}
    </div>
  )
}
