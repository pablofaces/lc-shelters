import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, FileText, Package } from "lucide-react"

export default function Downloads() {
  const downloads = [
    {
      title: "User Guide",
      description: "Comprehensive guide covering all platform features and best practices",
      icon: FileText,
      size: "2.4 MB",
      format: "PDF",
      version: "v2.1"
    },
    {
      title: "API Documentation",
      description: "Complete API reference for developers integrating with our platform",
      icon: FileText,
      size: "1.8 MB",
      format: "PDF",
      version: "v1.5"
    },
    {
      title: "Template Package",
      description: "Pre-configured document templates to get started quickly",
      icon: Package,
      size: "5.2 MB",
      format: "ZIP",
      version: "v1.0"
    }
  ]

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">
            Downloads
          </h1>
          <p className="text-muted-foreground text-lg">
            Access documentation, guides, and resources
          </p>
        </div>

        <div className="grid gap-6">
          {downloads.map((item, index) => (
            <Card key={index}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-lg bg-muted">
                      <item.icon className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="mb-2">{item.title}</CardTitle>
                      <CardDescription>{item.description}</CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span>{item.format}</span>
                    <span>•</span>
                    <span>{item.size}</span>
                    <span>•</span>
                    <span>{item.version}</span>
                  </div>
                  <Button variant="secondary" size="sm" className="gap-2">
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 p-6 bg-muted rounded-lg">
          <h2 className="text-xl font-semibold mb-2">
            Need More Resources?
          </h2>
          <p className="text-muted-foreground mb-4">
            Visit our documentation portal for additional guides, tutorials, and developer resources.
          </p>
          <Button variant="default">
            Visit Documentation
          </Button>
        </div>
      </div>
    </PageLayout>
  )
}
