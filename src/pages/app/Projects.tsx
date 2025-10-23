import * as React from "react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Calendar, X, Filter } from "lucide-react"
import { useTenant } from "@/hooks/useTenant"
import { useProjects } from "@/hooks/useProjects"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"
import { ProjectStatus } from "@/domain/entities/types"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-radix"

export default function Projects() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all")
  
  const { data: projects, isLoading, error, refetch } = useProjects(
    statusFilter !== "all" ? { status: statusFilter } : undefined
  )

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      DRAFT: "bg-gray-200 text-gray-800",
      ELIGIBILITY_SUBMITTED: "bg-gray-300 text-gray-900",
      SURVEY_RECEIVED: "bg-gray-400 text-white",
      COMPLETE: "bg-black text-white",
    }
    return colors[status] || "bg-gray-200 text-gray-800"
  }

  const filteredProjects = projects?.filter(project => {
    const matchesSearch = searchQuery === "" || 
      project.bus_stop_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.id.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  }) || []

  const handleClearFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
  }

  const hasActiveFilters = searchQuery !== "" || statusFilter !== "all"

  if (isLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

  if (error) {
    return (
      <PageLayout>
        <ErrorState
          title="Failed to load projects"
          description={error.message}
          onRetry={() => refetch()}
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Projects</h1>
            <p className="text-muted-foreground mt-1">
              Manage bus shelter projects for {currentTenant?.tenant_name}
            </p>
          </div>
          <Button onClick={() => navigate("/app/projects/new")} className="gap-2">
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by bus stop ID or project ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ProjectStatus | "all")}>
              <SelectTrigger className="w-[200px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="ELIGIBILITY_SUBMITTED">Eligibility Submitted</SelectItem>
                <SelectItem value="SURVEY_SCHEDULED">Survey Scheduled</SelectItem>
                <SelectItem value="SURVEY_RECEIVED">Survey Received</SelectItem>
                <SelectItem value="TM_PRECHECK">TM Precheck</SelectItem>
                <SelectItem value="IM_PRECHECK">IM Precheck</SelectItem>
                <SelectItem value="ENEMALTA_PRECHECK">Enemalta Precheck</SelectItem>
                <SelectItem value="DESIGN_IN_PROGRESS">Design in Progress</SelectItem>
                <SelectItem value="DNO_APPLICATION">DNO Application</SelectItem>
                <SelectItem value="DNO_APPROVAL">DNO Approval</SelectItem>
                <SelectItem value="INSTALLATION">Installation</SelectItem>
                <SelectItem value="COMPLETE">Complete</SelectItem>
                <SelectItem value="ON_HOLD">On Hold</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button variant="secondary" size="icon" onClick={handleClearFilters}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Projects Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <Card
              key={project.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => navigate(`/app/projects/${project.id}`)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">
                    Bus Stop {project.bus_stop_id}
                  </CardTitle>
                  <Badge className={getStatusColor(project.status)}>
                    {project.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">ID:</span>
                    {project.id.slice(0, 8)}...
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3 w-3" />
                    Created {new Date(project.created_at).toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredProjects.length === 0 && (
          <Card className="p-12">
            <div className="text-center">
              <p className="text-muted-foreground">No projects found</p>
            </div>
          </Card>
        )}
      </div>
    </PageLayout>
  )
}
