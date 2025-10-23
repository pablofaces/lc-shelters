import { ProjectStatus } from '../entities';

export interface StatusTransition {
  from: ProjectStatus;
  to: ProjectStatus;
  requiresDocuments?: string[];
  automated?: boolean;
  allowedRoles?: string[];
}

export class StatusMachine {
  private static readonly transitions: StatusTransition[] = [
    // Draft phase
    { from: 'DRAFT', to: 'ELIGIBILITY_SUBMITTED', allowedRoles: ['User', 'Admin', 'Owner'] },
    
    // Eligibility phase
    { from: 'ELIGIBILITY_SUBMITTED', to: 'SURVEY_RECEIVED', automated: true, requiresDocuments: ['survey'] },
    { from: 'ELIGIBILITY_SUBMITTED', to: 'FACES_REJECTED', allowedRoles: ['Admin'] },
    
    // Survey phase
    { from: 'SURVEY_RECEIVED', to: 'TECHNICAL_PACK_READY', automated: true },
    { from: 'SURVEY_RECEIVED', to: 'PRECHECKS_IN_PROGRESS', allowedRoles: ['User', 'Admin', 'Owner'] },
    
    // Pre-checks phase
    { from: 'PRECHECKS_IN_PROGRESS', to: 'PRECHECKS_COMPLETE', automated: true, requiresDocuments: ['tm_precheck', 'im_precheck', 'enemalta_precheck'] },
    { from: 'PRECHECKS_COMPLETE', to: 'AWAITING_FACES_APPROVAL', automated: true },
    
    // Approval phase
    { from: 'AWAITING_FACES_APPROVAL', to: 'FACES_APPROVED', allowedRoles: ['Admin'] },
    { from: 'AWAITING_FACES_APPROVAL', to: 'FACES_REJECTED', allowedRoles: ['Admin'] },
    
    // DNO phase
    { from: 'FACES_APPROVED', to: 'DNO_SUBMITTED', allowedRoles: ['User', 'Admin', 'Owner'] },
    { from: 'DNO_SUBMITTED', to: 'DNO_APPROVED', allowedRoles: ['User', 'Admin', 'Owner'] },
    { from: 'DNO_SUBMITTED', to: 'DNO_REJECTED', allowedRoles: ['User', 'Admin', 'Owner'] },
    
    // Civil works phase
    { from: 'DNO_APPROVED', to: 'CIVIL_WORKS_IN_PROGRESS', allowedRoles: ['User', 'Admin', 'Owner'] },
    { from: 'CIVIL_WORKS_IN_PROGRESS', to: 'CIVIL_WORKS_DONE', allowedRoles: ['User', 'Admin', 'Owner'] },
    
    // Certification phase
    { from: 'CIVIL_WORKS_DONE', to: 'CERTIFIED', allowedRoles: ['User', 'Admin', 'Owner'], requiresDocuments: ['certification'] },
    
    // Installation phase
    { from: 'CERTIFIED', to: 'INSTALL_SCHEDULED', allowedRoles: ['Admin'] },
    { from: 'INSTALL_SCHEDULED', to: 'INSTALLED', automated: true },
    
    // Completion
    { from: 'INSTALLED', to: 'COMPLETE', automated: true },
  ];

  static validateTransition(
    from: ProjectStatus,
    to: ProjectStatus,
    userRole: string,
    hasRequiredDocuments: boolean = true
  ): { valid: boolean; reason?: string } {
    const transition = this.transitions.find(t => t.from === from && t.to === to);
    
    if (!transition) {
      return { valid: false, reason: 'Invalid status transition' };
    }

    // Check role permissions
    if (transition.allowedRoles && !transition.allowedRoles.includes(userRole)) {
      return { valid: false, reason: 'Insufficient permissions for this transition' };
    }

    // Check document requirements
    if (transition.requiresDocuments && !hasRequiredDocuments) {
      return { valid: false, reason: `Required documents missing: ${transition.requiresDocuments.join(', ')}` };
    }

    return { valid: true };
  }

  static getNextValidStatuses(
    currentStatus: ProjectStatus,
    userRole: string,
    hasRequiredDocuments: boolean = true
  ): ProjectStatus[] {
    return this.transitions
      .filter(t => 
        t.from === currentStatus && 
        (!t.allowedRoles || t.allowedRoles.includes(userRole)) &&
        (!t.requiresDocuments || hasRequiredDocuments)
      )
      .map(t => t.to);
  }

  static isAutomatedTransition(status: ProjectStatus): boolean {
    const transition = this.transitions.find(t => t.to === status);
    return transition?.automated || false;
  }

  static getTransitionRequirements(from: ProjectStatus, to: ProjectStatus): StatusTransition | null {
    return this.transitions.find(t => t.from === from && t.to === to) || null;
  }

  static getAllStatuses(): ProjectStatus[] {
    const statuses = new Set<ProjectStatus>();
    this.transitions.forEach(t => {
      statuses.add(t.from);
      statuses.add(t.to);
    });
    return Array.from(statuses);
  }

  static getStatusDisplayName(status: ProjectStatus): string {
    const names: Record<ProjectStatus, string> = {
      DRAFT: 'Draft',
      ELIGIBILITY_SUBMITTED: 'Eligibility Submitted',
      SURVEY_RECEIVED: 'Survey Received',
      TECHNICAL_PACK_READY: 'Technical Pack Ready',
      PRECHECKS_IN_PROGRESS: 'Pre-Checks In Progress',
      PRECHECKS_COMPLETE: 'Pre-Checks Complete',
      AWAITING_FACES_APPROVAL: 'Awaiting Faces Approval',
      FACES_APPROVED: 'Faces Approved',
      FACES_REJECTED: 'Faces Rejected',
      DNO_SUBMITTED: 'DNO Submitted',
      DNO_APPROVED: 'DNO Approved',
      DNO_REJECTED: 'DNO Rejected',
      CIVIL_WORKS_IN_PROGRESS: 'Civil Works In Progress',
      CIVIL_WORKS_DONE: 'Civil Works Done',
      CERTIFIED: 'Certified',
      INSTALL_SCHEDULED: 'Install Scheduled',
      INSTALLED: 'Installed',
      COMPLETE: 'Complete'
    };
    return names[status] || status;
  }

  static getStatusColor(status: ProjectStatus): string {
    // Since we use monochrome, return status indicator
    const colors: Record<ProjectStatus, string> = {
      DRAFT: '#666666', // Grey
      ELIGIBILITY_SUBMITTED: '#666666',
      SURVEY_RECEIVED: '#666666',
      TECHNICAL_PACK_READY: '#666666',
      PRECHECKS_IN_PROGRESS: '#666666',
      PRECHECKS_COMPLETE: '#666666',
      AWAITING_FACES_APPROVAL: '#FFA500', // Orange
      FACES_APPROVED: '#008000', // Green
      FACES_REJECTED: '#FF0000', // Red
      DNO_SUBMITTED: '#666666',
      DNO_APPROVED: '#008000',
      DNO_REJECTED: '#FF0000',
      CIVIL_WORKS_IN_PROGRESS: '#666666',
      CIVIL_WORKS_DONE: '#666666',
      CERTIFIED: '#008000',
      INSTALL_SCHEDULED: '#008000',
      INSTALLED: '#008000',
      COMPLETE: '#008000'
    };
    return colors[status] || '#666666';
  }
}
