import { supabase } from '@/integrations/supabase/client'

export interface PAZoningData {
  in_uca: boolean
  uca_name?: string
  in_aca: boolean
  aca_name?: string
  near_scheduled_property: boolean
  scheduled_distance?: number
  development_zone?: string
  zone_description?: string
  height_restriction?: number
  special_permits: string[]
  checked_at: string
}

export interface PAZoningResult {
  success: boolean
  data?: PAZoningData
  error?: string
}

/**
 * Service for interacting with PA Malta planning data
 */
export class PAMaltaService {
  /**
   * Check PA Malta zoning and heritage designations for given coordinates
   */
  static async checkZoning(latitude: number, longitude: number): Promise<PAZoningResult> {
    try {
      console.log(`🗺️ Checking PA Malta zoning for: ${latitude}, ${longitude}`)

      const { data, error } = await supabase.functions.invoke('check-pa-zoning', {
        body: { latitude, longitude }
      })

      if (error) {
        console.error('PA Malta API error:', error)
        return {
          success: false,
          error: error.message || 'Failed to check PA Malta zoning'
        }
      }

      if (!data.success) {
        return {
          success: false,
          error: data.error || 'PA Malta check failed'
        }
      }

      console.log('✅ PA Malta zoning data received:', data.data)
      return data as PAZoningResult

    } catch (error) {
      console.error('PA Malta service error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Format zoning data for display
   */
  static formatZoningInfo(data: PAZoningData): string[] {
    const info: string[] = []

    if (data.development_zone && data.development_zone !== 'Unknown') {
      info.push(`Development Zone: ${data.development_zone}`)
    }

    if (data.in_uca) {
      info.push(`⚠️ Within UCA: ${data.uca_name || 'Urban Conservation Area'}`)
    }

    if (data.in_aca) {
      info.push(`⚠️ Within ACA: ${data.aca_name || 'Archaeological Area'}`)
    }

    if (data.near_scheduled_property) {
      info.push(`⚠️ Near Scheduled Property (${data.scheduled_distance}m)`)
    }

    if (data.height_restriction) {
      info.push(`Height Limit: ${data.height_restriction}m`)
    }

    return info
  }

  /**
   * Check if site has heritage restrictions
   */
  static hasHeritageRestrictions(data: PAZoningData): boolean {
    return data.in_uca || data.in_aca || data.near_scheduled_property
  }

  /**
   * Get warning level based on zoning data
   */
  static getWarningLevel(data: PAZoningData): 'none' | 'low' | 'medium' | 'high' {
    if (data.in_aca || data.near_scheduled_property) {
      return 'high'
    }
    if (data.in_uca) {
      return 'medium'
    }
    if (data.special_permits.length > 0) {
      return 'low'
    }
    return 'none'
  }

  /**
   * Store zoning data in project eligibility
   */
  static formatForEligibility(data: PAZoningData) {
    return {
      pa_zoning: {
        in_uca: data.in_uca,
        uca_name: data.uca_name,
        in_aca: data.in_aca,
        aca_name: data.aca_name,
        near_scheduled_property: data.near_scheduled_property,
        scheduled_distance: data.scheduled_distance,
        development_zone: data.development_zone,
        zone_description: data.zone_description,
        height_restriction: data.height_restriction,
        special_permits: data.special_permits,
        checked_at: data.checked_at
      }
    }
  }
}
