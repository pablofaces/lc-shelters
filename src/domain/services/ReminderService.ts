import { Project } from '../entities';
import { NotificationService } from './NotificationService';

export class ReminderService {
  static async sendOverdueReminders(): Promise<void> {
    try {
      // In a real implementation, query for overdue projects
      const overdueProjects: Project[] = [];

      for (const project of overdueProjects) {
        await NotificationService.notifyOverdueProject(project);
      }
    } catch (error) {
      console.error('Failed to send overdue reminders:', error);
    }
  }

  static async sendEligibilityReminders(): Promise<void> {
    try {
      // In a real implementation, query projects in DRAFT status older than 5 days
      const draftProjects: Project[] = [];

      for (const project of draftProjects) {
        // Send reminder to submit eligibility
      }
    } catch (error) {
      console.error('Failed to send eligibility reminders:', error);
    }
  }

  static async sendPrecheckReminders(): Promise<void> {
    try {
      // In a real implementation, query projects in PRECHECKS_IN_PROGRESS status older than 7 days
      const precheckProjects: Project[] = [];

      for (const project of precheckProjects) {
        // Send reminder to complete pre-checks
      }
    } catch (error) {
      console.error('Failed to send precheck reminders:', error);
    }
  }

  static async sendDnoReminders(): Promise<void> {
    try {
      // In a real implementation, query projects in FACES_APPROVED status older than 10 days
      const dnoProjects: Project[] = [];

      for (const project of dnoProjects) {
        // Send reminder to submit DNO
      }
    } catch (error) {
      console.error('Failed to send DNO reminders:', error);
    }
  }

  static async sendInstallReminders(): Promise<void> {
    try {
      // In a real implementation, query projects in INSTALL_SCHEDULED status past install date
      const installProjects: Project[] = [];

      for (const project of installProjects) {
        // Send reminder for installation
      }
    } catch (error) {
      console.error('Failed to send install reminders:', error);
    }
  }

  static async runAllReminders(): Promise<void> {
    await Promise.allSettled([
      this.sendEligibilityReminders(),
      this.sendPrecheckReminders(),
      this.sendDnoReminders(),
      this.sendInstallReminders(),
      this.sendOverdueReminders(),
    ]);
  }

  static getNextReminderDate(project: Project): Date | null {
    const now = new Date();
    const lastUpdate = new Date(project.updated_at);

    switch (project.status) {
      case 'DRAFT':
        return new Date(lastUpdate.getTime() + 5 * 24 * 60 * 60 * 1000); // 5 days
      case 'SURVEY_RECEIVED':
        return new Date(lastUpdate.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days
      case 'FACES_APPROVED':
        return new Date(lastUpdate.getTime() + 10 * 24 * 60 * 60 * 1000); // 10 days
      case 'INSTALL_SCHEDULED':
        if (project.install_scheduled_date) {
          return new Date(new Date(project.install_scheduled_date).getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days after scheduled
        }
        break;
      default:
        return null;
    }

    return null;
  }

  static shouldSendReminder(project: Project): boolean {
    const nextReminder = this.getNextReminderDate(project);
    if (!nextReminder) return false;

    return new Date() >= nextReminder;
  }
}
