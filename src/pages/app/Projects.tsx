import * as React from "react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Calendar, MapPin } from "lucide-react"
import { useTenant } from "@/hooks/useTenant"
import { useProjects } from "@/hooks/useProjects"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"

export default function Projects() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const [searchQuery, setSearchQuery] = useState("")
  
  const { data: projects, isLoading, error, refetch } = useProjects()

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      DRAFT: "bg-gray-200 text-gray-800",
      ELIGIBILITY_SUBMITTED: "bg-gray-300 text-gray-900",
      SURVEY_RECEIVED: "bg-gray-400 text-white",
      COMPLETE: "bg-black text-white",
    }
    return colors[status] || "bg-gray-200 text-gray-800"
  }

  const filteredProjects = projects?.filter(project =>
    project.bus_stop_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    searchQuery === ""
  ) || []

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

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by project name or bus stop ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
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
