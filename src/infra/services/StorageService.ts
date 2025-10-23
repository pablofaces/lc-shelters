import { createClient } from '@supabase/supabase-js';
import { Result } from '../../domain/entities';

export class StorageService {
  private supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!
  );
  private bucketName = 'project-documents';

  async uploadFile(file: File, path: string): Promise<Result<{ path: string; url: string }>> {
    try {
      const { data, error } = await this.supabase.storage
        .from(this.bucketName)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      // Get public URL (though bucket is private, this gives the path)
      const { data: urlData } = this.supabase.storage
        .from(this.bucketName)
        .getPublicUrl(data.path);

      return {
        success: true,
        data: {
          path: data.path,
          url: urlData.publicUrl
        }
      };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async downloadFile(path: string): Promise<Result<Blob>> {
    try {
      const { data, error } = await this.supabase.storage
        .from(this.bucketName)
        .download(path);

      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getSignedUrl(path: string, expiresIn: number = 3600): Promise<Result<string>> {
    try {
      const { data, error } = await this.supabase.storage
        .from(this.bucketName)
        .createSignedUrl(path, expiresIn);

      if (error) throw error;

      return { success: true, data: data.signedUrl };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async deleteFile(path: string): Promise<Result<void>> {
    try {
      const { error } = await this.supabase.storage
        .from(this.bucketName)
        .remove([path]);

      if (error) throw error;

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  generateStoragePath(tenantId: string, projectId: string, category: string, filename: string): string {
    const timestamp = Date.now();
    return `${tenantId}/${projectId}/${category}/${timestamp}_${filename}`;
  }

  async createThumbnail(imagePath: string): Promise<Result<string>> {
    // In a real implementation, this would resize the image
    // For now, just return the original path
    return {
      success: true,
      data: imagePath.replace(/\.[^/.]+$/, '_thumb.jpg')
    };
  }

  async getFileMetadata(path: string): Promise<Result<any>> {
    try {
      const { data, error } = await this.supabase.storage
        .from(this.bucketName)
        .list(path.split('/').slice(0, -1).join('/'), {
          limit: 1,
          search: path.split('/').pop()
        });

      if (error) throw error;

      const file = data?.[0];
      if (!file) {
        throw new Error('File not found');
      }

      return {
        success: true,
        data: {
          size: file.metadata?.size,
          mimetype: file.metadata?.mimetype,
          lastModified: file.updated_at,
        }
      };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
