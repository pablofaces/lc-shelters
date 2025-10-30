import { BaseEntity } from './index'

// Positioning Package Status
export type PositioningPackageStatus = 
  | 'draft'
  | 'generating'
  | 'ready'
  | 'sent_to_council'
  | 'approved'
  | 'rejected'

// Positioning Package File
export interface PositioningPackageFile {
  id: string
  file_name: string
  file_path: string
  file_size_bytes: number
  mime_type: string
  category: 'cad' | 'pdf' | 'documentation' | 'other'
  uploaded_at: string
}

// Positioning Package Entity
export interface PositioningPackage extends BaseEntity {
  project_id: string
  created_by: string
  
  // Package metadata
  package_version: number
  total_file_size_bytes: number
  
  // Status
  status: PositioningPackageStatus
  
  // Council feedback
  council_feedback?: string
  council_approved_at?: string
  council_approved_by?: string
  
  // Files
  files: PositioningPackageFile[]
}

// Enriched positioning package (with joins)
export interface PositioningPackageWithDetails extends PositioningPackage {
  project?: {
    id: string
    bus_stop_id: string
    status: string
    tenant_id: string
  }
  created_by_user?: {
    email: string
  }
  council_approved_by_user?: {
    email: string
  }
}
