import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface PortfolioStats {
  installed: number
  in_progress: number
  approved: number
  in_application: number
  no_shelter: number
  rejected: number
  total_bus_stops: number
  coverage_percentage: number
}

interface PortfolioSummaryProps {
  stats: PortfolioStats
  isLoading?: boolean
}

export function PortfolioSummary({ stats, isLoading }: PortfolioSummaryProps) {
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Shelter Portfolio Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse text-muted-foreground">Loading portfolio...</div>
        </CardContent>
      </Card>
    )
  }

  const statusGroups = [
    {
      id: 'installed',
      label: 'Installed',
      count: stats.installed,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      description: 'Active shelters'
    },
    {
      id: 'in_progress',
      label: 'In Progress',
      count: stats.in_progress,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      description: 'Under construction'
    },
    {
      id: 'approved',
      label: 'Approved',
      count: stats.approved,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      description: 'Ready to proceed'
    },
    {
      id: 'in_application',
      label: 'Pipeline',
      count: stats.in_application,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      description: 'In application'
    }
  ]

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Shelter Portfolio</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {stats.total_bus_stops} bus stops • {stats.coverage_percentage}% coverage
            </p>
          </div>
          <Building2 className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statusGroups.map((group) => (
            <button
              key={group.id}
              onClick={() => navigate(`/app/projects?status=${group.id}`)}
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
            <span className="text-muted-foreground">Installation Progress</span>
            <span className="font-medium">
              {stats.installed} of {stats.total_bus_stops}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-secondary rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all"
              style={{ width: `${stats.coverage_percentage}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{stats.no_shelter} without shelter</span>
            <span>{stats.coverage_percentage}% complete</span>
          </div>
        </div>

        {/* View Full Portfolio Button */}
        <Button
          onClick={() => navigate('/app/projects')}
          className="w-full"
          variant="secondary"
        >
          View All Projects
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  )
}

// Default/mock stats for development
export const MOCK_PORTFOLIO_STATS: PortfolioStats = {
  installed: 12,
  in_progress: 3,
  approved: 5,
  in_application: 8,
  no_shelter: 45,
  rejected: 2,
  total_bus_stops: 73,
  coverage_percentage: 16
}
