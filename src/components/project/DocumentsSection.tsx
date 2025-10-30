import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Download, FileText, Image, File, Folder } from "lucide-react"
import type { Document } from "@/domain/entities"

interface DocumentsSectionProps {
  documents: Document[]
  onDownload: (filePath: string, fileName: string) => void
  isDownloading?: boolean
}

const categoryConfig = {
  photos: {
    label: "Photos",
    icon: Image,
    color: "bg-blue-500",
    description: "Site photographs and visual documentation"
  },
  survey_cad: {
    label: "CAD Drawings",
    icon: FileText,
    color: "bg-purple-500",
    description: "Survey CAD files (.dwg, .dxf)"
  },
  survey_pdf: {
    label: "Survey Reports",
    icon: FileText,
    color: "bg-red-500",
    description: "PDF survey reports and documentation"
  },
  location_plan: {
    label: "Location Plans",
    icon: FileText,
    color: "bg-green-500",
    description: "Site location plans (1:2500)"
  },
  block_plan: {
    label: "Block Plans",
    icon: FileText,
    color: "bg-orange-500",
    description: "Block plans (1:500)"
  },
  topographic: {
    label: "Topographic Surveys",
    icon: FileText,
    color: "bg-teal-500",
    description: "Topographic survey drawings (1:50)"
  },
  tree_constraints: {
    label: "Tree Constraints",
    icon: FileText,
    color: "bg-emerald-500",
    description: "Tree constraints plans (BS 5837:2012)"
  },
  utilities: {
    label: "Utilities Plans",
    icon: FileText,
    color: "bg-yellow-500",
    description: "Utilities and services plans"
  },
  coordinates: {
    label: "Coordinate Data",
    icon: File,
    color: "bg-indigo-500",
    description: "Excel/CSV coordinate files"
  },
  other: {
    label: "Other Documents",
    icon: File,
    color: "bg-gray-500",
    description: "Miscellaneous project documents"
  }
}

export function DocumentsSection({ documents, onDownload, isDownloading }: DocumentsSectionProps) {
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all")

  // Group documents by category
  const documentsByCategory = React.useMemo(() => {
    const grouped: Record<string, Document[]> = {}
    
    // List of known categories
    const knownCategories = [
      'photos', 'survey_cad', 'survey_pdf', 'location_plan', 
      'block_plan', 'topographic', 'tree_constraints', 
      'utilities', 'coordinates'
    ];
    
    documents.forEach(doc => {
      // Normalize unknown categories to 'other'
      const category = knownCategories.includes(doc.category) ? doc.category : 'other';
      
      if (!grouped[category]) {
        grouped[category] = []
      }
      grouped[category].push(doc)
    })
    
    return grouped
  }, [documents])

  const categories = Object.keys(documentsByCategory).sort()
  const filteredDocuments = selectedCategory === "all" 
    ? documents 
    : documentsByCategory[selectedCategory] || []

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  }

  const getCategoryConfig = (category: string) => {
    return categoryConfig[category as keyof typeof categoryConfig] || categoryConfig.other
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Folder className="h-5 w-5" />
          Project Documents
        </CardTitle>
        <CardDescription>
          {documents.length} document{documents.length !== 1 ? 's' : ''} • Organized by category
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="all">
              All ({documents.length})
            </TabsTrigger>
            {categories.map(category => {
              const config = getCategoryConfig(category)
              const count = documentsByCategory[category].length
              return (
                <TabsTrigger key={category} value={category}>
                  {config.label} ({count})
                </TabsTrigger>
              )
            })}
          </TabsList>

          <TabsContent value={selectedCategory} className="mt-4">
            {selectedCategory === "all" ? (
              // Show grouped by category
              <div className="space-y-6">
                {categories.map(category => {
                  const config = getCategoryConfig(category)
                  const docs = documentsByCategory[category]
                  const Icon = config.icon

                  return (
                    <div key={category} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className={`${config.color} p-2 rounded`}>
                          <Icon className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm">{config.label}</h4>
                          <p className="text-xs text-muted-foreground">{config.description}</p>
                        </div>
                        <Badge variant="outline" className="ml-auto">
                          {docs.length}
                        </Badge>
                      </div>
                      
                      <div className="grid gap-2 pl-10">
                        {docs.map(doc => (
                          <div
                            key={doc.id}
                            className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">{doc.file_name}</p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span>{formatFileSize(doc.file_size_bytes)}</span>
                                <span>•</span>
                                <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                                {(doc as any).uploader?.email && (
                                  <>
                                    <span>•</span>
                                    <span title={`Uploaded by ${(doc as any).uploader.email}${(doc as any).uploader.role ? ` (${(doc as any).uploader.role})` : ''}`}>
                                      {(doc as any).uploader.email}
                                      {(doc as any).uploader.role && (
                                        <span className="ml-1 text-blue-600 font-medium">
                                          ({(doc as any).uploader.role.replace(/_/g, ' ')})
                                        </span>
                                      )}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onDownload(doc.file_path, doc.file_name)}
                              disabled={isDownloading}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              // Show filtered category
              <div className="space-y-2">
                {filteredDocuments.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className={`${getCategoryConfig(selectedCategory).color} p-2 rounded`}>
                          {React.createElement(getCategoryConfig(selectedCategory).icon, {
                            className: "h-4 w-4 text-white"
                          })}
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm">
                            {getCategoryConfig(selectedCategory).label}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            {getCategoryConfig(selectedCategory).description}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          // Download all in category
                          filteredDocuments.forEach(doc => {
                            onDownload(doc.file_path, doc.file_name)
                          })
                        }}
                        disabled={isDownloading}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download All ({filteredDocuments.length})
                      </Button>
                    </div>
                    
                    <div className="grid gap-2">
                      {filteredDocuments.map(doc => (
                        <div
                          key={doc.id}
                          className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          {selectedCategory === 'photos' && (
                            <img
                              src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/authenticated/project-documents/${doc.file_path}`}
                              alt={doc.file_name}
                              className="w-16 h-16 object-cover rounded border"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{doc.file_name}</p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{formatFileSize(doc.file_size_bytes)}</span>
                              <span>•</span>
                              <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                              {(doc as any).uploader?.email && (
                                <>
                                  <span>•</span>
                                  <span title={`Uploaded by ${(doc as any).uploader.email}${(doc as any).uploader.role ? ` (${(doc as any).uploader.role})` : ''}`}>
                                    {(doc as any).uploader.email}
                                    {(doc as any).uploader.role && (
                                      <span className="ml-1 text-blue-600 font-medium">
                                        ({(doc as any).uploader.role.replace(/_/g, ' ')})
                                      </span>
                                    )}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDownload(doc.file_path, doc.file_name)}
                            disabled={isDownloading}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No documents in this category
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
