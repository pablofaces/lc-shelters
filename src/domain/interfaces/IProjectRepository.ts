import { Result, ProjectStatus } from '../entities/types';
import { Project, ProgressLog } from '../entities';

export interface IProjectRepository {
  getById(id: string): Promise<Result<Project>>;
  getByTenant(filters?: { status?: ProjectStatus; busStopId?: string }): Promise<Result<Project[]>>;
  create(project: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Result<Project>>;
  update(id: string, updates: Partial<Project>, currentVersion: number): Promise<Result<Project>>;
  delete(id: string): Promise<Result<void>>;
  getTimeline(projectId: string): Promise<Result<ProgressLog[]>>;
  getOverdueProjects(): Promise<Result<Project[]>>;
  transitionStatus(projectId: string, newStatus: ProjectStatus, notes?: string): Promise<Result<void>>;
}
