import { Result } from '../entities/types';
import { Tenant, TenantMember } from '../entities';

export interface ITenantRepository {
  getById(id: string): Promise<Result<Tenant>>;
  getAll(): Promise<Result<Tenant[]>>;
  getMembers(tenantId: string): Promise<Result<TenantMember[]>>;
  addMember(tenantId: string, userId: string, role: string): Promise<Result<void>>;
  updateMember(tenantId: string, userId: string, role: string): Promise<Result<void>>;
  removeMember(tenantId: string, userId: string): Promise<Result<void>>;
}
