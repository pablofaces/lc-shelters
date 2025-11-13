import * as React from "react"
import { useState, useEffect } from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { useTenant } from "@/hooks/useTenant"
import { supabase } from "@/integrations/supabase/client"
import { CheckCircle2, AlertCircle, HelpCircle, ArrowRight, Database } from "lucide-react"
import { Link } from "react-router-dom"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PassengerDataImport } from "@/components/admin/PassengerDataImport"
import { NSODataImport } from "@/components/admin/NSODataImport"

export default function AdminSettings() {
  const { currentTenant } = useTenant()
  const [emailFromAddress, setEmailFromAddress] = useState('')
  const [emailFromName, setEmailFromName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Load current settings
  useEffect(() => {
    loadEmailSettings()
  }, [])

  const loadEmailSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('setting_key, setting_value')
        .in('setting_key', ['email_from_address', 'email_from_name'])

      if (error) throw error

      data?.forEach(setting => {
        if (setting.setting_key === 'email_from_address') {
          setEmailFromAddress(setting.setting_value)
        } else if (setting.setting_key === 'email_from_name') {
          setEmailFromName(setting.setting_value)
        }
      })
    } catch (error) {
      console.error('Error loading email settings:', error)
    }
  }

  const saveEmailSettings = async () => {
    setLoading(true)
    setMessage(null)

    try {
      // Update email_from_address
      const { error: error1 } = await supabase.rpc('update_system_setting', {
        p_setting_key: 'email_from_address',
        p_setting_value: emailFromAddress
      })

      if (error1) throw error1

      // Update email_from_name
      const { error: error2 } = await supabase.rpc('update_system_setting', {
        p_setting_key: 'email_from_name',
        p_setting_value: emailFromName
      })

      if (error2) throw error2

      setMessage({ type: 'success', text: 'Email settings saved successfully!' })
    } catch (error) {
      console.error('Error saving email settings:', error)
      setMessage({ type: 'error', text: 'Failed to save email settings' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage your organization settings and preferences
          </p>
        </div>

        {/* Tenant Information */}
        <Card>
          <CardHeader>
            <CardTitle>Organization Information</CardTitle>
            <CardDescription>
              Basic details about your organization
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="org-name">Organization Name</Label>
              <Input
                id="org-name"
                defaultValue={currentTenant?.tenant_name}
                placeholder="Enter organization name"
                disabled
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="org-type">Organization Type</Label>
              <Input
                id="org-type"
                defaultValue={currentTenant?.tenant_type}
                placeholder="Local Council, Regional Council, etc."
                disabled
              />
            </div>
          </CardContent>
        </Card>

        {/* Email Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Email Settings</CardTitle>
            <CardDescription>
              Configure the default sender email for system notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {message && (
              <Alert variant={message.type === 'success' ? 'default' : 'default'}>
                {message.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600" />
                )}
                <AlertDescription className={message.type === 'success' ? 'text-green-600' : 'text-red-600'}>
                  {message.text}
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="email-from-name">From Name</Label>
              <Input
                id="email-from-name"
                value={emailFromName}
                onChange={(e) => setEmailFromName(e.target.value)}
                placeholder="Faces NGO"
              />
              <p className="text-sm text-muted-foreground">
                The name that will appear as the sender in emails
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email-from-address">From Email Address</Label>
              <Input
                id="email-from-address"
                type="email"
                value={emailFromAddress}
                onChange={(e) => setEmailFromAddress(e.target.value)}
                placeholder="planning@faces.mt"
              />
              <p className="text-sm text-muted-foreground">
                Must be a verified domain in Resend (e.g., planning@faces.mt)
              </p>
            </div>
            <Button onClick={saveEmailSettings} disabled={loading}>
              {loading ? 'Saving...' : 'Save Email Settings'}
            </Button>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription>
              Configure how you receive notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Email Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Receive email updates about project changes
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Status Change Alerts</Label>
                <p className="text-sm text-muted-foreground">
                  Get notified when project status changes
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Document Upload Alerts</Label>
                <p className="text-sm text-muted-foreground">
                  Notification when documents are uploaded
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Deadline Reminders</Label>
                <p className="text-sm text-muted-foreground">
                  Receive reminders for approaching deadlines
                </p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Security</CardTitle>
            <CardDescription>
              Manage security and access settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Two-Factor Authentication</Label>
                <p className="text-sm text-muted-foreground">
                  Add an extra layer of security
                </p>
              </div>
              <Button variant="secondary">Enable</Button>
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Session Timeout</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Automatically log out after period of inactivity
              </p>
              <Input type="number" defaultValue="30" placeholder="Minutes" />
            </div>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card>
          <CardHeader>
            <CardTitle>Data Management</CardTitle>
            <CardDescription>
              Import and manage system data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="passenger-data" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="passenger-data">
                  <Database className="h-4 w-4 mr-2" />
                  Passenger Data
                </TabsTrigger>
                <TabsTrigger value="nso-data">
                  <Database className="h-4 w-4 mr-2" />
                  NSO Statistics
                </TabsTrigger>
              </TabsList>
              <TabsContent value="passenger-data" className="mt-6">
                <PassengerDataImport />
              </TabsContent>
              <TabsContent value="nso-data" className="mt-6">
                <NSODataImport />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Admin Tools */}
        <Card>
          <CardHeader>
            <CardTitle>Admin Tools</CardTitle>
            <CardDescription>
              Manage platform content and settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              to="/app/admin/faq"
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted transition-colors"
            >
              <div className="flex items-center gap-3">
                <HelpCircle className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">FAQ Management</p>
                  <p className="text-sm text-muted-foreground">
                    Manage help center questions and answers
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-600">Danger Zone</CardTitle>
            <CardDescription>
              Irreversible and destructive actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Delete Organization</p>
                <p className="text-sm text-muted-foreground">
                  Permanently delete this organization and all its data
                </p>
              </div>
              <Button variant="secondary" className="text-red-600">
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  )
}
