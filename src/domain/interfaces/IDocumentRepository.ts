import { Result, DocumentCategory } from '../entities/types';
import { Document, DocumentVersion } from '../entities';

export interface IDocumentRepository {
  getById(id: string): Promise<Result<Document>>;
  getByProject(projectId: string, category?: DocumentCategory): Promise<Result<Document[]>>;
  create(document: Omit<Document, 'id' | 'created_at'>): Promise<Result<Document>>;
  update(id: string, updates: Partial<Document>): Promise<Result<Document>>;
  delete(id: string): Promise<Result<void>>;
  getVersions(documentId: string): Promise<Result<DocumentVersion[]>>;
  createVersion(documentId: string, version: Omit<DocumentVersion, 'id' | 'created_at'>): Promise<Result<DocumentVersion>>;
}
