import { Result } from '../entities/types';
import { StopInfrastructure } from '../entities';

export interface IInfrastructureRepository {
  getByStopId(stopId: string): Promise<Result<StopInfrastructure>>;
  getByTenant(tenantId: string): Promise<Result<StopInfrastructure[]>>;
  create(infrastructure: Omit<StopInfrastructure, 'id' | 'created_at' | 'updated_at'>): Promise<Result<StopInfrastructure>>;
  update(stopId: string, updates: Partial<StopInfrastructure>): Promise<Result<StopInfrastructure>>;
  delete(stopId: string): Promise<Result<void>>;
  calculateScore(stopId: string): Promise<Result<number>>;
  getCompletenessScore(stopId: string): Promise<Result<number>>;
}
