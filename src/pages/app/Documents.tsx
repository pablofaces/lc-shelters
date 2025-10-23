import * as React from "react"
import { useState } from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select } from "@/components/ui/select"
import { Search, FileText, Download, Eye } from "lucide-react"

export default function Documents() {
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")

  // Mock data - replace with actual data from DocumentRepository
  const documents = [
    {
      id: "1",
      name: "Site Survey - Main Street.pdf",
      category: "survey",
      project_name: "Main Street Bus Shelter",
      uploaded_at: "2025-01-20",
      file_size: "2.4 MB",
      status: "clean"
    },
    {
      id: "2",
      name: "Location Photos.zip",
      category: "photos",
      project_name: "Main Street Bus Shelter",
      uploaded_at: "2025-01-20",
      file_size: "15.8 MB",
      status: "clean"
    },
    {
      id: "3",
      name: "Technical Pack - Harbor Road.pdf",
      category: "technical_pack",
      project_name: "Harbor Road Shelter",
      uploaded_at: "2025-01-18",
      file_size: "5.2 MB",
      status: "clean"
    }
  ]

  const categoryOptions = [
    { value: "all", label: "All Categories" },
    { value: "survey", label: "Survey" },
    { value: "photos", label: "Photos" },
    { value: "technical_pack", label: "Technical Pack" },
    { value: "certification", label: "Certification" },
  ]

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.project_name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = categoryFilter === "all" || doc.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Documents</h1>
          <p className="text-muted-foreground mt-1">
            Browse and manage all project documents
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={categoryOptions}
            className="w-64"
          />
        </div>

        {/* Documents List */}
        <Card>
          <CardHeader>
            <CardTitle>All Documents ({filteredDocuments.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{doc.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-sm text-muted-foreground">{doc.project_name}</p>
                        <span className="text-muted-foreground">•</span>
                        <Badge variant="outline" className="text-xs capitalize">
                          {doc.category.replace(/_/g, " ")}
                        </Badge>
                        <span className="text-muted-foreground">•</span>
                        <p className="text-sm text-muted-foreground">{doc.file_size}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="gap-2">
                      <Eye className="h-4 w-4" />
                      View
                    </Button>
                    <Button variant="ghost" size="sm" className="gap-2">
                      <Download className="h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {filteredDocuments.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No documents found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  )
}
