import { supabase } from '@/integrations/supabase/client';
import { PassengerDataImportRecord, PassengerDataImportResult } from '@/domain/entities/bus-stop-passenger-data';

/**
 * Service for importing bus stop passenger data from CSV/Excel
 */
export class PassengerDataImportService {
  /**
   * Parse month/year from header string or Excel date object
   * Supports formats: "Oct-22", "Oct 22", "October 2022", "10/2022", "2022-10", etc.
   * Also handles Excel date objects
   */
  static parseMonthYear(header: any): { year: number; month: number } | null {
    if (!header) return null;

    // Check if it's an Excel date object (JavaScript Date)
    if (header instanceof Date) {
      const year = header.getFullYear();
      const month = header.getMonth() + 1; // JavaScript months are 0-indexed
      return { year, month };
    }

    // Check if it's a number (Excel serial date)
    if (typeof header === 'number') {
      // Excel stores dates as numbers (days since 1900-01-01)
      // Convert to JavaScript Date
      const excelEpoch = new Date(1899, 11, 30); // Excel's epoch (Dec 30, 1899)
      const date = new Date(excelEpoch.getTime() + header * 86400000);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      return { year, month };
    }

    const headerStr = String(header).trim();

    // Month name mapping
    const monthNames: Record<string, number> = {
      jan: 1, january: 1,
      feb: 2, february: 2,
      mar: 3, march: 3,
      apr: 4, april: 4,
      may: 5,
      jun: 6, june: 6,
      jul: 7, july: 7,
      aug: 8, august: 8,
      sep: 9, september: 9,
      oct: 10, october: 10,
      nov: 11, november: 11,
      dec: 12, december: 12,
    };

    // Try format: "Oct-22", "Oct 22", "Oct/22"
    const shortFormat = headerStr.match(/^([a-z]+)[\s\-\/]?(\d{2})$/i);
    if (shortFormat) {
      const monthName = shortFormat[1].toLowerCase();
      const yearShort = parseInt(shortFormat[2], 10);
      const month = monthNames[monthName];
      
      if (month) {
        // Assume 20xx for years 00-99
        const year = yearShort < 100 ? 2000 + yearShort : yearShort;
        return { year, month };
      }
    }

    // Try format: "October 2022", "Oct 2022"
    const longFormat = headerStr.match(/^([a-z]+)[\s\-\/]?(\d{4})$/i);
    if (longFormat) {
      const monthName = longFormat[1].toLowerCase();
      const year = parseInt(longFormat[2], 10);
      const month = monthNames[monthName];
      
      if (month) {
        return { year, month };
      }
    }

    // Try format: "10/2022", "10-2022"
    const numericFormat = headerStr.match(/^(\d{1,2})[\s\-\/](\d{4})$/);
    if (numericFormat) {
      const month = parseInt(numericFormat[1], 10);
      const year = parseInt(numericFormat[2], 10);
      
      if (month >= 1 && month <= 12) {
        return { year, month };
      }
    }

    // Try format: "2022-10", "2022/10"
    const isoFormat = headerStr.match(/^(\d{4})[\s\-\/](\d{1,2})$/);
    if (isoFormat) {
      const year = parseInt(isoFormat[1], 10);
      const month = parseInt(isoFormat[2], 10);
      
      if (month >= 1 && month <= 12) {
        return { year, month };
      }
    }

    return null;
  }

  /**
   * Parse header row to extract month/year information
   * Returns array of { columnIndex, year, month } for each valid month column
   */
  static parseHeaderRow(headerRow: any[]): Array<{ columnIndex: number; year: number; month: number }> {
    const monthColumns: Array<{ columnIndex: number; year: number; month: number }> = [];

    console.log('Parsing header row:', headerRow);
    console.log('Header row types:', headerRow.map(h => typeof h));

    // Start from column 1 (skip column 0 which is TM Number)
    for (let i = 1; i < headerRow.length; i++) {
      const headerValue = headerRow[i];
      console.log(`Column ${i}: value="${headerValue}", type="${typeof headerValue}"`);
      
      const parsed = this.parseMonthYear(headerValue);
      if (parsed) {
        console.log(`  ✓ Parsed as: ${parsed.year}-${String(parsed.month).padStart(2, '0')}`);
        monthColumns.push({
          columnIndex: i,
          year: parsed.year,
          month: parsed.month,
        });
      } else {
        console.log(`  ✗ Could not parse`);
      }
    }

    return monthColumns;
  }

  /**
   * Parse Excel row using dynamic header information
   * Works with any month/year combination in the headers
   */
  static parseExcelRow(
    row: any[],
    monthColumns: Array<{ columnIndex: number; year: number; month: number }>
  ): PassengerDataImportRecord[] {
    const records: PassengerDataImportRecord[] = [];
    const tmRef = String(row[0]).trim(); // Column A: TM Number
    
    if (!tmRef) return records;

    // Create a record for each month column
    monthColumns.forEach(({ columnIndex, year, month }) => {
      const value = row[columnIndex];
      const passengerCount = parseInt(String(value || '0').replace(/,/g, ''), 10);
      
      if (!isNaN(passengerCount) && passengerCount >= 0) {
        records.push({
          tm_ref: tmRef,
          year,
          month,
          passenger_count: passengerCount,
        });
      }
    });

    return records;
  }

  /**
   * Bulk import passenger data records
   * Uses upsert to handle duplicates (update if exists)
   */
  static async bulkImport(records: PassengerDataImportRecord[]): Promise<PassengerDataImportResult> {
    const result: PassengerDataImportResult = {
      success: true,
      total_records: records.length,
      imported_records: 0,
      failed_records: 0,
      errors: [],
    };

    // First, get the mapping of tm_number to UUID
    // Ensure all TM numbers are strings and trimmed
    const uniqueTmNumbers = [...new Set(records.map(r => String(r.tm_ref).trim()))];
    
    console.log(`Looking up UUIDs for ${uniqueTmNumbers.length} unique TM numbers`);
    console.log('Sample TM numbers:', uniqueTmNumbers.slice(0, 10));
    
    // Use RPC function to avoid URL length limits with .in() operator
    // RPC can handle large arrays (1000+ items) without issues
    const tmNumberToId = new Map<string, string>();
    const RPC_BATCH_SIZE = 500; // RPC can handle much larger batches
    
    for (let i = 0; i < uniqueTmNumbers.length; i += RPC_BATCH_SIZE) {
      const batch = uniqueTmNumbers.slice(i, i + RPC_BATCH_SIZE);
      console.log(`Looking up batch ${Math.floor(i / RPC_BATCH_SIZE) + 1}/${Math.ceil(uniqueTmNumbers.length / RPC_BATCH_SIZE)}: ${batch.length} TM numbers`);
      
      const { data: busStops, error: lookupError } = await supabase
        .rpc('lookup_bus_stops_by_tm_numbers', {
          tm_numbers: batch
        });

      if (lookupError) {
        console.error('Error looking up bus stop IDs:', lookupError);
        result.success = false;
        result.failed_records = records.length;
        result.errors.push({
          row: 0,
          tm_ref: '',
          error: `Failed to lookup bus stop IDs: ${lookupError.message}`,
        });
        return result;
      }

      console.log(`  Found ${busStops?.length || 0} matches in this batch`);

      // Add to mapping
      busStops?.forEach(stop => {
        if (stop.tm_number) {
          const key = String(stop.tm_number).trim();
          tmNumberToId.set(key, stop.id);
        }
      });
    }

    console.log(`✓ Mapped ${tmNumberToId.size} TM numbers to UUIDs`);
    console.log('Sample mappings:', Array.from(tmNumberToId.entries()).slice(0, 5));
    
    // Check for missing mappings
    const missingTmNumbers = uniqueTmNumbers.filter(tm => !tmNumberToId.has(tm));
    if (missingTmNumbers.length > 0) {
      console.error(`✗ Missing ${missingTmNumbers.length} TM numbers from database:`, missingTmNumbers.slice(0, 20));
    }

    // Batch size for efficient imports
    const BATCH_SIZE = 500;
    
    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE);
      
      try {
        // Transform records to database format, looking up UUIDs
        const dbRecords = batch
          .map(record => {
            // Ensure tm_ref is a string and trimmed for lookup
            const tmNumber = String(record.tm_ref).trim();
            const busStopId = tmNumberToId.get(tmNumber);
            
            if (!busStopId) {
              console.warn(`TM number lookup failed: "${tmNumber}" (type: ${typeof record.tm_ref})`);
              result.errors.push({
                row: i + batch.indexOf(record) + 1,
                tm_ref: record.tm_ref,
                error: `TM number ${record.tm_ref} not found in bus_stop_refs`,
              });
              result.failed_records++;
              return null;
            }
            return {
              bus_stop_id: busStopId,
              year: record.year,
              month: record.month,
              passenger_count: record.passenger_count,
            };
          })
          .filter(r => r !== null);

        // Use upsert to insert or update existing records
        const { data, error } = await supabase
          .from('bus_stop_passenger_data')
          .upsert(dbRecords, {
            onConflict: 'bus_stop_id,year,month',
            ignoreDuplicates: false, // Update if exists
          })
          .select();

        if (error) {
          console.error('Batch import error:', error);
          result.failed_records += batch.length;
          result.success = false;
          
          batch.forEach((record, idx) => {
            result.errors.push({
              row: i + idx + 1,
              tm_ref: record.tm_ref,
              error: error.message,
            });
          });
        } else {
          result.imported_records += batch.length;
        }
      } catch (err: any) {
        console.error('Unexpected error during batch import:', err);
        result.failed_records += batch.length;
        result.success = false;
        
        batch.forEach((record, idx) => {
          result.errors.push({
            row: i + idx + 1,
            tm_ref: record.tm_ref,
            error: err.message || 'Unknown error',
          });
        });
      }
    }

    return result;
  }

  /**
   * Import from Excel/CSV file
   * Dynamically reads month/year from header row (first row)
   * Supports any date format: "Oct-22", "October 2022", "10/2022", etc.
   */
  static async importFromExcel(rows: any[][]): Promise<PassengerDataImportResult> {
    if (rows.length < 2) {
      return {
        success: false,
        total_records: 0,
        imported_records: 0,
        failed_records: 0,
        errors: [{ row: 0, tm_ref: '', error: 'File must have at least a header row and one data row' }],
      };
    }

    // Parse header row to get month/year information
    const headerRow = rows[0];
    const monthColumns = this.parseHeaderRow(headerRow);

    if (monthColumns.length === 0) {
      return {
        success: false,
        total_records: 0,
        imported_records: 0,
        failed_records: 0,
        errors: [{ 
          row: 0, 
          tm_ref: '', 
          error: 'No valid month/year columns found in header. Expected formats: "Oct-22", "October 2022", "10/2022", etc.' 
        }],
      };
    }

    console.log(`Found ${monthColumns.length} month columns:`, 
      monthColumns.map(c => `${c.year}-${String(c.month).padStart(2, '0')}`).join(', ')
    );

    const allRecords: PassengerDataImportRecord[] = [];
    
    // Parse data rows (skip header at index 0)
    for (let i = 1; i < rows.length; i++) {
      const records = this.parseExcelRow(rows[i], monthColumns);
      allRecords.push(...records);
    }

    console.log(`Parsed ${allRecords.length} passenger data records from ${rows.length - 1} bus stops`);
    
    return this.bulkImport(allRecords);
  }

  /**
   * Validate TM numbers exist in bus_stop_refs table
   * Uses batched queries to avoid Supabase .in() limits
   */
  static async validateTMReferences(tmRefs: string[]): Promise<{
    valid: string[];
    invalid: string[];
  }> {
    // Ensure all refs are strings and remove duplicates
    const uniqueRefs = [...new Set(tmRefs.map(ref => String(ref).trim()))];
    
    console.log(`Validating ${uniqueRefs.length} TM numbers...`);
    console.log('Sample TM numbers:', uniqueRefs.slice(0, 10));
    
    // Use RPC function to avoid URL length limits with .in() operator
    const validRefs = new Set<string>();
    const VALIDATION_BATCH_SIZE = 500; // RPC can handle much larger batches
    
    for (let i = 0; i < uniqueRefs.length; i += VALIDATION_BATCH_SIZE) {
      const batch = uniqueRefs.slice(i, i + VALIDATION_BATCH_SIZE);
      
      const { data, error } = await supabase
        .rpc('lookup_bus_stops_by_tm_numbers', {
          tm_numbers: batch
        });

      if (error) {
        console.error('Error validating TM numbers:', error);
        return { valid: [], invalid: uniqueRefs };
      }

      // Add found TM numbers to the valid set
      data?.forEach(row => {
        if (row.tm_number) {
          validRefs.add(String(row.tm_number));
        }
      });
    }

    console.log(`✓ Found ${validRefs.size} valid TM numbers out of ${uniqueRefs.length}`);

    const valid = uniqueRefs.filter(ref => validRefs.has(ref));
    const invalid = uniqueRefs.filter(ref => !validRefs.has(ref));

    if (invalid.length > 0) {
      console.warn(`✗ ${invalid.length} TM numbers not found in database`);
    }

    return { valid, invalid };
  }

  /**
   * Get passenger statistics for a bus stop
   */
  static async getPassengerStats(busStopId: string) {
    const { data, error } = await supabase
      .from('bus_stop_passenger_data')
      .select('*')
      .eq('bus_stop_id', busStopId)
      .order('year', { ascending: true })
      .order('month', { ascending: true });

    if (error || !data || data.length === 0) {
      return null;
    }

    const totalPassengers = data.reduce((sum, record) => sum + record.passenger_count, 0);
    const avgMonthly = Math.round(totalPassengers / data.length);
    
    const sortedByCount = [...data].sort((a, b) => b.passenger_count - a.passenger_count);
    const peak = sortedByCount[0];
    const lowest = sortedByCount[sortedByCount.length - 1];

    return {
      bus_stop_id: busStopId,
      total_passengers: totalPassengers,
      average_monthly_passengers: avgMonthly,
      peak_month: {
        year: peak.year,
        month: peak.month,
        count: peak.passenger_count,
      },
      lowest_month: {
        year: lowest.year,
        month: lowest.month,
        count: lowest.passenger_count,
      },
      data_points: data.length,
    };
  }
}
