/**
 * Temporal Flow Service
 * 
 * Applies temporal adjustments to traffic flow calculations
 * based on hour of day, day of week, and month of year patterns.
 */

import { supabase } from '@/integrations/supabase/client'

export interface TemporalAdjustment {
  hour_multiplier: number
  day_multiplier: number
  month_multiplier: number
  total_multiplier: number
  hour: number
  day_of_week: number
  month: number
}

export interface HourlyPrediction {
  hour: number
  base_flow: number
  adjusted_flow: number
  multiplier: number
  timestamp: Date
}

export interface TemporalPattern {
  pattern_type: string
  pattern_key: string
  pattern_value: number
  multiplier: number
  category: string
  confidence: number
  source: string
  notes: string
}

export class TemporalFlowService {
  /**
   * Calculate temporal adjustment for a specific datetime
   */
  static async calculateTemporalAdjustment(
    datetime: Date,
    category: string = 'all'
  ): Promise<TemporalAdjustment | null> {
    try {
      const { data, error } = await supabase.rpc('calculate_temporal_adjustment', {
        p_datetime: datetime.toISOString(),
        p_category: category
      })

      if (error) {
        console.error('Error calculating temporal adjustment:', error)
        return null
      }

      return data as TemporalAdjustment
    } catch (error) {
      console.error('Failed to calculate temporal adjustment:', error)
      return null
    }
  }

  /**
   * Apply temporal adjustment to a base flow value
   */
  static async applyTemporalAdjustment(
    baseFlow: number,
    datetime: Date,
    category: string = 'all'
  ): Promise<number> {
    const adjustment = await this.calculateTemporalAdjustment(datetime, category)
    
    if (!adjustment) {
      return baseFlow // Return unadjusted if calculation fails
    }

    return Math.round(baseFlow * adjustment.total_multiplier)
  }

  /**
   * Generate hourly predictions for a 24-hour period
   */
  static async generateHourlyPredictions(
    baseFlow: number,
    startDate: Date,
    category: string = 'all'
  ): Promise<HourlyPrediction[]> {
    const predictions: HourlyPrediction[] = []

    for (let hour = 0; hour < 24; hour++) {
      const timestamp = new Date(startDate)
      timestamp.setHours(hour, 0, 0, 0)

      const adjustment = await this.calculateTemporalAdjustment(timestamp, category)
      
      if (adjustment) {
        predictions.push({
          hour,
          base_flow: baseFlow,
          adjusted_flow: Math.round(baseFlow * adjustment.total_multiplier),
          multiplier: adjustment.total_multiplier,
          timestamp
        })
      }
    }

    return predictions
  }

  /**
   * Get current temporal multiplier (for real-time calculations)
   */
  static async getCurrentMultiplier(category: string = 'all'): Promise<number> {
    const adjustment = await this.calculateTemporalAdjustment(new Date(), category)
    return adjustment?.total_multiplier || 1.0
  }

  /**
   * Get all temporal patterns from database
   */
  static async getAllPatterns(): Promise<TemporalPattern[]> {
    try {
      const { data, error } = await supabase
        .from('temporal_patterns')
        .select('*')
        .order('pattern_type', { ascending: true })
        .order('pattern_value', { ascending: true })

      if (error) {
        console.error('Error fetching temporal patterns:', error)
        return []
      }

      return data as TemporalPattern[]
    } catch (error) {
      console.error('Failed to fetch temporal patterns:', error)
      return []
    }
  }

  /**
   * Get patterns by type
   */
  static async getPatternsByType(
    patternType: 'hour_of_day' | 'day_of_week' | 'month_of_year',
    category: string = 'all'
  ): Promise<TemporalPattern[]> {
    try {
      const { data, error } = await supabase
        .from('temporal_patterns')
        .select('*')
        .eq('pattern_type', patternType)
        .eq('category', category)
        .order('pattern_value', { ascending: true })

      if (error) {
        console.error('Error fetching patterns by type:', error)
        return []
      }

      return data as TemporalPattern[]
    } catch (error) {
      console.error('Failed to fetch patterns by type:', error)
      return []
    }
  }

  /**
   * Calculate peak hours for a given day
   */
  static async getPeakHours(date: Date, category: string = 'all'): Promise<number[]> {
    const predictions = await this.generateHourlyPredictions(1000, date, category)
    
    // Find hours with multiplier > 1.5 (50% above baseline)
    const peakHours = predictions
      .filter(p => p.multiplier > 1.5)
      .map(p => p.hour)
      .sort((a, b) => a - b)

    return peakHours
  }

  /**
   * Calculate off-peak hours for a given day
   */
  static async getOffPeakHours(date: Date, category: string = 'all'): Promise<number[]> {
    const predictions = await this.generateHourlyPredictions(1000, date, category)
    
    // Find hours with multiplier < 0.7 (30% below baseline)
    const offPeakHours = predictions
      .filter(p => p.multiplier < 0.7)
      .map(p => p.hour)
      .sort((a, b) => a - b)

    return offPeakHours
  }

  /**
   * Format temporal adjustment for display
   */
  static formatAdjustment(adjustment: TemporalAdjustment): string {
    const percentage = Math.round((adjustment.total_multiplier - 1) * 100)
    const sign = percentage >= 0 ? '+' : ''
    return `${sign}${percentage}%`
  }

  /**
   * Get day name from day of week number
   */
  static getDayName(dayOfWeek: number): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    return days[dayOfWeek] || 'Unknown'
  }

  /**
   * Get month name from month number
   */
  static getMonthName(month: number): string {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ]
    return months[month - 1] || 'Unknown'
  }

  /**
   * Determine if current time is peak, off-peak, or normal
   */
  static async getTrafficPeriod(datetime: Date = new Date()): Promise<'peak' | 'off-peak' | 'normal'> {
    const adjustment = await this.calculateTemporalAdjustment(datetime)
    
    if (!adjustment) return 'normal'

    if (adjustment.total_multiplier > 1.5) return 'peak'
    if (adjustment.total_multiplier < 0.7) return 'off-peak'
    return 'normal'
  }
}
