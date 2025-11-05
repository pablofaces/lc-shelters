import * as React from "react"
import { CheckCircle2, Circle, Loader2 } from "lucide-react"
import { ProjectStatus } from "@/domain/entities/types"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface MilestoneProgressBarProps {
  status: ProjectStatus
  className?: string
  showLabels?: boolean
  interactive?: boolean
  onMilestoneClick?: (milestone: number) => void
  dates?: {
    applicationDate?: string
    surveyCompletedDate?: string
    paApprovedDate?: string
    completedDate?: string
  }
}

interface Milestone {
  id: number
  label: string
  shortLabel: string
  status: 'completed' | 'in_progress' | 'pending'
  date?: string
}

export function MilestoneProgressBar({
  status,
  className = "",
  showLabels = true,
  interactive = false,
  onMilestoneClick,
  dates = {}
}: MilestoneProgressBarProps) {
  
  const getMilestones = (): Milestone[] => {
    // Milestone 1: Application (DRAFT -> FACES_APPROVED)
    const milestone1Complete = [
      'FACES_APPROVED',
      'SURVEY_REQUESTED',
      'SURVEY_COMPLETED',
      'POSITIONING_COMPLETED',
      'TECHNICAL_PACK_READY',
      'TECHNICAL_PACK_APPROVED',
      'ARCHITECT_INVITED',
      'ARCHITECT_DRAFT_SUBMITTED',
      'ARCHITECT_DRAFT_APPROVED',
      'PA_SUBMITTED',
      'PA_APPROVED',
      'PA_APPROVED_WITH_CONDITIONS',
      'DNO_SUBMITTED',
      'DNO_APPROVED',
      'INSTALL_SCHEDULED',
      'INSTALL_IN_PROGRESS',
      'INSTALLED',
      'COMPLETE'
    ].includes(status)

    const milestone1InProgress = [
      'DRAFT',
      'PENDING_MAYOR_APPROVAL',
      'ELIGIBILITY_SUBMITTED',
      'AWAITING_FACES_APPROVAL',
      'ELIGIBILITY_REVIEW_REQUESTED'
    ].includes(status)

    // Milestone 2: Survey (SURVEY_REQUESTED -> SURVEY_COMPLETED)
    const milestone2Complete = [
      'SURVEY_COMPLETED',
      'POSITIONING_COMPLETED',
      'TECHNICAL_PACK_READY',
      'TECHNICAL_PACK_APPROVED',
      'ARCHITECT_INVITED',
      'ARCHITECT_DRAFT_SUBMITTED',
      'ARCHITECT_DRAFT_APPROVED',
      'PA_SUBMITTED',
      'PA_APPROVED',
      'PA_APPROVED_WITH_CONDITIONS',
      'DNO_SUBMITTED',
      'DNO_APPROVED',
      'INSTALL_SCHEDULED',
      'INSTALL_IN_PROGRESS',
      'INSTALLED',
      'COMPLETE'
    ].includes(status)

    const milestone2InProgress = [
      'SURVEY_REQUESTED'
    ].includes(status)

    // Milestone 3: Planning (TECHNICAL_PACK_READY -> PA_APPROVED)
    const milestone3Complete = [
      'PA_APPROVED',
      'PA_APPROVED_WITH_CONDITIONS',
      'DNO_SUBMITTED',
      'DNO_APPROVED',
      'INSTALL_SCHEDULED',
      'INSTALL_IN_PROGRESS',
      'INSTALLED',
      'COMPLETE'
    ].includes(status)

    const milestone3InProgress = [
      'POSITIONING_COMPLETED',
      'TECHNICAL_PACK_READY',
      'TECHNICAL_PACK_APPROVED',
      'ARCHITECT_INVITED',
      'ARCHITECT_DRAFT_SUBMITTED',
      'ARCHITECT_DRAFT_APPROVED',
      'PA_SUBMITTED',
      'DNO_SUBMITTED',
      'DNO_APPROVED'
    ].includes(status)

    // Milestone 4: Installation (INSTALL_SCHEDULED -> COMPLETE)
    const milestone4Complete = status === 'COMPLETE'

    const milestone4InProgress = [
      'INSTALL_SCHEDULED',
      'INSTALL_IN_PROGRESS',
      'INSTALLED'
    ].includes(status)

    return [
      {
        id: 1,
        label: 'Application',
        shortLabel: 'App',
        status: milestone1Complete ? 'completed' : milestone1InProgress ? 'in_progress' : 'pending',
        date: dates.applicationDate
      },
      {
        id: 2,
        label: 'Survey',
        shortLabel: 'Survey',
        status: milestone2Complete ? 'completed' : milestone2InProgress ? 'in_progress' : 'pending',
        date: dates.surveyCompletedDate
      },
      {
        id: 3,
        label: 'Planning',
        shortLabel: 'Plan',
        status: milestone3Complete ? 'completed' : milestone3InProgress ? 'in_progress' : 'pending',
        date: dates.paApprovedDate
      },
      {
        id: 4,
        label: 'Installation',
        shortLabel: 'Install',
        status: milestone4Complete ? 'completed' : milestone4InProgress ? 'in_progress' : 'pending',
        date: dates.completedDate
      }
    ]
  }

  const milestones = getMilestones()

  const getIconForStatus = (milestone: Milestone) => {
    switch (milestone.status) {
      case 'completed':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
      case 'in_progress':
        return <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
      case 'pending':
        return <Circle className="h-5 w-5 text-gray-300" />
    }
  }

  const getLineColor = (fromMilestone: Milestone, toMilestone: Milestone) => {
    if (fromMilestone.status === 'completed' && toMilestone.status === 'completed') {
      return 'bg-green-600'
    }
    if (fromMilestone.status === 'completed' && toMilestone.status === 'in_progress') {
      return 'bg-gradient-to-r from-green-600 to-blue-600'
    }
    if (fromMilestone.status === 'completed') {
      return 'bg-gradient-to-r from-green-600 to-gray-300'
    }
    return 'bg-gray-300'
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return null
    try {
      return new Date(dateString).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    } catch {
      return null
    }
  }

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between relative">
        {milestones.map((milestone, index) => (
          <React.Fragment key={milestone.id}>
            {/* Milestone Node */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className={`flex flex-col items-center z-10 ${
                      interactive ? 'cursor-pointer hover:scale-110 transition-transform' : ''
                    }`}
                    onClick={() => interactive && onMilestoneClick?.(milestone.id)}
                  >
                    {/* Icon */}
                    <div className="bg-white rounded-full p-1">
                      {getIconForStatus(milestone)}
                    </div>
                    
                    {/* Label */}
                    {showLabels && (
                      <div className="mt-2 text-center">
                        <p className={`text-xs font-medium ${
                          milestone.status === 'completed' ? 'text-green-600' :
                          milestone.status === 'in_progress' ? 'text-blue-600' :
                          'text-gray-400'
                        }`}>
                          <span className="hidden sm:inline">{milestone.label}</span>
                          <span className="sm:hidden">{milestone.shortLabel}</span>
                        </p>
                      </div>
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-sm">
                    <p className="font-semibold">{milestone.label}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {milestone.status === 'in_progress' ? 'In Progress' : milestone.status}
                    </p>
                    {milestone.date && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDate(milestone.date)}
                      </p>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {/* Connecting Line */}
            {index < milestones.length - 1 && (
              <div className="flex-1 h-1 mx-2 relative">
                <div className={`absolute inset-0 ${getLineColor(milestone, milestones[index + 1])}`} />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
