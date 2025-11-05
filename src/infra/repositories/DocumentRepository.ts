import { supabase } from '@/integrations/supabase/client';
import { Result, DocumentCategory } from '../../domain/entities/types';
import { IDocumentRepository } from '../../domain/interfaces/IDocumentRepository';
import { Document, DocumentVersion, UserContext } from '../../domain/entities';

export class DocumentRepository implements IDocumentRepository {
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async getById(id: string): Promise<Result<Document>> {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByProject(projectId: string, category?: DocumentCategory): Promise<Result<Document[]>> {
    try {
      let query = supabase
        .from('documents')
        .select('*')
        .eq('project_id', projectId)
        // Don't filter by tenant_id - let RLS handle cross-tenant visibility
        .order('created_at', { ascending: false });

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      // Fetch user emails and roles for each document
      const documentsWithUsers = await Promise.all(
        (data || []).map(async (doc) => {
          if (doc.uploaded_by) {
            // Get user email
            const { data: email } = await supabase.rpc('get_user_email', { 
              user_id: doc.uploaded_by 
            });
            
            // Get user role from tenant_members
            const { data: memberData } = await supabase
              .from('tenant_members')
              .select('role')
              .eq('user_id', doc.uploaded_by)
              .eq('tenant_id', doc.tenant_id)
              .single();
            
            return { 
              ...doc, 
              uploader: { 
                email: email || 'Unknown',
                role: memberData?.role || null
              } 
            };
          }
          return doc;
        })
      );
      
      return { success: true, data: documentsWithUsers };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async create(document: Omit<Document, 'id' | 'created_at'>): Promise<Result<Document>> {
    try {
      const { data, error } = await supabase
        .from('documents')
        .insert(document)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async update(id: string, updates: Partial<Document>): Promise<Result<Document>> {
    try {
      const { data, error } = await supabase
        .from('documents')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async delete(id: string): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('documents')
        .update({ replaced_by: null }) // Soft delete
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getVersions(documentId: string): Promise<Result<DocumentVersion[]>> {
    try {
      const { data, error } = await supabase
        .from('document_versions')
        .select('*')
        .eq('document_id', documentId)
        .order('version_number', { ascending: false });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async createVersion(documentId: string, version: Omit<DocumentVersion, 'id' | 'created_at'>): Promise<Result<DocumentVersion>> {
    try {
      const { data, error } = await supabase
        .from('document_versions')
        .insert(version)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async replaceDocument(documentId: string, newFile: File, reason: string): Promise<Result<Document>> {
    try {
      // Get current document
      const currentDocResult = await this.getById(documentId);
      if (!currentDocResult.success) {
        return { success: false, error: new Error('Document not found') };
      }

      const currentDoc = currentDocResult.data;

      // Create version record
      const versionData = {
        document_id: documentId,
        version_number: currentDoc.version_number,
        file_path: currentDoc.file_path,
        file_size_bytes: currentDoc.file_size_bytes,
        uploaded_by: currentDoc.uploaded_by,
        replaced_reason: reason,
        archived: false,
      };

      const versionResult = await this.createVersion(documentId, versionData);
      if (!versionResult.success) {
        return { success: false, error: new Error('Failed to create version') };
      }

      // Update document with new file info
      const newPath = `replaced/${Date.now()}_${newFile.name}`;
      const updates = {
        file_name: newFile.name,
        file_path: newPath,
        file_size_bytes: newFile.size,
        mime_type: newFile.type,
        version_number: currentDoc.version_number + 1,
        replaced_by: undefined, // Reset replaced_by for new version
      };

      const updateResult = await this.update(documentId, updates);
      if (!updateResult.success) {
        return { success: false, error: new Error('Failed to update document') };
      }

      return updateResult;
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async revertToVersion(documentId: string, versionNumber: number): Promise<Result<Document>> {
    try {
      // Get the version to revert to
      const versionsResult = await this.getVersions(documentId);
      if (!versionsResult.success) {
        return { success: false, error: new Error('Failed to get versions') };
      }

      const targetVersion = versionsResult.data.find(v => v.version_number === versionNumber);
      if (!targetVersion) {
        return { success: false, error: new Error('Version not found') };
      }

      // Create a new version record for current state
      const currentDocResult = await this.getById(documentId);
      if (!currentDocResult.success) {
        return { success: false, error: new Error('Document not found') };
      }

      const currentDoc = currentDocResult.data;
      const versionData = {
        document_id: documentId,
        version_number: currentDoc.version_number,
        file_path: currentDoc.file_path,
        file_size_bytes: currentDoc.file_size_bytes,
        uploaded_by: this.context.userId,
        replaced_reason: `Reverted to version ${versionNumber}`,
        archived: false,
      };

      await this.createVersion(documentId, versionData);

      // Update document to target version
      const updates = {
        file_path: targetVersion.file_path,
        file_size_bytes: targetVersion.file_size_bytes,
        version_number: currentDoc.version_number + 1,
        replaced_by: undefined,
      };

      return this.update(documentId, updates);
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async archiveOldVersions(documentId: string, keepLast: number = 3): Promise<Result<void>> {
    try {
      // Get all versions
      const versionsResult = await this.getVersions(documentId);
      if (!versionsResult.success) {
        return { success: false, error: new Error('Failed to get versions') };
      }

      const versions = versionsResult.data.sort((a, b) => b.version_number - a.version_number);

      // Archive versions beyond the keep limit
      const toArchive = versions.slice(keepLast);
      for (const version of toArchive) {
        // In a real implementation, move to cold storage
        // For now, just mark as archived
        await supabase
          .from('document_versions')
          .update({ archived: true })
          .eq('id', version.id);
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getVersionHistory(documentId: string): Promise<Result<DocumentVersion[]>> {
    return this.getVersions(documentId);
  }
}
