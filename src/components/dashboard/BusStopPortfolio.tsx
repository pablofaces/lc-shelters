import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MapPin, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface BusStopStats {
  total_bus_stops: number
  with_projects: number
  without_projects: number
  by_stage: {
    draft: number
    mayor_approval: number
    survey: number
    faces_review: number
    pa_submission: number
    installation: number
    completed: number
  }
}

interface BusStopPortfolioProps {
  stats: BusStopStats
  isLoading?: boolean
}

export function BusStopPortfolio({ stats, isLoading }: BusStopPortfolioProps) {
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bus Stop Portfolio</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">Loading bus stop data...</div>
        </CardContent>
      </Card>
    )
  }

  const stageGroups = [
    {
      id: 'no_project',
      label: 'No Project',
      count: stats.without_projects,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
      description: 'Available for application'
    },
    {
      id: 'draft',
      label: 'Draft',
      count: stats.by_stage.draft,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
      description: 'In preparation'
    },
    {
      id: 'mayor_approval',
      label: 'Mayor Approval',
      count: stats.by_stage.mayor_approval,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      description: 'Awaiting approval'
    },
    {
      id: 'survey',
      label: 'Survey',
      count: stats.by_stage.survey,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      description: 'Site survey phase'
    },
    {
      id: 'faces_review',
      label: 'Faces Review',
      count: stats.by_stage.faces_review,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      description: 'Under review'
    },
    {
      id: 'pa_submission',
      label: 'PA Submission',
      count: stats.by_stage.pa_submission,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      description: 'Planning authority'
    },
    {
      id: 'installation',
      label: 'Installation',
      count: stats.by_stage.installation,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      description: 'Being installed'
    },
    {
      id: 'completed',
      label: 'Completed',
      count: stats.by_stage.completed,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      description: 'Shelter installed'
    }
  ]

  const coveragePercentage = Math.round((stats.with_projects / stats.total_bus_stops) * 100)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Bus Stop Portfolio</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {stats.total_bus_stops} total bus stops • {stats.with_projects} with projects ({coveragePercentage}%)
            </p>
          </div>
          <MapPin className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Stage Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stageGroups.map((group) => (
            <button
              key={group.id}
              onClick={() => {
                if (group.id === 'no_project') {
                  navigate('/app/bus-stops?filter=no_project')
                } else {
                  navigate(`/app/bus-stops?stage=${group.id}`)
                }
              }}
              className={cn(
                "flex flex-col p-4 rounded-lg border transition-all text-left",
                "hover:border-primary hover:shadow-sm cursor-pointer",
                group.bgColor,
                "border-transparent"
              )}
            >
              {/* Label */}
              <div className="text-xs font-medium text-muted-foreground mb-2">
                {group.label}
              </div>

              {/* Count */}
              <div className={cn("text-2xl font-semibold", group.color)}>
                {group.count}
              </div>

              {/* Description */}
              <div className="text-xs text-muted-foreground mt-1">
                {group.description}
              </div>
            </button>
          ))}
        </div>

        {/* Coverage Progress */}
        <div className="pt-4 border-t space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Project Coverage</span>
            <span className="font-medium">
              {stats.with_projects} of {stats.total_bus_stops}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-secondary rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all"
              style={{ width: `${coveragePercentage}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{stats.without_projects} without projects</span>
            <span>{coveragePercentage}% coverage</span>
          </div>
        </div>

        {/* View All Button */}
        <Button
          onClick={() => navigate('/app/bus-stops')}
          className="w-full"
          variant="secondary"
        >
          View All Bus Stops
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  )
}

// Default/mock stats for development
// Note: These will be replaced with real data from useDashboardData hook
export const MOCK_BUS_STOP_STATS: BusStopStats = {
  total_bus_stops: 0,
  with_projects: 0,
  without_projects: 0,
  by_stage: {
    draft: 0,
    mayor_approval: 0,
    survey: 0,
    faces_review: 0,
    pa_submission: 0,
    installation: 0,
    completed: 0
  }
}
