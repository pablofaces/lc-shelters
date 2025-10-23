import { Project } from '../entities';

export interface Recipient {
  id: string;
  email: string;
  name: string;
  role: string;
}

export class RecipientService {
  static async getRecipientsForStatusChange(project: Project, newStatus: string): Promise<Recipient[]> {
    // In a real implementation, query tenant members based on status
    // For now, return mock recipients
    return [
      {
        id: 'faces-admin-1',
        email: 'admin@faces.com.mt',
        name: 'Faces Admin',
        role: 'Admin',
      },
      // Add tenant-specific recipients based on status
      ...(newStatus === 'FACES_APPROVED' ? [{
        id: 'tenant-admin-1',
        email: 'admin@localcouncil.mt',
        name: 'Council Admin',
        role: 'Admin',
      }] : [])
    ];
  }

  static async getSurveyRecipients(project: Project): Promise<Recipient[]> {
    return [
      {
        id: 'faces-survey-1',
        email: 'survey@faces.com.mt',
        name: 'Faces Survey Team',
        role: 'User',
      },
    ];
  }

  static async getDocumentRecipients(project: Project, category: string): Promise<Recipient[]> {
    const recipients: Recipient[] = [];

    // Faces recipients for certain document types
    if (['survey', 'certification'].includes(category)) {
      recipients.push({
        id: 'faces-review-1',
        email: 'review@faces.com.mt',
        name: 'Faces Review Team',
        role: 'User',
      });
    }

    // Tenant recipients for their documents
    if (['tm_precheck', 'im_precheck', 'enemalta_precheck', 'civil_works'].includes(category)) {
      recipients.push({
        id: 'tenant-user-1',
        email: 'user@localcouncil.mt',
        name: 'Council User',
        role: 'User',
      });
    }

    return recipients;
  }

  static async getOverdueRecipients(project: Project): Promise<Recipient[]> {
    return [
      {
        id: 'faces-overdue-1',
        email: 'overdue@faces.com.mt',
        name: 'Faces Overdue Monitor',
        role: 'Admin',
      },
    ];
  }

  static async getTenantAdmins(tenantId: string): Promise<Recipient[]> {
    // In a real implementation, query tenant_members where role IN ('Admin', 'Owner')
    return [
      {
        id: 'tenant-admin-1',
        email: 'admin@localcouncil.mt',
        name: 'Council Admin',
        role: 'Admin',
      },
    ];
  }

  static async getTenantMembers(tenantId: string): Promise<Recipient[]> {
    // In a real implementation, query all active tenant_members
    return [
      {
        id: 'tenant-user-1',
        email: 'user@localcouncil.mt',
        name: 'Council User',
        role: 'User',
      },
    ];
  }

  static async getFacesAdmins(): Promise<Recipient[]> {
    return [
      {
        id: 'faces-admin-1',
        email: 'admin@faces.com.mt',
        name: 'Faces Admin',
        role: 'Admin',
      },
    ];
  }
}
