import * as React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { Loader2, Upload, X, Camera } from "lucide-react"

interface ProfilePhotoUploadProps {
  userId: string
  currentPhotoUrl?: string
  userInitials: string
  onPhotoUpdated?: (url: string) => void
}

export function ProfilePhotoUpload({ 
  userId, 
  currentPhotoUrl, 
  userInitials,
  onPhotoUpdated 
}: ProfilePhotoUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [photoUrl, setPhotoUrl] = useState(currentPhotoUrl)
  const { toast } = useToast()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (JPG, PNG, GIF, etc.)",
        variant: "destructive"
      })
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive"
      })
      return
    }

    await uploadPhoto(file)
  }

  const uploadPhoto = async (file: File) => {
    setUploading(true)
    try {
      // Generate unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}-${Date.now()}.${fileExt}`
      const filePath = `profile-photos/${fileName}`

      // Upload to project-documents bucket
      const { error: uploadError, data } = await supabase.storage
        .from('project-documents')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        throw uploadError
      }

      // Get public URL (will work even if bucket is private, for authenticated users)
      const { data: urlData } = supabase.storage
        .from('project-documents')
        .getPublicUrl(filePath)

      const publicUrl = urlData.publicUrl

      // Get current tenant to update the correct tenant_members record
      const { data: { session } } = await supabase.auth.getSession()
      
      // Update user profile with photo URL for ALL tenant memberships
      const { error: updateError } = await supabase
        .from('tenant_members')
        .update({ profile_photo_url: publicUrl } as any)
        .eq('user_id', userId)

      if (updateError) throw updateError

      setPhotoUrl(publicUrl)
      onPhotoUpdated?.(publicUrl)

      toast({
        title: "Photo uploaded",
        description: "Your profile photo has been updated successfully"
      })
    } catch (error) {
      console.error('Error uploading photo:', error)
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      })
    } finally {
      setUploading(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRemovePhoto = async () => {
    if (!confirm('Are you sure you want to remove your profile photo?')) return

    setUploading(true)
    try {
      // Update user profile to remove photo URL
      const { error } = await supabase
        .from('tenant_members')
        .update({ profile_photo_url: null } as any)
        .eq('user_id', userId)

      if (error) throw error

      setPhotoUrl(undefined)
      onPhotoUpdated?.('')

      toast({
        title: "Photo removed",
        description: "Your profile photo has been removed"
      })
    } catch (error) {
      console.error('Error removing photo:', error)
      toast({
        title: "Failed to remove photo",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      <Label>Profile Photo</Label>
      
      <div className="flex items-center gap-4">
        {/* Avatar Preview */}
        <Avatar className="h-24 w-24">
          <AvatarImage src={photoUrl} alt="Profile photo" />
          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-2xl">
            {userInitials}
          </AvatarFallback>
        </Avatar>

        {/* Upload Controls */}
        <div className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                {photoUrl ? 'Change Photo' : 'Upload Photo'}
              </>
            )}
          </Button>

          {photoUrl && !uploading && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemovePhoto}
              className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <X className="h-4 w-4" />
              Remove Photo
            </Button>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Recommended: Square image, at least 200x200px. Max size: 5MB.
      </p>
    </div>
  )
}
