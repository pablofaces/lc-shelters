import { Result } from '../entities/types';
import { CommercialViability, TrafficImpressionData, CommercialContextScores } from '../entities';

export interface ICommercialViabilityRepository {
  // Commercial viability operations
  getByStopId(stopId: string): Promise<Result<CommercialViability>>;
  createOrUpdate(viability: Partial<CommercialViability>): Promise<Result<CommercialViability>>;
  calculateViability(stopId: string): Promise<Result<number>>;

  // Traffic impression data operations
  getTrafficData(stopId: string): Promise<Result<TrafficImpressionData>>;
  createOrUpdateTrafficData(data: Partial<TrafficImpressionData>): Promise<Result<TrafficImpressionData>>;

  // Commercial context operations
  getCommercialContext(stopId: string): Promise<Result<CommercialContextScores>>;
  createOrUpdateCommercialContext(data: Partial<CommercialContextScores>): Promise<Result<CommercialContextScores>>;
}
