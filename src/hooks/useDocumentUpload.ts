import { useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { StorageService } from "@/services/StorageService"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"
import { DocumentCategory } from "@/domain/entities/types"

interface UploadDocumentParams {
  file: File
  projectId: string
  category: DocumentCategory
}

export function useDocumentUpload() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ file, projectId, category }: UploadDocumentParams) => {
      console.log('📤 useDocumentUpload called with:', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        projectId,
        category,
        tenantId: currentTenant?.tenant_id,
        userId: user?.id
      });

      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      // Upload file to storage
      console.log('🏗️ Calling StorageService.uploadFile...');
      const { path, error: uploadError } = await StorageService.uploadFile(
        file,
        projectId,
        category,
        currentTenant.tenant_id
      )

      if (uploadError) {
        console.error('❌ Storage upload failed:', uploadError);
        throw uploadError
      }

      console.log('✅ Storage upload successful, path:', path);

      // Prepare document data
      const documentData = {
        tenant_id: currentTenant.tenant_id,
        project_id: projectId,
        category,
        file_name: file.name,
        file_path: path,
        file_size_bytes: file.size,
        mime_type: file.type,
        uploaded_by: user.id,
        version_number: 1,
        upload_status: "complete",
        virus_scan_status: "pending",
      };

      console.log('📝 Inserting document record:', documentData);

      // Create document record in database
      const { data: document, error: dbError } = await supabase
        .from("documents")
        .insert(documentData)
        .select()
        .single()

      if (dbError) {
        console.error('❌ Database insert failed:', dbError);
        // If DB insert fails, try to clean up the uploaded file
        await StorageService.deleteFile(path)
        throw dbError
      }

      console.log('✅ Database insert successful:', document);
      return document
    },
    onSuccess: (_, variables) => {
      console.log('🔄 Invalidating queries for:', variables);
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["documents", "project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["documents", "all"] })
    },
  })
}

export function useDocumentDownload() {
  return useMutation({
    mutationFn: async (filePath: string) => {
      const { data, error } = await StorageService.downloadFile(filePath)
      
      if (error || !data) {
        throw error || new Error("Failed to download file")
      }

      return data
    },
  })
}
