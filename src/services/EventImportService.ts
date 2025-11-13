/**
 * Event Import Service
 * Handles CSV import and validation of events
 */

import Papa from 'papaparse';
import type { 
  CSVEventRow, 
  Event, 
  EventImportResult, 
  EventImportError,
  EventCategoryName 
} from '@/domain/entities/events';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export class EventImportService {
  
  /**
   * Import events from CSV file
   */
  async importFromCSV(file: File): Promise<EventImportResult> {
    const result: EventImportResult = {
      success: false,
      total_rows: 0,
      imported: 0,
      skipped: 0,
      errors: [],
      events: []
    };

    try {
      // Parse CSV
      const csvData = await this.parseCSV(file);
      result.total_rows = csvData.length;

      console.log(`📊 Parsed ${csvData.length} rows from CSV`);

      // Process each row
      for (let i = 0; i < csvData.length; i++) {
        const row = csvData[i];
        const rowNumber = i + 2; // +2 because row 1 is header, array is 0-indexed

        try {
          // Validate row
          const validationErrors = this.validateRow(row, rowNumber);
          if (validationErrors.length > 0) {
            result.errors.push(...validationErrors);
            result.skipped++;
            continue;
          }

          // Convert to Event object
          const event = await this.convertRowToEvent(row);

          // Insert into database
          const { data, error } = await supabase
            .from('events')
            .insert(event)
            .select()
            .single();

          if (error) {
            result.errors.push({
              row: rowNumber,
              message: `Database error: ${error.message}`,
              data: row
            });
            result.skipped++;
          } else {
            result.events.push(data);
            result.imported++;
            console.log(`✅ Imported: ${row.Name}`);
          }

        } catch (error: any) {
          result.errors.push({
            row: rowNumber,
            message: error.message,
            data: row
          });
          result.skipped++;
        }
      }

      result.success = result.imported > 0;
      console.log(`\n📊 Import complete: ${result.imported} imported, ${result.skipped} skipped`);

      return result;

    } catch (error: any) {
      console.error('❌ Import failed:', error);
      result.errors.push({
        row: 0,
        message: `Import failed: ${error.message}`
      });
      return result;
    }
  }

  /**
   * Parse CSV file
   */
  private parseCSV(file: File): Promise<CSVEventRow[]> {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          resolve(results.data as CSVEventRow[]);
        },
        error: (error) => {
          reject(new Error(`CSV parsing error: ${error.message}`));
        }
      });
    });
  }

  /**
   * Validate CSV row
   */
  private validateRow(row: CSVEventRow, rowNumber: number): EventImportError[] {
    const errors: EventImportError[] = [];

    // Required fields
    if (!row.Name || row.Name.trim() === '') {
      errors.push({
        row: rowNumber,
        field: 'Name',
        message: 'Name is required'
      });
    }

    if (!row.Type || row.Type.trim() === '') {
      errors.push({
        row: rowNumber,
        field: 'Type',
        message: 'Type is required'
      });
    }

    if (!row.Category || row.Category.trim() === '') {
      errors.push({
        row: rowNumber,
        field: 'Category',
        message: 'Category is required'
      });
    }

    if (!row['Start Date'] || row['Start Date'].trim() === '') {
      errors.push({
        row: rowNumber,
        field: 'Start Date',
        message: 'Start Date is required'
      });
    }

    if (!row['End Date'] || row['End Date'].trim() === '') {
      errors.push({
        row: rowNumber,
        field: 'End Date',
        message: 'End Date is required'
      });
    }

    // Validate dates
    if (row['Start Date']) {
      const startDate = this.parseDate(row['Start Date']);
      if (!startDate) {
        errors.push({
          row: rowNumber,
          field: 'Start Date',
          message: 'Invalid date format (use YYYY-MM-DD)'
        });
      }
    }

    if (row['End Date']) {
      const endDate = this.parseDate(row['End Date']);
      if (!endDate) {
        errors.push({
          row: rowNumber,
          field: 'End Date',
          message: 'Invalid date format (use YYYY-MM-DD)'
        });
      }
    }

    // Validate dates order
    if (row['Start Date'] && row['End Date']) {
      const startDate = this.parseDate(row['Start Date']);
      const endDate = this.parseDate(row['End Date']);
      if (startDate && endDate && startDate > endDate) {
        errors.push({
          row: rowNumber,
          field: 'End Date',
          message: 'End Date must be after Start Date'
        });
      }
    }

    // Validate attendance
    if (row['Expected Attendance']) {
      const attendance = parseInt(row['Expected Attendance']);
      if (isNaN(attendance) || attendance <= 0) {
        errors.push({
          row: rowNumber,
          field: 'Expected Attendance',
          message: 'Expected Attendance must be a positive number'
        });
      }
    }

    // Validate impact radius
    if (row['Impact Radius']) {
      const radius = parseInt(row['Impact Radius']);
      if (isNaN(radius) || radius <= 0) {
        errors.push({
          row: rowNumber,
          field: 'Impact Radius',
          message: 'Impact Radius must be a positive number'
        });
      }
    }

    // Validate impact multiplier
    if (row['Impact Multiplier']) {
      const multiplier = parseFloat(row['Impact Multiplier']);
      if (isNaN(multiplier) || multiplier <= 0) {
        errors.push({
          row: rowNumber,
          field: 'Impact Multiplier',
          message: 'Impact Multiplier must be a positive number'
        });
      }
    }

    return errors;
  }

  /**
   * Convert CSV row to Event object
   */
  private async convertRowToEvent(row: CSVEventRow): Promise<Partial<Event>> {
    const startDate = this.parseDate(row['Start Date'])!;
    const endDate = this.parseDate(row['End Date'])!;
    const isMultiDay = startDate.toDateString() !== endDate.toDateString();

    // Get coordinates from locality (geocoding)
    const coordinates = await this.geocodeLocation(row.Locality, row.Venue);

    // Get category defaults
    const categoryDefaults = await this.getCategoryDefaults(row.Category);

    const event: Partial<Event> = {
      // Basic Info
      name: row.Name.trim(),
      description: row.Description?.trim(),
      event_type: row.Type.trim(),
      category: row.Category.toLowerCase() as EventCategoryName,

      // Location
      locality: row.Locality?.trim(),
      venue_name: row.Venue?.trim(),
      lat: coordinates?.lat,
      lng: coordinates?.lng,

      // Timing
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      start_time: row['Start Time']?.trim(),
      end_time: row['End Time']?.trim(),
      is_multi_day: isMultiDay,
      is_recurring: false,

      // Attendance
      expected_attendance: row['Expected Attendance'] 
        ? parseInt(row['Expected Attendance']) 
        : undefined,
      attendance_source: 'estimated',
      attendance_confidence: 0.5,

      // Impact Parameters
      impact_radius_meters: row['Impact Radius']
        ? parseInt(row['Impact Radius'])
        : categoryDefaults?.default_radius_meters || 500,
      impact_multiplier: row['Impact Multiplier']
        ? parseFloat(row['Impact Multiplier'])
        : categoryDefaults?.default_impact_multiplier || 1.5,

      // Source
      source: (row.Source?.toLowerCase() as Event['source']) || 'manual',
      source_url: row['Website URL']?.trim(),

      // Status
      status: 'pending',
      verified: false,

      // Additional Data
      tags: row.Tags ? row.Tags.split(',').map(t => t.trim()) : [],
      ticket_url: row['Ticket URL']?.trim(),
      organizer: row.Organizer?.trim(),
      website_url: row['Website URL']?.trim()
    };

    return event;
  }

  /**
   * Parse date string to Date object
   */
  private parseDate(dateString: string): Date | null {
    // Try ISO format first (YYYY-MM-DD)
    const isoMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      const [, year, month, day] = isoMatch;
      return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    }

    // Try DD/MM/YYYY format
    const ddmmyyyyMatch = dateString.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (ddmmyyyyMatch) {
      const [, day, month, year] = ddmmyyyyMatch;
      return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    }

    // Try MM/DD/YYYY format
    const mmddyyyyMatch = dateString.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (mmddyyyyMatch) {
      const [, month, day, year] = mmddyyyyMatch;
      return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    }

    return null;
  }

  /**
   * Geocode location to get coordinates
   */
  private async geocodeLocation(
    locality?: string, 
    venue?: string
  ): Promise<{ lat: number; lng: number } | null> {
    // Try to find existing coordinates from bus stops in same locality
    if (locality) {
      const { data } = await supabase
        .from('bus_stop_refs')
        .select('lat, lng')
        .eq('locality', locality)
        .not('lat', 'is', null)
        .not('lng', 'is', null)
        .limit(1)
        .single();

      if (data) {
        return { lat: data.lat, lng: data.lng };
      }
    }

    // TODO: Implement Google Geocoding API if needed
    // For now, return null and let admin set coordinates manually
    return null;
  }

  /**
   * Get category defaults
   */
  private async getCategoryDefaults(categoryName: string): Promise<any> {
    const { data } = await supabase
      .from('event_categories')
      .select('*')
      .eq('name', categoryName.toLowerCase())
      .single();

    return data;
  }

  /**
   * Generate sample CSV template
   */
  generateTemplate(): string {
    const headers = [
      'Name',
      'Description',
      'Type',
      'Category',
      'Locality',
      'Venue',
      'Start Date',
      'End Date',
      'Start Time',
      'End Time',
      'Expected Attendance',
      'Impact Radius',
      'Impact Multiplier',
      'Source',
      'Ticket URL',
      'Website URL',
      'Organizer',
      'Tags'
    ];

    const sampleRows = [
      [
        'Malta Jazz Festival',
        'Annual international jazz festival',
        'festival',
        'festival',
        'Valletta',
        'Pjazza Teatru Rjal',
        '2025-07-15',
        '2025-07-18',
        '19:00',
        '23:00',
        '15000',
        '1000',
        '2.0',
        'manual',
        'https://maltajazzfestival.org',
        'https://maltajazzfestival.org',
        'Festivals Malta',
        'music,jazz,cultural'
      ],
      [
        'Notte Bianca',
        'All-night cultural celebration',
        'cultural',
        'cultural',
        'Valletta',
        'Various venues',
        '2025-10-04',
        '2025-10-04',
        '19:00',
        '04:00',
        '80000',
        '1500',
        '2.5',
        'manual',
        '',
        'https://nottebianca.mt',
        'Valletta Cultural Agency',
        'cultural,night,festival'
      ],
      [
        'Malta Fireworks Festival',
        'International fireworks competition',
        'festival',
        'fireworks',
        'Valletta',
        'Grand Harbour',
        '2025-04-28',
        '2025-04-30',
        '21:00',
        '23:00',
        '50000',
        '800',
        '2.0',
        'manual',
        '',
        'https://maltafireworksfestival.com',
        'Malta Tourism Authority',
        'fireworks,festival,cultural'
      ]
    ];

    const csv = [
      headers.join(','),
      ...sampleRows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    return csv;
  }

  /**
   * Download template as file
   */
  downloadTemplate(): void {
    const csv = this.generateTemplate();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'events_import_template.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
}

// Export singleton instance
export const eventImportService = new EventImportService();
