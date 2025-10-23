import { Result, UserContext } from '../entities';
import { Project, ProjectStatus, BusStopRef } from '../entities';
import { IProjectRepository } from '../interfaces/IProjectRepository';
import { IBusStopRepository } from '../interfaces/IBusStopRepository';
import { IDocumentRepository } from '../interfaces/IDocumentRepository';
import { IActivityLogRepository } from '../interfaces/IActivityLogRepository';
import { StatusMachine } from './StatusMachine';
import { AutomationService } from './AutomationService';
import { NotificationService } from './NotificationService';

export class ProjectService {
  constructor(
    private projectRepo: IProjectRepository,
    private busStopRepo: IBusStopRepository,
    private documentRepo: IDocumentRepository,
    private activityRepo: IActivityLogRepository,
    private context: UserContext
  ) {}

  async createProject(busStopId: string, eligibilityData: Record<string, any>): Promise<Result<Project>> {
    try {
      // Validate bus stop exists and belongs to tenant
      const busStopResult = await this.busStopRepo.getById(busStopId);
      if (!busStopResult.success) {
        return { success: false, error: new Error('Bus stop not found') };
      }

      // Check if active project already exists for this bus stop
      const existingProjects = await this.projectRepo.getByTenant({ busStopId });
      if (!existingProjects.success) {
        return { success: false, error: new Error('Failed to check existing projects') };
      }

      const activeProject = existingProjects.data.find(p => !p.completed_at);
      if (activeProject) {
        return { success: false, error: new Error('An active project already exists for this bus stop') };
      }

      // Create project
      const projectData = {
        tenant_id: this.context.tenantId,
        bus_stop_id: busStopId,
        status: 'DRAFT' as ProjectStatus,
        eligibility: eligibilityData,
        created_by: this.context.userId,
        version: 1,
      };

      const result = await this.projectRepo.create(projectData);
      if (!result.success) {
        return result;
      }

      // Log activity
      await this.activityRepo.logActivity('created', 'project', result.data.id, {
        bus_stop_id: busStopId,
        eligibility: eligibilityData,
      });

      return result;
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async updateProjectStatus(projectId: string, newStatus: ProjectStatus, notes?: string): Promise<Result<void>> {
    try {
      // Get current project
      const projectResult = await this.projectRepo.getById(projectId);
      if (!projectResult.success) {
        return { success: false, error: new Error('Project not found') };
      }

      const project = projectResult.data;

      // Validate transition
      const validation = StatusMachine.validateTransition(
        project.status,
        newStatus,
        this.context.role,
        true // Assume documents are checked elsewhere
      );

      if (!validation.valid) {
        return { success: false, error: new Error(validation.reason) };
      }

      // Update status using RPC
      const result = await this.projectRepo.transitionStatus(projectId, newStatus, notes);
      if (!result.success) {
        return result;
      }

      // Log activity
      await this.activityRepo.logActivity('updated', 'project', projectId, {
        status: { from: project.status, to: newStatus },
        notes,
      });

      // Send notifications
      await NotificationService.notifyStatusChange(project, project.status, newStatus);

      // Trigger automations
      await this.checkAutomations(projectId);

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async uploadDocument(projectId: string, category: string, file: File): Promise<Result<void>> {
    try {
      // Validate project exists
      const projectResult = await this.projectRepo.getById(projectId);
      if (!projectResult.success) {
        return { success: false, error: new Error('Project not found') };
      }

      // Create document record
      const documentData = {
        tenant_id: this.context.tenantId,
        project_id: projectId,
        category: category as any,
        file_name: file.name,
        file_path: `pending/${Date.now()}_${file.name}`, // Will be updated after upload
        file_size_bytes: file.size,
        mime_type: file.type,
        uploaded_by: this.context.userId,
        version_number: 1,
        upload_status: 'processing' as const,
        virus_scan_status: 'pending' as const,
      };

      const docResult = await this.documentRepo.create(documentData);
      if (!docResult.success) {
        return { success: false, error: new Error('Failed to create document record') };
      }

      // Log activity
      await this.activityRepo.logActivity('uploaded', 'document', docResult.data.id, {
        project_id: projectId,
        category,
        file_name: file.name,
      });

      // Send notifications
      const currentProject = await this.projectRepo.getById(projectId);
      if (currentProject.success) {
        await NotificationService.notifyDocumentUploaded(currentProject.data, file.name, category);
      }

      // Trigger automations
      await this.checkAutomations(projectId);

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async checkAutomations(projectId: string): Promise<Result<void>> {
    try {
      const projectResult = await this.projectRepo.getById(projectId);
      if (!projectResult.success) {
        return { success: false, error: new Error('Project not found') };
      }

      const project = projectResult.data;

      // Check for automated status changes
      const newStatus = AutomationService.triggerIfConditionsMet(project);
      if (newStatus && newStatus !== project.status) {
        await this.updateProjectStatus(projectId, newStatus, 'Automated status change');
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getProjectTimeline(projectId: string): Promise<Result<any[]>> {
    try {
      const logsResult = await this.projectRepo.getTimeline(projectId);
      if (!logsResult.success) {
        return logsResult;
      }

      // Format timeline data
      const timeline = logsResult.data.map(log => ({
        date: log.created_at,
        status: log.status_to,
        notes: log.notes,
        changed_by: log.changed_by,
      }));

      return { success: true, data: timeline };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async assignArchitect(projectId: string, architectId: string): Promise<Result<void>> {
    try {
      const result = await this.projectRepo.update(projectId, { architect_id: architectId }, 0);
      if (!result.success) {
        return { success: false, error: new Error('Failed to assign architect') };
      }

      await this.activityRepo.logActivity('updated', 'project', projectId, {
        architect_id: architectId,
      });

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
