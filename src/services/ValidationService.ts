/**
 * Validation Service
 * 
 * Provides sanity checks and validation for all calculated metrics.
 * Ensures values are realistic and within acceptable bounds.
 * 
 * @version 1.0.0
 */

import { CALCULATION_CONSTANTS } from '@/config/calculation-constants';

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface ValidationResult {
  valid: boolean;
  value: number;
  originalValue?: number;
  warning?: string;
  adjustedValue?: number;
  adjustmentReason?: string;
}

export interface ValidationWarning {
  field: string;
  originalValue: number;
  adjustedValue: number;
  reason: string;
  severity: 'low' | 'medium' | 'high';
}

export interface MetricsValidationResult {
  valid: boolean;
  warnings: ValidationWarning[];
  adjustedMetrics: any;
}

// ============================================
// VALIDATION SERVICE
// ============================================

export class ValidationService {
  
  /**
   * Validate pedestrian flow count
   */
  static validatePedestrianFlow(value: number): ValidationResult {
    const { MAX_DAILY_PEDESTRIANS, MIN_DAILY_PEDESTRIANS } = CALCULATION_CONSTANTS;
    
    // Check if value is a valid number
    if (isNaN(value) || !isFinite(value)) {
      return {
        valid: false,
        value: MIN_DAILY_PEDESTRIANS,
        originalValue: value,
        warning: 'Invalid pedestrian flow value (NaN or Infinity)',
        adjustedValue: MIN_DAILY_PEDESTRIANS,
        adjustmentReason: 'Set to minimum value'
      };
    }
    
    // Check upper bound
    if (value > MAX_DAILY_PEDESTRIANS) {
      return {
        valid: false,
        value: MAX_DAILY_PEDESTRIANS,
        originalValue: value,
        warning: `Pedestrian flow (${value.toLocaleString()}) exceeds maximum realistic value (${MAX_DAILY_PEDESTRIANS.toLocaleString()})`,
        adjustedValue: MAX_DAILY_PEDESTRIANS,
        adjustmentReason: 'Capped at maximum realistic value'
      };
    }
    
    // Check lower bound
    if (value < MIN_DAILY_PEDESTRIANS) {
      return {
        valid: false,
        value: MIN_DAILY_PEDESTRIANS,
        originalValue: value,
        warning: `Pedestrian flow (${value}) below minimum realistic value (${MIN_DAILY_PEDESTRIANS})`,
        adjustedValue: MIN_DAILY_PEDESTRIANS,
        adjustmentReason: 'Set to minimum realistic value'
      };
    }
    
    // Value is valid
    return {
      valid: true,
      value
    };
  }
  
  /**
   * Validate CPM rate
   */
  static validateCPM(value: number): ValidationResult {
    const { MAX_CPM, MIN_CPM } = CALCULATION_CONSTANTS;
    
    // Check if value is a valid number
    if (isNaN(value) || !isFinite(value)) {
      return {
        valid: false,
        value: CALCULATION_CONSTANTS.BASE_CPM,
        originalValue: value,
        warning: 'Invalid CPM value (NaN or Infinity)',
        adjustedValue: CALCULATION_CONSTANTS.BASE_CPM,
        adjustmentReason: 'Set to base CPM'
      };
    }
    
    // Check upper bound
    if (value > MAX_CPM) {
      return {
        valid: false,
        value: MAX_CPM,
        originalValue: value,
        warning: `CPM (€${value.toFixed(2)}) exceeds maximum (€${MAX_CPM.toFixed(2)})`,
        adjustedValue: MAX_CPM,
        adjustmentReason: 'Capped at maximum CPM'
      };
    }
    
    // Check lower bound
    if (value < MIN_CPM) {
      return {
        valid: false,
        value: MIN_CPM,
        originalValue: value,
        warning: `CPM (€${value.toFixed(2)}) below minimum (€${MIN_CPM.toFixed(2)})`,
        adjustedValue: MIN_CPM,
        adjustmentReason: 'Set to minimum CPM'
      };
    }
    
    // Value is valid
    return {
      valid: true,
      value
    };
  }
  
  /**
   * Validate score (0-100 range)
   */
  static validateScore(value: number, scoreName: string): ValidationResult {
    const { MAX_COMMERCIAL_INTENSITY, MIN_COMMERCIAL_INTENSITY } = CALCULATION_CONSTANTS;
    
    // Check if value is a valid number
    if (isNaN(value) || !isFinite(value)) {
      return {
        valid: false,
        value: 0,
        originalValue: value,
        warning: `Invalid ${scoreName} value (NaN or Infinity)`,
        adjustedValue: 0,
        adjustmentReason: 'Set to 0'
      };
    }
    
    // Check upper bound
    if (value > MAX_COMMERCIAL_INTENSITY) {
      return {
        valid: false,
        value: MAX_COMMERCIAL_INTENSITY,
        originalValue: value,
        warning: `${scoreName} (${value}) exceeds maximum (${MAX_COMMERCIAL_INTENSITY})`,
        adjustedValue: MAX_COMMERCIAL_INTENSITY,
        adjustmentReason: 'Capped at 100'
      };
    }
    
    // Check lower bound
    if (value < MIN_COMMERCIAL_INTENSITY) {
      return {
        valid: false,
        value: MIN_COMMERCIAL_INTENSITY,
        originalValue: value,
        warning: `${scoreName} (${value}) below minimum (${MIN_COMMERCIAL_INTENSITY})`,
        adjustedValue: MIN_COMMERCIAL_INTENSITY,
        adjustmentReason: 'Set to 0'
      };
    }
    
    // Value is valid
    return {
      valid: true,
      value
    };
  }
  
  /**
   * Validate impressions count
   */
  static validateImpressions(value: number): ValidationResult {
    const { MAX_DAILY_IMPRESSIONS, MIN_DAILY_IMPRESSIONS } = CALCULATION_CONSTANTS;
    
    // Check if value is a valid number
    if (isNaN(value) || !isFinite(value)) {
      return {
        valid: false,
        value: MIN_DAILY_IMPRESSIONS,
        originalValue: value,
        warning: 'Invalid impressions value (NaN or Infinity)',
        adjustedValue: MIN_DAILY_IMPRESSIONS,
        adjustmentReason: 'Set to minimum value'
      };
    }
    
    // Check upper bound
    if (value > MAX_DAILY_IMPRESSIONS) {
      return {
        valid: false,
        value: MAX_DAILY_IMPRESSIONS,
        originalValue: value,
        warning: `Impressions (${value.toLocaleString()}) exceeds maximum (${MAX_DAILY_IMPRESSIONS.toLocaleString()})`,
        adjustedValue: MAX_DAILY_IMPRESSIONS,
        adjustmentReason: 'Capped at maximum realistic value'
      };
    }
    
    // Check lower bound
    if (value < MIN_DAILY_IMPRESSIONS) {
      return {
        valid: false,
        value: MIN_DAILY_IMPRESSIONS,
        originalValue: value,
        warning: `Impressions (${value}) below minimum (${MIN_DAILY_IMPRESSIONS})`,
        adjustedValue: MIN_DAILY_IMPRESSIONS,
        adjustmentReason: 'Set to minimum realistic value'
      };
    }
    
    // Value is valid
    return {
      valid: true,
      value
    };
  }
  
  /**
   * Validate confidence score (0-1 range)
   */
  static validateConfidence(value: number): ValidationResult {
    // Check if value is a valid number
    if (isNaN(value) || !isFinite(value)) {
      return {
        valid: false,
        value: 0,
        originalValue: value,
        warning: 'Invalid confidence value (NaN or Infinity)',
        adjustedValue: 0,
        adjustmentReason: 'Set to 0'
      };
    }
    
    // Check upper bound
    if (value > 1.0) {
      return {
        valid: false,
        value: 1.0,
        originalValue: value,
        warning: `Confidence (${value}) exceeds maximum (1.0)`,
        adjustedValue: 1.0,
        adjustmentReason: 'Capped at 1.0'
      };
    }
    
    // Check lower bound
    if (value < 0) {
      return {
        valid: false,
        value: 0,
        originalValue: value,
        warning: `Confidence (${value}) below minimum (0)`,
        adjustedValue: 0,
        adjustmentReason: 'Set to 0'
      };
    }
    
    // Value is valid
    return {
      valid: true,
      value
    };
  }
  
  /**
   * Validate all metrics for a bus stop
   */
  static validateStopMetrics(metrics: {
    pedestrianFlow?: number;
    cpm?: number;
    commercialIntensity?: number;
    tourismIntensity?: number;
    infrastructureScore?: number;
    viabilityScore?: number;
    impressions?: number;
    confidence?: number;
  }): MetricsValidationResult {
    const warnings: ValidationWarning[] = [];
    const adjustedMetrics = { ...metrics };
    
    // Validate pedestrian flow
    if (metrics.pedestrianFlow !== undefined) {
      const result = this.validatePedestrianFlow(metrics.pedestrianFlow);
      if (!result.valid) {
        warnings.push({
          field: 'pedestrianFlow',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.pedestrianFlow = result.value;
      }
    }
    
    // Validate CPM
    if (metrics.cpm !== undefined) {
      const result = this.validateCPM(metrics.cpm);
      if (!result.valid) {
        warnings.push({
          field: 'cpm',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.cpm = result.value;
      }
    }
    
    // Validate commercial intensity
    if (metrics.commercialIntensity !== undefined) {
      const result = this.validateScore(metrics.commercialIntensity, 'Commercial Intensity');
      if (!result.valid) {
        warnings.push({
          field: 'commercialIntensity',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.commercialIntensity = result.value;
      }
    }
    
    // Validate tourism intensity
    if (metrics.tourismIntensity !== undefined) {
      const result = this.validateScore(metrics.tourismIntensity, 'Tourism Intensity');
      if (!result.valid) {
        warnings.push({
          field: 'tourismIntensity',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.tourismIntensity = result.value;
      }
    }
    
    // Validate infrastructure score
    if (metrics.infrastructureScore !== undefined) {
      const result = this.validateScore(metrics.infrastructureScore, 'Infrastructure Score');
      if (!result.valid) {
        warnings.push({
          field: 'infrastructureScore',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.infrastructureScore = result.value;
      }
    }
    
    // Validate viability score
    if (metrics.viabilityScore !== undefined) {
      const result = this.validateScore(metrics.viabilityScore, 'Viability Score');
      if (!result.valid) {
        warnings.push({
          field: 'viabilityScore',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.viabilityScore = result.value;
      }
    }
    
    // Validate impressions
    if (metrics.impressions !== undefined) {
      const result = this.validateImpressions(metrics.impressions);
      if (!result.valid) {
        warnings.push({
          field: 'impressions',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.impressions = result.value;
      }
    }
    
    // Validate confidence
    if (metrics.confidence !== undefined) {
      const result = this.validateConfidence(metrics.confidence);
      if (!result.valid) {
        warnings.push({
          field: 'confidence',
          originalValue: result.originalValue!,
          adjustedValue: result.adjustedValue!,
          reason: result.adjustmentReason!,
          severity: this.getSeverity(result.originalValue!, result.adjustedValue!)
        });
        adjustedMetrics.confidence = result.value;
      }
    }
    
    return {
      valid: warnings.length === 0,
      warnings,
      adjustedMetrics
    };
  }
  
  /**
   * Determine severity of adjustment based on difference
   */
  private static getSeverity(original: number, adjusted: number): 'low' | 'medium' | 'high' {
    const percentDiff = Math.abs((original - adjusted) / original) * 100;
    
    if (percentDiff > 50) return 'high';
    if (percentDiff > 20) return 'medium';
    return 'low';
  }
  
  /**
   * Cross-validate metrics for logical consistency
   */
  static crossValidateMetrics(metrics: {
    pedestrianFlow?: number;
    impressions?: number;
    cpm?: number;
    commercialIntensity?: number;
    viabilityScore?: number;
  }): ValidationWarning[] {
    const warnings: ValidationWarning[] = [];
    
    // Check if impressions are consistent with pedestrian flow
    if (metrics.pedestrianFlow && metrics.impressions) {
      const expectedImpressions = metrics.pedestrianFlow * CALCULATION_CONSTANTS.VIEW_RATE * 
                                   CALCULATION_CONSTANTS.IMPRESSION_DURATION;
      const diff = Math.abs(metrics.impressions - expectedImpressions) / expectedImpressions;
      
      if (diff > 0.5) { // More than 50% difference
        warnings.push({
          field: 'impressions',
          originalValue: metrics.impressions,
          adjustedValue: expectedImpressions,
          reason: 'Impressions inconsistent with pedestrian flow',
          severity: 'medium'
        });
      }
    }
    
    // Check if CPM is consistent with commercial intensity
    if (metrics.cpm && metrics.commercialIntensity) {
      const expectedCPM = CALCULATION_CONSTANTS.BASE_CPM * 
                         (1 + (metrics.commercialIntensity / 100) * 0.5);
      const diff = Math.abs(metrics.cpm - expectedCPM) / expectedCPM;
      
      if (diff > 0.3) { // More than 30% difference
        warnings.push({
          field: 'cpm',
          originalValue: metrics.cpm,
          adjustedValue: expectedCPM,
          reason: 'CPM inconsistent with commercial intensity',
          severity: 'low'
        });
      }
    }
    
    return warnings;
  }
}
