import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { EnhancedUserProfileForm } from "@/components/profile/EnhancedUserProfileForm"
import { TwoFactorSettings } from "@/components/security/TwoFactorSettings"
import { useAuth } from "@/hooks/useAuth"
import { Loader2 } from "lucide-react"
import { Separator } from "@/components/ui/separator"

export default function UserProfile() {
  const { user } = useAuth()

  if (!user) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto py-6 space-y-8">
        {/* Profile Information */}
        <div>
          <h1 className="text-3xl font-bold mb-2">My Profile</h1>
          <p className="text-muted-foreground">
            Manage your personal information and security settings
          </p>
        </div>

        {/* Profile Form */}
        <EnhancedUserProfileForm userId={user.id} />

        {/* Separator */}
        <Separator className="my-8" />

        {/* Security Settings */}
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold">Security</h2>
            <p className="text-muted-foreground">
              Manage your account security and authentication settings
            </p>
          </div>
          <TwoFactorSettings userId={user.id} />
        </div>
      </div>
    </PageLayout>
  )
}
