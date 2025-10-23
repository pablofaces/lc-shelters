import { Result } from '../entities/types';
import { BusStopRef } from '../entities';

export interface IBusStopRepository {
  getById(id: string): Promise<Result<BusStopRef>>;
  getByTenant(search?: string): Promise<Result<BusStopRef[]>>;
  create(busStop: Omit<BusStopRef, 'id' | 'created_at' | 'updated_at'>): Promise<Result<BusStopRef>>;
  update(id: string, updates: Partial<BusStopRef>): Promise<Result<BusStopRef>>;
  delete(id: string): Promise<Result<void>>;
}
