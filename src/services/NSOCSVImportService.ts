/**
 * NSO CSV Import Service
 * 
 * Handles importing National Statistics Office (NSO) Malta data from CSV files.
 * Validates data, geocodes localities, and inserts into database.
 * 
 * @version 1.0.0
 */

import Papa from 'papaparse';
import { supabase } from '@/integrations/supabase/client';

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface NSODataRow {
  locality: string;
  population?: number;
  population_density?: number;
  median_age?: number;
  households?: number;
  median_income?: number;
  employment_rate?: number;
  business_count?: number;
  retail_establishments?: number;
  commercial_establishments?: number;
  annual_tourists?: number;
  hotel_capacity?: number;
  tourism_intensity_score?: number;
  daily_commuters?: number;
  public_transport_usage?: number;
  data_year: number;
  notes?: string;
}

export interface ImportResult {
  success: boolean;
  imported: number;
  errors: number;
  details: {
    imported: any[];
    errors: Array<{ row: any; error: string }>;
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

// ============================================
// NSO CSV IMPORT SERVICE
// ============================================

export class NSOCSVImportService {
  
  /**
   * Import NSO data from CSV file
   */
  static async importFromCSV(file: File): Promise<ImportResult> {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true, // Automatically convert numbers
        complete: async (results) => {
          const imported: any[] = [];
          const errors: Array<{ row: any; error: string }> = [];
          
          for (const row of results.data as any[]) {
            try {
              // Validate row
              const validation = this.validateRow(row);
              if (!validation.valid) {
                errors.push({ row, error: validation.error! });
                continue;
              }
              
              // Insert into database
              const { data, error } = await supabase
                .from('nso_locality_data')
                .upsert({
                  locality: row.locality,
                  population: row.population || null,
                  population_density: row.population_density || null,
                  median_age: row.median_age || null,
                  households: row.households || null,
                  median_income: row.median_income || null,
                  employment_rate: row.employment_rate || null,
                  business_count: row.business_count || null,
                  retail_establishments: row.retail_establishments || null,
                  commercial_establishments: row.commercial_establishments || null,
                  annual_tourists: row.annual_tourists || null,
                  hotel_capacity: row.hotel_capacity || null,
                  tourism_intensity_score: row.tourism_intensity_score || null,
                  daily_commuters: row.daily_commuters || null,
                  public_transport_usage: row.public_transport_usage || null,
                  data_year: row.data_year,
                  notes: row.notes || null,
                  updated_at: new Date().toISOString()
                }, { 
                  onConflict: 'locality',
                  ignoreDuplicates: false 
                })
                .select()
                .single();
              
              if (error) throw error;
              
              imported.push(data);
              
            } catch (error) {
              errors.push({ 
                row, 
                error: error instanceof Error ? error.message : 'Unknown error' 
              });
            }
          }
          
          resolve({
            success: true,
            imported: imported.length,
            errors: errors.length,
            details: { imported, errors }
          });
        },
        error: (error) => {
          reject(new Error(`CSV parsing failed: ${error.message}`));
        }
      });
    });
  }
  
  /**
   * Validate a data row
   */
  private static validateRow(row: any): ValidationResult {
    // Required fields
    if (!row.locality || typeof row.locality !== 'string') {
      return { valid: false, error: 'Missing or invalid locality' };
    }
    
    if (!row.data_year || typeof row.data_year !== 'number') {
      return { valid: false, error: 'Missing or invalid data_year' };
    }
    
    // Validate year range
    const currentYear = new Date().getFullYear();
    if (row.data_year < 2000 || row.data_year > currentYear) {
      return { valid: false, error: `Invalid data_year: ${row.data_year} (must be 2000-${currentYear})` };
    }
    
    // Validate numeric fields if present
    const numericFields = [
      'population', 'population_density', 'median_age', 'households',
      'median_income', 'employment_rate', 'business_count',
      'retail_establishments', 'commercial_establishments',
      'annual_tourists', 'hotel_capacity', 'tourism_intensity_score',
      'daily_commuters', 'public_transport_usage'
    ];
    
    for (const field of numericFields) {
      if (row[field] !== undefined && row[field] !== null && row[field] !== '') {
        const value = Number(row[field]);
        if (isNaN(value) || value < 0) {
          return { valid: false, error: `Invalid ${field}: must be a positive number` };
        }
      }
    }
    
    // Validate percentage fields (0-100)
    if (row.employment_rate !== undefined && row.employment_rate !== null) {
      if (row.employment_rate < 0 || row.employment_rate > 100) {
        return { valid: false, error: 'employment_rate must be between 0 and 100' };
      }
    }
    
    if (row.public_transport_usage !== undefined && row.public_transport_usage !== null) {
      if (row.public_transport_usage < 0 || row.public_transport_usage > 100) {
        return { valid: false, error: 'public_transport_usage must be between 0 and 100' };
      }
    }
    
    return { valid: true };
  }
  
  /**
   * Generate CSV template for download
   */
  static generateTemplate(): string {
    const headers = [
      'locality',
      'population',
      'population_density',
      'median_age',
      'households',
      'median_income',
      'employment_rate',
      'business_count',
      'retail_establishments',
      'commercial_establishments',
      'annual_tourists',
      'hotel_capacity',
      'tourism_intensity_score',
      'daily_commuters',
      'public_transport_usage',
      'data_year',
      'notes'
    ];
    
    const example = [
      'Valletta',
      '5730',
      '2500',
      '45',
      '2500',
      '25000',
      '65',
      '450',
      '120',
      '200',
      '500000',
      '1200',
      '95',
      '15000',
      '75',
      '2024',
      'Capital city - high tourism'
    ];
    
    return headers.join(',') + '\n' + example.join(',');
  }
  
  /**
   * Get all NSO data
   */
  static async getAllData(): Promise<any[]> {
    const { data, error } = await supabase
      .from('nso_locality_data')
      .select('*')
      .order('locality');
    
    if (error) throw error;
    return data || [];
  }
  
  /**
   * Get NSO data for a specific locality
   */
  static async getDataForLocality(locality: string): Promise<any | null> {
    const { data, error } = await supabase
      .from('nso_locality_data')
      .select('*')
      .eq('locality', locality)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  }
  
  /**
   * Delete NSO data for a locality
   */
  static async deleteLocality(locality: string): Promise<void> {
    const { error } = await supabase
      .from('nso_locality_data')
      .delete()
      .eq('locality', locality);
    
    if (error) throw error;
  }
  
  /**
   * Get import statistics
   */
  static async getStatistics(): Promise<{
    totalLocalities: number;
    latestYear: number;
    oldestYear: number;
    avgPopulation: number;
    totalPopulation: number;
  }> {
    const { data, error } = await supabase
      .from('nso_locality_data')
      .select('data_year, population');
    
    if (error) throw error;
    
    if (!data || data.length === 0) {
      return {
        totalLocalities: 0,
        latestYear: 0,
        oldestYear: 0,
        avgPopulation: 0,
        totalPopulation: 0
      };
    }
    
    const years = data.map(d => d.data_year).filter(y => y);
    const populations = data.map(d => d.population).filter(p => p);
    
    return {
      totalLocalities: data.length,
      latestYear: Math.max(...years),
      oldestYear: Math.min(...years),
      avgPopulation: populations.length > 0 
        ? Math.round(populations.reduce((sum, p) => sum + p, 0) / populations.length)
        : 0,
      totalPopulation: populations.reduce((sum, p) => sum + p, 0)
    };
  }
}
