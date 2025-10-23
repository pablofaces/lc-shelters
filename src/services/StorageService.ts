import { supabase } from "@/integrations/supabase/client"

export class StorageService {
  private static BUCKET_NAME = "project-documents"

  static async uploadFile(
    file: File,
    projectId: string,
    category: string,
    tenantId: string
  ): Promise<{ path: string; error: Error | null }> {
    try {
      // Generate unique file path
      const timestamp = Date.now()
      const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
      const filePath = `${tenantId}/${projectId}/${category}/${timestamp}_${sanitizedFileName}`

      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      return { path: filePath, error: null }
    } catch (error) {
      console.error("File upload error:", error)
      return { path: "", error: error as Error }
    }
  }

  static async downloadFile(filePath: string): Promise<{ data: Blob | null; error: Error | null }> {
    try {
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .download(filePath)

      if (error) throw error

      return { data, error: null }
    } catch (error) {
      console.error("File download error:", error)
      return { data: null, error: error as Error }
    }
  }

  static async getPublicUrl(filePath: string): Promise<string> {
    const { data } = supabase.storage
      .from(this.BUCKET_NAME)
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  static async deleteFile(filePath: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([filePath])

      if (error) throw error

      return { error: null }
    } catch (error) {
      console.error("File delete error:", error)
      return { error: error as Error }
    }
  }

  static async createSignedUrl(
    filePath: string,
    expiresIn: number = 3600
  ): Promise<{ url: string | null; error: Error | null }> {
    try {
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .createSignedUrl(filePath, expiresIn)

      if (error) throw error

      return { url: data.signedUrl, error: null }
    } catch (error) {
      console.error("Signed URL creation error:", error)
      return { url: null, error: error as Error }
    }
  }
}
