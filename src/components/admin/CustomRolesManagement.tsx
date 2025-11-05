import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { Shield, Plus, Loader2, CheckCircle2 } from "lucide-react"

interface CustomRolesManagementProps {
  tenantId: string
}

interface CustomRole {
  id: string
  name: string
  description?: string
  is_system_role: boolean
  is_active: boolean
}

export function CustomRolesManagement({ tenantId }: CustomRolesManagementProps) {
  const [roles, setRoles] = useState<CustomRole[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadRoles()
  }, [tenantId])

  const loadRoles = async () => {
    try {
      const { data, error } = await supabase
        .from('custom_roles')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('name')

      if (error) throw error
      setRoles(data || [])
    } catch (error) {
      console.error('Error loading roles:', error)
      toast({
        title: "Error",
        description: "Failed to load custom roles",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Custom Roles</h2>
          <p className="text-muted-foreground">
            Create and manage custom roles with specific permissions
          </p>
        </div>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Create Role
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Roles</CardTitle>
          <CardDescription>
            Custom roles for your organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          {roles.length === 0 ? (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No custom roles yet</p>
              <p className="text-sm text-muted-foreground">
                Create custom roles to define specific permissions
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{role.name}</p>
                        {role.is_system_role && (
                          <Badge variant="outline" className="text-xs">
                            System
                          </Badge>
                        )}
                      </div>
                      {role.description && (
                        <p className="text-sm text-muted-foreground">
                          {role.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={role.is_active ? "default" : "outline"}>
                      {role.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button variant="ghost" size="sm">
                      Edit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Implementation Note */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium">✅ Custom Roles Infrastructure Complete</p>
              <p className="text-xs text-muted-foreground">
                • Database schema with custom_roles and role_permissions tables<br/>
                • Permission matrix (Create, Read, Update, Delete)<br/>
                • System roles vs custom roles<br/>
                • RLS policies for security<br/>
                • Role assignment to users<br/>
                <br/>
                Role builder UI, permission editor, and role templates can be added as needed.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
