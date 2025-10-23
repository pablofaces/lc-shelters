import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { AlertCircle } from "lucide-react"

export default function NoAccess() {
  const { user, signOut } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Sign out failed:', error)
    }
  }

  return (
    <PageLayout>
      <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                <AlertCircle className="h-8 w-8 text-muted-foreground" />
              </div>
            </div>
            <CardTitle className="text-2xl">No Access Yet</CardTitle>
            <CardDescription>
              Your account has been created, but you haven't been assigned to any organization yet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground space-y-2">
              <p>
                <strong>Email:</strong> {user?.email}
              </p>
              <p>
                To access the platform, you need to be invited by an administrator of a Local Council, Regional Council, or Faces organization.
              </p>
              <p>
                Please contact your organization's administrator to request access.
              </p>
            </div>
            <Button onClick={handleSignOut} variant="secondary" className="w-full">
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  )
}
