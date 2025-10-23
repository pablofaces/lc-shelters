import { ReminderService } from '../../domain/services/ReminderService';

export class ReminderScheduler {
  private static intervalId: NodeJS.Timeout | null = null;
  private static isRunning = false;

  static start(): void {
    if (this.intervalId) {
      console.log('Reminder scheduler already running');
      return;
    }

    // Run every 6 hours
    this.intervalId = setInterval(() => {
      this.runScheduledReminders();
    }, 6 * 60 * 60 * 1000);

    // Run immediately on start
    this.runScheduledReminders();

    console.log('Reminder scheduler started');
  }

  static stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.isRunning = false;
      console.log('Reminder scheduler stopped');
    }
  }

  static async runScheduledReminders(): Promise<void> {
    if (this.isRunning) {
      console.log('Reminder scheduler already running, skipping...');
      return;
    }

    this.isRunning = true;

    try {
      console.log('Running scheduled reminders...');
      await ReminderService.runAllReminders();
      console.log('Scheduled reminders completed');
    } catch (error) {
      console.error('Error running scheduled reminders:', error);
    } finally {
      this.isRunning = false;
    }
  }

  static async runManualReminders(): Promise<void> {
    console.log('Running manual reminders...');
    await ReminderService.runAllReminders();
    console.log('Manual reminders completed');
  }

  static getStatus(): {
    isRunning: boolean;
    nextRun: Date | null;
  } {
    const isRunning = this.isRunning;
    const nextRun = this.intervalId ? new Date(Date.now() + 6 * 60 * 60 * 1000) : null;

    return { isRunning, nextRun };
  }
}

// Auto-start in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  ReminderScheduler.start();
}
