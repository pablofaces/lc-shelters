import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckSquare, Clock, AlertCircle, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ProjectComment } from "@/domain/entities"

interface TaskSummary {
  id: string
  title: string
  projectName: string
  dueDate: string
  priority: 'critical' | 'urgent' | 'normal' | 'low'
  status: 'pending' | 'in_progress' | 'completed'
  projectId: string
}

interface MyTasksWidgetProps {
  tasks: TaskSummary[]
  isLoading?: boolean
}

export function MyTasksWidget({ tasks, isLoading }: MyTasksWidgetProps) {
  const navigate = useNavigate()

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-500 text-white'
      case 'urgent':
        return 'bg-orange-500 text-white'
      case 'normal':
        return 'bg-blue-500 text-white'
      case 'low':
        return 'bg-gray-500 text-white'
      default:
        return 'bg-gray-500 text-white'
    }
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical':
      case 'urgent':
        return <AlertCircle className="h-3 w-3" />
      default:
        return <Clock className="h-3 w-3" />
    }
  }

  const getDueDateStatus = (dueDate: string) => {
    const due = new Date(dueDate)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (due < today) {
      return { text: 'Overdue', color: 'text-red-600' }
    } else if (due.toDateString() === today.toDateString()) {
      return { text: 'Due Today', color: 'text-orange-600' }
    } else if (due.toDateString() === tomorrow.toDateString()) {
      return { text: 'Due Tomorrow', color: 'text-yellow-600' }
    } else {
      return { 
        text: `Due ${due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, 
        color: 'text-muted-foreground' 
      }
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5" />
            My Tasks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse text-muted-foreground">Loading tasks...</div>
        </CardContent>
      </Card>
    )
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5" />
            My Tasks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <CheckSquare className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No tasks assigned</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Show top 5 tasks
  const displayTasks = tasks.slice(0, 5)

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="p-6 border-b border-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center shadow-sm">
              <CheckSquare className="h-5 w-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">My Tasks</h3>
          </div>
          <span className="px-3 py-1 text-sm font-bold bg-blue-100 text-blue-700 rounded-full">{tasks.length}</span>
        </div>
      </div>
      <div className="p-6 space-y-2">
        {displayTasks.map((task) => {
          const dueDateStatus = getDueDateStatus(task.dueDate)

          return (
            <button
              key={task.id}
              onClick={() => navigate(`/app/projects/${task.projectId}`)}
              className={cn(
                "group w-full flex items-start gap-4 p-4 rounded-xl transition-all text-left",
                "hover:shadow-md hover:-translate-y-0.5 cursor-pointer duration-200",
                "bg-gray-50 hover:bg-white border border-gray-100 hover:border-gray-200"
              )}
            >
              {/* Priority Indicator */}
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm",
                "group-hover:scale-110 transition-transform duration-200",
                getPriorityColor(task.priority)
              )}>
                {getPriorityIcon(task.priority)}
              </div>

              {/* Task Content */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm line-clamp-1 mb-1">
                  {task.title}
                </p>
                <p className="text-xs text-gray-600 line-clamp-1 mb-2">
                  {task.projectName}
                </p>
                <p className={cn("text-xs font-medium", dueDateStatus.color)}>
                  {dueDateStatus.text}
                </p>
              </div>

              {/* Arrow */}
              <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 group-hover:translate-x-1 transition-all flex-shrink-0" />
            </button>
          )
        })}

        {/* View All Button */}
        <button
          onClick={() => navigate('/app/tasks')}
          className="w-full mt-4 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm transition-colors"
        >
          View All Tasks →
        </button>
      </div>
    </div>
  )
}

// Helper to convert ProjectComment to TaskSummary
export function convertCommentToTaskSummary(comment: ProjectComment & { project?: any }): TaskSummary {
  return {
    id: comment.id,
    title: comment.comment_text.substring(0, 100),
    projectName: comment.project?.bus_stop?.street_name || `Project ${comment.project_id.slice(0, 8)}`,
    dueDate: comment.due_date || new Date().toISOString(),
    priority: (comment.priority as any) || 'normal',
    status: (comment.task_status as any) || 'pending',
    projectId: comment.project_id
  }
}
