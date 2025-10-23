import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, FileText, Clock, User, MapPin } from "lucide-react"

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  // Mock data - replace with actual data from ProjectRepository
  const project = {
    id,
    name: "Main Street Bus Shelter",
    bus_stop_id: "BS-001",
    status: "SURVEY_RECEIVED",
    created_at: "2025-01-15",
    location: "Valletta",
    eligibility: {
      lighting: true,
      shelter_required: true,
      traffic_flow: "high"
    },
    timeline: [
      { date: "2025-01-15", status: "DRAFT", notes: "Project created" },
      { date: "2025-01-18", status: "ELIGIBILITY_SUBMITTED", notes: "Eligibility submitted for review" },
      { date: "2025-01-20", status: "SURVEY_RECEIVED", notes: "Survey documents received" }
    ],
    documents: [
      { id: "1", name: "Site Survey.pdf", category: "survey", uploaded_at: "2025-01-20" },
      { id: "2", name: "Location Photos.zip", category: "photos", uploaded_at: "2025-01-20" }
    ]
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/app/projects")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">{project.name}</h1>
            <p className="text-muted-foreground mt-1">
              Bus Stop: {project.bus_stop_id}
            </p>
          </div>
          <Badge className="bg-gray-400 text-white">
            {project.status.replace(/_/g, " ")}
          </Badge>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Project Details */}
            <Card>
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      {project.location}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Created</p>
                    <p className="font-medium flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {new Date(project.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Separator />
                <div>
                  <h4 className="font-semibold mb-2">Eligibility Data</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Lighting Available:</span>
                      <span>{project.eligibility.lighting ? "Yes" : "No"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shelter Required:</span>
                      <span>{project.eligibility.shelter_required ? "Yes" : "No"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Traffic Flow:</span>
                      <span className="capitalize">{project.eligibility.traffic_flow}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
                <CardDescription>Update project status or upload documents</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-4">
                <Button variant="default">Update Status</Button>
                <Button variant="secondary">Upload Document</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Documents</CardTitle>
                  <Button size="sm">Upload</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {project.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-muted-foreground capitalize">{doc.category}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">Download</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="timeline" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Project Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {project.timeline.map((entry, index) => (
                    <div key={index} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-3 w-3 rounded-full bg-black" />
                        {index < project.timeline.length - 1 && (
                          <div className="w-px h-12 bg-gray-200" />
                        )}
                      </div>
                      <div className="flex-1 pb-8">
                        <p className="font-medium">{entry.status.replace(/_/g, " ")}</p>
                        <p className="text-sm text-muted-foreground">{entry.notes}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(entry.date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  )
}
