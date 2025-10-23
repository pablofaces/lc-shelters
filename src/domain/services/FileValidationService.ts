import { Result } from '../entities';

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
  metadata?: {
    width?: number;
    height?: number;
    pageCount?: number;
    hash?: string;
  };
}

export class FileValidationService {
  private static readonly ALLOWED_TYPES = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/heic',
    'image/webp'
  ];

  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  private static readonly IMAGE_MIN_DIMENSIONS = { width: 800, height: 600 };
  private static readonly IMAGE_MAX_DIMENSIONS = { width: 5000, height: 5000 };

  static async validateFile(file: File): Promise<FileValidationResult> {
    // Check file type
    if (!this.ALLOWED_TYPES.includes(file.type)) {
      return {
        isValid: false,
        error: 'File type not allowed. Please upload PDF or image files (JPG, PNG, HEIC, WebP).'
      };
    }

    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: 'File size exceeds 10MB limit.'
      };
    }

    // Check filename
    if (!this.validateFileName(file.name)) {
      return {
        isValid: false,
        error: 'Filename contains invalid characters. Use only alphanumeric characters, underscores, and hyphens.'
      };
    }

    // For images, check dimensions
    if (file.type.startsWith('image/')) {
      const dimensionResult = await this.validateImageDimensions(file);
      if (!dimensionResult.isValid) {
        return dimensionResult;
      }
    }

    // Calculate hash
    const hash = await this.calculateHash(file);

    return {
      isValid: true,
      metadata: {
        hash,
        ...(file.type.startsWith('image/') ? await this.getImageDimensions(file) : {}),
        ...(file.type === 'application/pdf' ? { pageCount: await this.getPdfPageCount(file) } : {})
      }
    };
  }

  static validateFileType(file: File, allowedTypes: string[]): boolean {
    return allowedTypes.includes(file.type);
  }

  static validateFileSize(file: File, maxSizeMB: number): boolean {
    return file.size <= maxSizeMB * 1024 * 1024;
  }

  static async validateImageDimensions(file: File): Promise<FileValidationResult> {
    if (!file.type.startsWith('image/')) {
      return { isValid: true };
    }

    try {
      const dimensions = await this.getImageDimensions(file);

      if (!dimensions.width || !dimensions.height) {
        return {
          isValid: false,
          error: 'Unable to read image dimensions.'
        };
      }

      if (dimensions.width < this.IMAGE_MIN_DIMENSIONS.width ||
          dimensions.height < this.IMAGE_MIN_DIMENSIONS.height) {
        return {
          isValid: false,
          error: `Image too small. Minimum dimensions: ${this.IMAGE_MIN_DIMENSIONS.width}x${this.IMAGE_MIN_DIMENSIONS.height}px`
        };
      }

      if (dimensions.width > this.IMAGE_MAX_DIMENSIONS.width ||
          dimensions.height > this.IMAGE_MAX_DIMENSIONS.height) {
        return {
          isValid: false,
          error: `Image too large. Maximum dimensions: ${this.IMAGE_MAX_DIMENSIONS.width}x${this.IMAGE_MAX_DIMENSIONS.height}px`
        };
      }

      return {
        isValid: true,
        metadata: dimensions
      };
    } catch (error) {
      return {
        isValid: false,
        error: 'Failed to validate image dimensions.'
      };
    }
  }

  static validateFileName(fileName: string): boolean {
    // Allow alphanumeric, underscore, hyphen, dot
    const validPattern = /^[a-zA-Z0-9._-]+$/;
    return validPattern.test(fileName);
  }

  static async calculateHash(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  private static async getImageDimensions(file: File): Promise<{ width?: number; height?: number }> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      img.onerror = () => {
        resolve({});
      };
      img.src = URL.createObjectURL(file);
    });
  }

  private static async getPdfPageCount(file: File): Promise<number> {
    // In a real implementation, you would use a PDF library
    // For now, return a placeholder
    return 1;
  }

  static extractMetadata(file: File): Promise<Record<string, any>> {
    // In a real implementation, extract EXIF for images, metadata for PDFs
    // For now, return basic metadata
    return Promise.resolve({
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      lastModified: file.lastModified,
    });
  }
}
