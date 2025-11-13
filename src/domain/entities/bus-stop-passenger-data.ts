import { BaseEntity } from './index';

/**
 * Bus Stop Passenger Data
 * Monthly passenger count for each bus stop
 */
export interface BusStopPassengerData extends BaseEntity {
  bus_stop_id: string;      // TM reference number
  year: number;             // Year (e.g., 2022, 2023)
  month: number;            // Month (1-12)
  passenger_count: number;  // Number of passengers
}

/**
 * Passenger data import record (from CSV/Excel)
 */
export interface PassengerDataImportRecord {
  tm_ref: string;
  year: number;
  month: number;
  passenger_count: number;
}

/**
 * Bulk import result
 */
export interface PassengerDataImportResult {
  success: boolean;
  total_records: number;
  imported_records: number;
  failed_records: number;
  errors: Array<{
    row: number;
    tm_ref: string;
    error: string;
  }>;
}

/**
 * Passenger statistics for a bus stop
 */
export interface BusStopPassengerStats {
  bus_stop_id: string;
  total_passengers: number;
  average_monthly_passengers: number;
  peak_month: {
    year: number;
    month: number;
    count: number;
  };
  lowest_month: {
    year: number;
    month: number;
    count: number;
  };
  data_points: number;
}
