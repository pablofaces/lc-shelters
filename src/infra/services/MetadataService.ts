import { Result } from '../../domain/entities';

export interface FileMetadata {
  width?: number;
  height?: number;
  pageCount?: number;
  author?: string;
  title?: string;
  createdDate?: string;
  modifiedDate?: string;
  gpsLatitude?: number;
  gpsLongitude?: number;
  cameraModel?: string;
  software?: string;
}

export class MetadataService {
  static async extractExif(imageFile: File): Promise<Result<FileMetadata>> {
    try {
      // In a real implementation, use a library like exifr
      // For now, return mock metadata
      const metadata: FileMetadata = {
        width: 1920,
        height: 1080,
        createdDate: new Date(imageFile.lastModified).toISOString(),
        modifiedDate: new Date(imageFile.lastModified).toISOString(),
        cameraModel: 'Mock Camera',
        software: 'Mock Software',
      };

      return { success: true, data: metadata };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async extractPdfInfo(pdfFile: File): Promise<Result<FileMetadata>> {
    try {
      // In a real implementation, use pdf-lib or similar
      // For now, return mock metadata
      const metadata: FileMetadata = {
        pageCount: 5,
        author: 'Mock Author',
        title: pdfFile.name.replace('.pdf', ''),
        createdDate: new Date(pdfFile.lastModified).toISOString(),
        modifiedDate: new Date(pdfFile.lastModified).toISOString(),
        software: 'Mock PDF Software',
      };

      return { success: true, data: metadata };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async extractMetadata(file: File): Promise<Result<FileMetadata>> {
    if (file.type.startsWith('image/')) {
      return this.extractExif(file);
    } else if (file.type === 'application/pdf') {
      return this.extractPdfInfo(file);
    } else {
      // Basic metadata for other files
      return {
        success: true,
        data: {
          createdDate: new Date(file.lastModified).toISOString(),
          modifiedDate: new Date(file.lastModified).toISOString(),
        }
      };
    }
  }

  static async storeMetadata(documentId: string, metadata: FileMetadata): Promise<Result<void>> {
    try {
      // In a real implementation, update the documents.metadata JSONB field
      console.log(`Storing metadata for document ${documentId}:`, metadata);
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static formatMetadata(metadata: FileMetadata): Record<string, any> {
    return {
      dimensions: metadata.width && metadata.height ? `${metadata.width}x${metadata.height}` : undefined,
      pages: metadata.pageCount,
      author: metadata.author,
      title: metadata.title,
      created: metadata.createdDate,
      modified: metadata.modifiedDate,
      location: metadata.gpsLatitude && metadata.gpsLongitude ?
        `${metadata.gpsLatitude}, ${metadata.gpsLongitude}` : undefined,
      camera: metadata.cameraModel,
      software: metadata.software,
    };
  }
}
