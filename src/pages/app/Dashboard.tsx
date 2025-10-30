import * as React from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useTenant } from "@/hooks/useTenant"
import { useProjects } from "@/hooks/useProjects"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { Folder, FileText, Clock, TrendingUp } from "lucide-react"

export default function Dashboard() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const { data: projects, isLoading } = useProjects()

  const stats = React.useMemo(() => {
    if (!projects) return { total: 0, active: 0, completed: 0 }
    
    return {
      total: projects.length,
      active: projects.filter(p => !p.completed_at).length,
      completed: projects.filter(p => p.completed_at).length,
    }
  }, [projects])

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back to {currentTenant?.tenant_name}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
              <Folder className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <p className="text-xs text-muted-foreground">
                    All bus shelter applications
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Applications</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats.active}</div>
                  <p className="text-xs text-muted-foreground">
                    In progress
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats.completed}</div>
                  <p className="text-xs text-muted-foreground">
                    Finished applications
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks to get you started
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <Button onClick={() => navigate("/app/projects/new")}>
              Create New Application
            </Button>
            <Button variant="secondary" onClick={() => navigate("/app/projects")}>
              <Folder className="h-4 w-4 mr-2" />
              View All Applications
            </Button>
            <Button variant="secondary" onClick={() => navigate("/app/documents")}>
              <FileText className="h-4 w-4 mr-2" />
              Browse Documents
            </Button>
          </CardContent>
        </Card>

        {/* Recent Projects */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Applications</CardTitle>
                <CardDescription>Latest bus shelter applications</CardDescription>
              </div>
              <Button variant="ghost" onClick={() => navigate("/app/projects")}>
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <LoadingSpinner size="lg" />
              </div>
            ) : projects && projects.length > 0 ? (
              <div className="space-y-3">
                {projects.slice(0, 5).map((project) => (
                  <div
                    key={project.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/app/projects/${project.id}`)}
                  >
                    <div className="flex-1">
                      <p className="font-medium">
                        {(project as any).bus_stop?.street_name || `Project ${project.id.slice(0, 8)}`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Bus Stop: {(project as any).bus_stop?.tm_ref || 'N/A'} - {(project as any).bus_stop?.locality || 'Unknown'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm capitalize">{project.status.replace(/_/g, " ").toLowerCase()}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(project.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No applications yet</p>
                <Button className="mt-4" onClick={() => navigate("/app/projects/new")}>
                  Create Your First Application
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  )
}
