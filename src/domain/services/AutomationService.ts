import { Project, ProjectStatus } from '../entities';

export class AutomationService {
  static triggerIfConditionsMet(project: Project): ProjectStatus | null {
    switch (project.status) {
      case 'ELIGIBILITY_SUBMITTED':
        // Check if survey document exists
        if (this.hasRequiredDocuments(project, ['survey'])) {
          return 'SURVEY_RECEIVED';
        }
        break;

      case 'SURVEY_RECEIVED':
        // Check if all pre-check documents exist
        if (this.hasRequiredDocuments(project, ['tm_precheck', 'im_precheck', 'enemalta_precheck'])) {
          return 'PRECHECKS_COMPLETE';
        }
        break;

      case 'PRECHECKS_COMPLETE':
        return 'AWAITING_FACES_APPROVAL';

      case 'FACES_APPROVED':
        // Could check for DNO submission, but that's manual
        break;

      case 'CERTIFIED':
        return 'INSTALL_SCHEDULED';

      case 'INSTALL_SCHEDULED':
        // Check if install date has passed (simplified)
        if (project.install_scheduled_date && new Date(project.install_scheduled_date) <= new Date()) {
          return 'INSTALLED';
        }
        break;

      case 'INSTALLED':
        return 'COMPLETE';

      default:
        break;
    }

    return null;
  }

  static checkEligibilityComplete(project: Project): boolean {
    // Check if eligibility questionnaire is complete
    return project.eligibility && Object.keys(project.eligibility).length > 0;
  }

  static checkSurveyUploaded(project: Project): boolean {
    return this.hasRequiredDocuments(project, ['survey']);
  }

  static checkPrechecksComplete(project: Project): boolean {
    return this.hasRequiredDocuments(project, ['tm_precheck', 'im_precheck', 'enemalta_precheck']);
  }

  static checkCertificationUploaded(project: Project): boolean {
    return this.hasRequiredDocuments(project, ['certification']);
  }

  static checkInstallConfirmed(project: Project): boolean {
    // Simplified - in real implementation, check for install confirmation document
    return true;
  }

  private static hasRequiredDocuments(project: Project, categories: string[]): boolean {
    // This is a simplified check - in real implementation, query documents
    // For now, assume documents exist if status allows
    return true;
  }

  static getOverdueProjects(projects: Project[]): Project[] {
    const now = new Date();
    const overdueThresholds = {
      'DRAFT': 5 * 24 * 60 * 60 * 1000, // 5 days
      'SURVEY_RECEIVED': 7 * 24 * 60 * 60 * 1000, // 7 days
      'FACES_APPROVED': 10 * 24 * 60 * 60 * 1000, // 10 days
      'INSTALL_SCHEDULED': 7 * 24 * 60 * 60 * 1000, // 7 days
    };

    return projects.filter(project => {
      const threshold = overdueThresholds[project.status as keyof typeof overdueThresholds];
      if (!threshold) return false;

      const lastUpdate = new Date(project.updated_at);
      return (now.getTime() - lastUpdate.getTime()) > threshold;
    });
  }

  static getNextReminderDate(project: Project, reminderType: string): Date | null {
    const baseDate = new Date(project.updated_at);

    switch (reminderType) {
      case 'eligibility':
        return new Date(baseDate.getTime() + 5 * 24 * 60 * 60 * 1000); // 5 days after draft
      case 'prechecks':
        return new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days after survey
      case 'dno':
        return new Date(baseDate.getTime() + 10 * 24 * 60 * 60 * 1000); // 10 days after approval
      case 'install':
        if (project.install_scheduled_date) {
          return new Date(new Date(project.install_scheduled_date).getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days after scheduled
        }
        break;
      default:
        return null;
    }

    return null;
  }
}
