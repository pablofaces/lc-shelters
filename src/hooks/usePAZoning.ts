import { useState } from 'react'
import { PAMaltaService, PAZoningData } from '@/services/paMaltaService'

export function usePAZoning() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [zoningData, setZoningData] = useState<PAZoningData | null>(null)

  const checkZoning = async (latitude: number, longitude: number) => {
    if (!latitude || !longitude) {
      setError('Coordinates are required')
      return null
    }

    setLoading(true)
    setError(null)

    try {
      const result = await PAMaltaService.checkZoning(latitude, longitude)

      if (!result.success || !result.data) {
        setError(result.error || 'Failed to check PA Malta zoning')
        return null
      }

      setZoningData(result.data)
      return result.data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      return null
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setZoningData(null)
    setError(null)
    setLoading(false)
  }

  return {
    checkZoning,
    loading,
    error,
    zoningData,
    reset,
    hasHeritageRestrictions: zoningData ? PAMaltaService.hasHeritageRestrictions(zoningData) : false,
    warningLevel: zoningData ? PAMaltaService.getWarningLevel(zoningData) : 'none'
  }
}
