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
      console.log('📁 StorageService.uploadFile called with:', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        projectId,
        category,
        tenantId,
        bucket: this.BUCKET_NAME
      });

      // Generate unique file path
      const timestamp = Date.now()
      const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
      const filePath = `${tenantId}/${projectId}/${category}/${timestamp}_${sanitizedFileName}`

      console.log('🔗 Generated file path:', filePath);
      console.log('📂 Folder structure breakdown:', {
        folder0_tenantId: filePath.split('/')[0],
        folder1_projectId: filePath.split('/')[1],
        folder2_category: filePath.split('/')[2],
        folder3_filename: filePath.split('/')[3]
      });

      // Upload file to storage
      console.log('⬆️ Starting Supabase storage upload...');
      const { error: uploadError } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        })

      if (uploadError) {
        console.error('❌ Supabase storage upload failed:', uploadError);
        throw uploadError
      }

      console.log('✅ Supabase storage upload successful');
      return { path: filePath, error: null }
    } catch (error) {
      console.error("❌ StorageService.uploadFile error:", error)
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
