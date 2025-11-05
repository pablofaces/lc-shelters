import * as React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "@/hooks/useTenant"
import { ProfilePhotoUpload } from "@/components/profile/ProfilePhotoUpload"
import { Loader2, CheckCircle2, AlertCircle, Phone, Mail, User, Linkedin } from "lucide-react"
import {
  EnhancedUserProfile,
  USER_TITLES,
  CONTACT_METHODS,
  LANGUAGES,
  COUNTRY_CODES,
  formatFullName
} from "@/domain/entities/userProfile"

interface EnhancedUserProfileFormProps {
  userId: string
  onSuccess?: () => void
}

export function EnhancedUserProfileForm({ userId, onSuccess }: EnhancedUserProfileFormProps) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<EnhancedUserProfile | null>(null)
  const { toast } = useToast()
  const { currentTenant } = useTenant()

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    first_name: '',
    last_name: '',
    mobile_number: '',
    mobile_country_code: '+356',
    office_phone: '',
    secondary_email: '',
    job_title: '',
    department: '',
    office_location: '',
    linkedin_url: '',
    preferred_contact_method: 'email' as const,
    best_contact_time: '',
    language_preference: 'en' as const,
    timezone: 'Europe/Malta'
  })

  useEffect(() => {
    loadProfile()
  }, [userId])

  const loadProfile = async () => {
    try {
      // Get user data
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('email, last_sign_in_at')
        .eq('id', userId)
        .single()

      if (userError) throw userError

      // Get tenant member data for current tenant
      const { data: memberData, error: memberError } = await supabase
        .from('tenant_members')
        .select(`
          *,
          tenants(name, type)
        `)
        .eq('user_id', userId)
        .eq('tenant_id', currentTenant?.tenant_id)
        .single()

      if (memberError) throw memberError

      const profileData = {
        user_id: userId,
        tenant_id: memberData.tenant_id,
        tenant_name: memberData.tenants?.name || '',
        email: userData.email,
        title: (memberData as any).title,
        first_name: (memberData as any).first_name || '',
        last_name: (memberData as any).last_name || '',
        role: memberData.role,
        mobile_number: (memberData as any).mobile_number,
        mobile_country_code: (memberData as any).mobile_country_code || '+356',
        mobile_verified: (memberData as any).mobile_verified || false,
        mobile_verified_at: (memberData as any).mobile_verified_at,
        office_phone: (memberData as any).office_phone,
        secondary_email: (memberData as any).secondary_email,
        job_title: (memberData as any).job_title,
        department: (memberData as any).department,
        office_location: (memberData as any).office_location,
        start_date: (memberData as any).start_date,
        profile_photo_url: (memberData as any).profile_photo_url,
        bio: (memberData as any).bio,
        preferred_contact_method: (memberData as any).preferred_contact_method || 'email',
        best_contact_time: (memberData as any).best_contact_time,
        language_preference: (memberData as any).language_preference || 'en',
        timezone: (memberData as any).timezone || 'Europe/Malta',
        active: memberData.active,
        last_login: userData.last_sign_in_at,
        created_at: memberData.joined_at || new Date().toISOString(),
        updated_at: memberData.last_login_at || new Date().toISOString()
      }

      setProfile(profileData as any)
      setFormData({
        title: profileData.title || '',
        first_name: profileData.first_name || '',
        last_name: profileData.last_name || '',
        mobile_number: profileData.mobile_number || '',
        mobile_country_code: profileData.mobile_country_code || '+356',
        office_phone: profileData.office_phone || '',
        secondary_email: profileData.secondary_email || '',
        job_title: profileData.job_title || '',
        department: profileData.department || '',
        office_location: profileData.office_location || '',
        linkedin_url: profileData.bio || '',
        preferred_contact_method: profileData.preferred_contact_method || 'email',
        best_contact_time: profileData.best_contact_time || '',
        language_preference: profileData.language_preference || 'en',
        timezone: profileData.timezone || 'Europe/Malta'
      })
    } catch (error) {
      console.error('Error loading profile:', error)
      toast({
        title: "Error loading profile",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const { error } = await supabase
        .from('tenant_members')
        .update({
          title: formData.title || null,
          first_name: formData.first_name,
          last_name: formData.last_name,
          mobile_number: formData.mobile_number || null,
          mobile_country_code: formData.mobile_country_code,
          office_phone: formData.office_phone || null,
          secondary_email: formData.secondary_email || null,
          job_title: formData.job_title || null,
          department: formData.department || null,
          office_location: formData.office_location || null,
          bio: formData.linkedin_url || null,
          preferred_contact_method: formData.preferred_contact_method,
          best_contact_time: formData.best_contact_time || null,
          language_preference: formData.language_preference,
          timezone: formData.timezone,
          last_login_at: new Date().toISOString()
        } as any)
        .eq('user_id', userId)
        .eq('tenant_id', currentTenant?.tenant_id)

      if (error) throw error

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully",
      })

      onSuccess?.()
      await loadProfile()
    } catch (error) {
      console.error('Error updating profile:', error)
      toast({
        title: "Error updating profile",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center py-8">
        <AlertCircle className="h-8 w-8 text-muted-foreground mr-2" />
        <p className="text-muted-foreground">Profile not found</p>
      </div>
    )
  }

  const getUserInitials = () => {
    if (profile.first_name && profile.last_name) {
      return `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase()
    }
    return profile.email.substring(0, 2).toUpperCase()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{formatFullName(profile)}</h2>
          <p className="text-muted-foreground">{profile.tenant_name}</p>
        </div>
        <Badge variant="outline" className="text-sm">
          {profile.role.replace(/_/g, ' ')}
        </Badge>
      </div>

      {/* Profile Photo */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Profile Photo
          </CardTitle>
          <CardDescription>
            Upload a professional photo for your profile
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfilePhotoUpload
            userId={userId}
            currentPhotoUrl={profile.profile_photo_url}
            userInitials={getUserInitials()}
            onPhotoUpdated={loadProfile}
          />
        </CardContent>
      </Card>

      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Personal Information
          </CardTitle>
          <CardDescription>
            Your basic information and contact details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <select
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value as any })}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="">Select title</option>
                {USER_TITLES.map((title) => (
                  <option key={title.value} value={title.value}>
                    {title.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="first_name">First Name *</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                placeholder="John"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="last_name">Last Name *</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                placeholder="Smith"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email (Primary)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="email"
                value={profile.email}
                disabled
                className="bg-muted"
              />
              <Badge variant="outline" className="bg-green-50 text-green-700">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Verified
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Contact admin to change your primary email
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="secondary_email">Secondary Email</Label>
            <Input
              id="secondary_email"
              type="email"
              value={formData.secondary_email}
              onChange={(e) => setFormData({ ...formData, secondary_email: e.target.value })}
              placeholder="john.smith@personal.com"
            />
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Contact Information
          </CardTitle>
          <CardDescription>
            How people can reach you
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number</Label>
              <div className="flex gap-2">
                <select
                  value={formData.mobile_country_code}
                  onChange={(e) => setFormData({ ...formData, mobile_country_code: e.target.value })}
                  className="w-[140px] h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {COUNTRY_CODES.map((code) => (
                    <option key={code.value} value={code.value}>
                      {code.flag} {code.value}
                    </option>
                  ))}
                </select>
                <Input
                  id="mobile"
                  value={formData.mobile_number}
                  onChange={(e) => setFormData({ ...formData, mobile_number: e.target.value })}
                  placeholder="9999 1234"
                  className="flex-1"
                />
              </div>
              {profile.mobile_verified ? (
                <Badge variant="outline" className="bg-green-50 text-green-700 text-xs">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              ) : formData.mobile_number ? (
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 text-xs">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Not Verified
                </Badge>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="office_phone">Office Phone</Label>
              <Input
                id="office_phone"
                value={formData.office_phone}
                onChange={(e) => setFormData({ ...formData, office_phone: e.target.value })}
                placeholder="+356 2145 1234"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Professional Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Professional Information
          </CardTitle>
          <CardDescription>
            Your role and department details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="job_title">Job Title</Label>
              <Input
                id="job_title"
                value={formData.job_title}
                onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                placeholder="Executive Secretary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                placeholder="Administration"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="office_location">Office Location</Label>
            <Input
              id="office_location"
              value={formData.office_location}
              onChange={(e) => setFormData({ ...formData, office_location: e.target.value })}
              placeholder="Main Office, Ground Floor"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkedin_url" className="flex items-center gap-2">
              <Linkedin className="h-4 w-4 text-blue-600" />
              LinkedIn Profile
            </Label>
            <Input
              id="linkedin_url"
              type="url"
              value={formData.linkedin_url}
              onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
              placeholder="https://www.linkedin.com/in/your-profile"
            />
            <p className="text-xs text-muted-foreground">
              Your professional LinkedIn profile URL
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Contact Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Contact Preferences</CardTitle>
          <CardDescription>
            How you prefer to be contacted
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Preferred Contact Method</Label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {CONTACT_METHODS.map((method) => (
                <Button
                  key={method.value}
                  type="button"
                  variant={formData.preferred_contact_method === method.value ? "default" : "outline"}
                  onClick={() => setFormData({ ...formData, preferred_contact_method: method.value })}
                  className="justify-start"
                >
                  <span className="mr-2">{method.icon}</span>
                  {method.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="best_contact_time">Best Time to Contact</Label>
            <Input
              id="best_contact_time"
              value={formData.best_contact_time}
              onChange={(e) => setFormData({ ...formData, best_contact_time: e.target.value })}
              placeholder="9:00 AM - 5:00 PM"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="language">Language Preference</Label>
              <select
                id="language"
                value={formData.language_preference}
                onChange={(e) => setFormData({ ...formData, language_preference: e.target.value as any })}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.flag} {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Input
                id="timezone"
                value={formData.timezone}
                onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                disabled
                className="bg-muted"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={loadProfile}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={saving || !formData.first_name || !formData.last_name}
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </div>
    </div>
  )
}
