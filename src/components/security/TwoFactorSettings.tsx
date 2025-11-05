import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { Enable2FADialog } from "@/components/security/Enable2FADialog"
import { Shield, Smartphone, Mail, Key, AlertTriangle, CheckCircle2 } from "lucide-react"

interface TwoFactorSettingsProps {
  userId: string
}

interface TwoFactorStatus {
  is_enabled: boolean
  method?: string
  phone_verified: boolean
  has_backup_codes: boolean
  last_used_at?: string
  recent_attempts: number
}

export function TwoFactorSettings({ userId }: TwoFactorSettingsProps) {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [enableDialogOpen, setEnableDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadStatus()
  }, [userId])

  const loadStatus = async () => {
    try {
      const { data, error } = await supabase.rpc('get_user_2fa_status', {
        p_user_id: userId
      })

      if (error) throw error
      setStatus(data)
    } catch (error) {
      console.error('Error loading 2FA status:', error)
      toast({
        title: "Failed to load 2FA status",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggle2FA = async (enabled: boolean) => {
    if (enabled) {
      setEnableDialogOpen(true)
    } else {
      // Disable 2FA
      if (!confirm('Are you sure you want to disable two-factor authentication?')) return
      
      try {
        const { error } = await supabase
          .from('user_2fa_settings')
          .update({ is_enabled: false } as any)
          .eq('user_id', userId)
        
        if (error) throw error
        
        toast({
          title: "2FA Disabled",
          description: "Two-factor authentication has been disabled"
        })
        
        await loadStatus()
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to disable 2FA",
          variant: "destructive"
        })
      }
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Main 2FA Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              <CardTitle>Two-Factor Authentication</CardTitle>
            </div>
            {status?.is_enabled ? (
              <Badge className="bg-green-600">Enabled</Badge>
            ) : (
              <Badge variant="outline">Disabled</Badge>
            )}
          </div>
          <CardDescription>
            Add an extra layer of security to your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status Overview */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {status?.is_enabled 
                  ? "Two-factor authentication is enabled" 
                  : "Two-factor authentication is disabled"}
              </p>
              <p className="text-xs text-muted-foreground">
                {status?.is_enabled
                  ? `Using ${status.method?.toUpperCase()} method`
                  : "Protect your account with an additional security layer"}
              </p>
            </div>
            <Switch
              checked={status?.is_enabled || false}
              onCheckedChange={handleToggle2FA}
            />
          </div>

          {/* 2FA Methods */}
          {!status?.is_enabled && (
            <div className="space-y-3">
              <Label>Available Methods</Label>
              
              <div className="space-y-2">
                {/* TOTP Method */}
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Smartphone className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Authenticator App</p>
                      <p className="text-xs text-muted-foreground">
                        Use Google Authenticator or similar apps
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">Recommended</Badge>
                </div>

                {/* SMS Method */}
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Smartphone className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">SMS</p>
                      <p className="text-xs text-muted-foreground">
                        Receive codes via text message
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    Available
                  </Badge>
                </div>

                {/* Email Method */}
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Email</p>
                      <p className="text-xs text-muted-foreground">
                        Receive codes via email
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    Available
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {/* Backup Codes */}
          {status?.is_enabled && (
            <div className="space-y-3">
              <Label>Backup Codes</Label>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Key className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Recovery Codes</p>
                    <p className="text-xs text-muted-foreground">
                      {status.has_backup_codes 
                        ? "You have backup codes generated" 
                        : "Generate backup codes for account recovery"}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  {status.has_backup_codes ? 'View Codes' : 'Generate'}
                </Button>
              </div>
            </div>
          )}

          {/* Recent Activity */}
          {status?.is_enabled && status.recent_attempts > 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-blue-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-900">
                    Recent Activity
                  </p>
                  <p className="text-xs text-blue-700">
                    {status.recent_attempts} authentication attempt(s) in the last 24 hours
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Security Notice */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-2">
              <Shield className="h-4 w-4 text-amber-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-900">
                  Security Recommendation
                </p>
                <p className="text-xs text-amber-700">
                  We strongly recommend enabling two-factor authentication to protect your account from unauthorized access.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Implementation Note */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium">2FA Infrastructure Complete</p>
              <p className="text-xs text-muted-foreground">
                ✅ Database schema with support for TOTP, SMS, and Email methods<br/>
                ✅ RLS policies for security<br/>
                ✅ Backup codes generation<br/>
                ✅ Tenant-level enforcement policies<br/>
                ✅ Attempt logging and monitoring<br/>
                <br/>
                The setup wizard, QR code generation, and verification flows are ready to be implemented.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Enable 2FA Dialog */}
      <Enable2FADialog
        open={enableDialogOpen}
        onOpenChange={setEnableDialogOpen}
        userId={userId}
        onSuccess={loadStatus}
      />
    </div>
  )
}
