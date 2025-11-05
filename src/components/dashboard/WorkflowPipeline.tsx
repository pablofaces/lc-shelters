import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  FileText, 
  UserCheck, 
  MapPin, 
  Building2, 
  FileCheck, 
  Hammer, 
  CheckCircle2
} from "lucide-react"
import { cn } from "@/lib/utils"

interface WorkflowStage {
  id: string
  name: string
  icon: React.ComponentType<{ className?: string }>
  count: number
  color: string
  statuses: string[]
}

interface WorkflowPipelineProps {
  stages: WorkflowStage[]
  isLoading?: boolean
}

export function WorkflowPipeline({ stages, isLoading }: WorkflowPipelineProps) {
  const navigate = useNavigate()

  const handleStageClick = (stage: WorkflowStage) => {
    // Navigate to projects page with status filter
    const statusParam = stage.statuses?.join(',') || stage.id
    navigate(`/app/projects?status=${statusParam}`)
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Workflow Pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-pulse text-muted-foreground">Loading pipeline...</div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workflow Pipeline</CardTitle>
        <p className="text-sm text-muted-foreground">
          Click any stage to see projects in that phase
        </p>
      </CardHeader>
      <CardContent>
        {/* Salesforce-style Path Indicator */}
        <div className="relative">
          {/* Connecting Line */}
          <div className="absolute top-[30px] left-0 right-0 h-0.5 bg-border" 
               style={{ marginLeft: '30px', marginRight: '30px' }} 
          />
          
          {/* Stages */}
          <div className="relative flex items-start justify-between">
            {stages.map((stage, index) => {
              const Icon = stage.icon
              const isActive = stage.count > 0
              const isLast = index === stages.length - 1

              return (
                <button
                  key={stage.id}
                  onClick={() => handleStageClick(stage)}
                  className="flex flex-col items-center gap-2 min-w-[90px] group"
                >
                  {/* Circle with Icon */}
                  <div className="relative">
                    <div className={cn(
                      "w-[60px] h-[60px] rounded-full flex items-center justify-center transition-all",
                      "border-4 bg-background",
                      isActive 
                        ? "border-primary shadow-lg shadow-primary/20" 
                        : "border-border group-hover:border-primary/50"
                    )}>
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center",
                        stage.color
                      )}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                    </div>
                    
                    {/* Count Badge */}
                    {stage.count > 0 && (
                      <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shadow-md">
                        {stage.count}
                      </div>
                    )}
                  </div>

                  {/* Stage Name */}
                  <div className={cn(
                    "text-xs font-medium text-center leading-tight max-w-[90px]",
                    isActive ? "text-foreground" : "text-muted-foreground"
                  )}>
                    {stage.name}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Summary */}
        <div className="mt-4 pt-4 border-t text-sm text-muted-foreground text-center">
          {stages.reduce((sum, stage) => sum + stage.count, 0)} active projects
        </div>
      </CardContent>
    </Card>
  )
}

// Default stage configuration
export const DEFAULT_WORKFLOW_STAGES: Omit<WorkflowStage, 'count'>[] = [
  {
    id: 'draft',
    name: 'Draft',
    icon: FileText,
    color: 'bg-gray-500',
    statuses: ['DRAFT', 'PENDING_MAYOR_APPROVAL']
  },
  {
    id: 'mayor',
    name: 'Mayor Approval',
    icon: UserCheck,
    color: 'bg-purple-500',
    statuses: ['PENDING_MAYOR_APPROVAL']
  },
  {
    id: 'survey',
    name: 'Survey',
    icon: MapPin,
    color: 'bg-blue-500',
    statuses: ['SURVEY_REQUESTED', 'SURVEY_COMPLETED', 'SURVEY_RECEIVED']
  },
  {
    id: 'faces',
    name: 'Faces Review',
    icon: Building2,
    color: 'bg-indigo-500',
    statuses: [
      'AWAITING_FACES_APPROVAL',
      'ELIGIBILITY_REVIEW_REQUESTED',
      'ELIGIBILITY_REVIEW_SUBMITTED',
      'POSITIONING_COMPLETED',
      'POSITIONING_PACKAGE_SENT',
      'COUNCIL_EVALUATING_POSITIONING'
    ]
  },
  {
    id: 'planning',
    name: 'Planning',
    icon: FileCheck,
    color: 'bg-orange-500',
    statuses: [
      'ARCHITECT_INVITED',
      'ARCHITECT_DRAFT_SUBMITTED',
      'PA_DRAFT_UNDER_REVIEW',
      'ARCHITECT_ENGAGED',
      'PLANNING_APPLICATION_SUBMITTED',
      'PA_SUBMITTED',
      'PA_UNDER_REVIEW',
      'PA_PENDING_DECISION',
      'PA_APPROVED',
      'PA_APPROVED_WITH_CONDITIONS'
    ]
  },
  {
    id: 'installation',
    name: 'Installation',
    icon: Hammer,
    color: 'bg-yellow-600',
    statuses: [
      'DNO_SUBMITTED',
      'DNO_APPROVED',
      'CIVIL_WORKS_IN_PROGRESS',
      'CIVIL_WORKS_DONE',
      'CERTIFIED',
      'INSTALL_SCHEDULED',
      'INSTALL_IN_PROGRESS'
    ]
  },
  {
    id: 'complete',
    name: 'Complete',
    icon: CheckCircle2,
    color: 'bg-green-500',
    statuses: ['INSTALLED', 'COMPLETE']
  }
]
