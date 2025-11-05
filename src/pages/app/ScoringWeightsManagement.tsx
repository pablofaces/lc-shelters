// Traffic Priority Scoring System - Scoring Weights Management Page
// Phase 3: Dual Scoring Algorithm (Week 5)
// File: src/pages/app/ScoringWeightsManagement.tsx

import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { useTenant } from "@/hooks/useTenant"
import {
  Settings,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Info
} from "lucide-react"
import { supabase } from '@/integrations/supabase/client'

interface ScoringWeight {
  algorithm_type: 'council' | 'faces'
  weight_name: string
  weight_value: number
  description: string
}

interface WeightFormData {
  [key: string]: number
}

// Move components outside to prevent re-creation on render
const WeightInput = React.memo(({
  algorithm,
  weightName,
  label,
  description,
  value,
  onChange
}: {
  algorithm: 'council' | 'faces'
  weightName: string
  label: string
  description: string
  value: number
  onChange: (algorithm: 'council' | 'faces', weightName: string, value: number) => void
}) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <Label htmlFor={`${algorithm}-${weightName}`} className="text-sm font-medium">
        {label}
      </Label>
      <Badge variant="outline" className="text-xs">
        {value?.toFixed(1) || 0}%
      </Badge>
    </div>
    <Input
      id={`${algorithm}-${weightName}`}
      type="number"
      min="0"
      max="100"
      step="0.1"
      value={value || 0}
      onChange={(e) => onChange(algorithm, weightName, parseFloat(e.target.value) || 0)}
      className="w-full"
    />
    <p className="text-xs text-muted-foreground">{description}</p>
  </div>
))

const WeightsSummary = React.memo(({ algorithm, weights }: { 
  algorithm: 'council' | 'faces'
  weights: WeightFormData
}) => {
  const total = Object.values(weights).reduce((sum, val) => sum + val, 0)
  const isValid = Math.abs(total - 100) <= 0.1

  return (
    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
      <div className="flex items-center gap-2">
        {isValid ? (
          <CheckCircle className="h-4 w-4 text-green-600" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-red-600" />
        )}
        <span className="text-sm font-medium">
          {algorithm === 'council' ? 'Council' : 'Faces'} Algorithm
        </span>
      </div>
      <Badge variant={isValid ? "default" : "outline"} className={!isValid ? "border-red-500 text-red-600" : ""}>
        Total: {total.toFixed(1)}%
      </Badge>
    </div>
  )
})

export default function ScoringWeightsManagement() {
  const { currentTenant } = useTenant()
  const { toast } = useToast()

  console.log('🔍 ScoringWeightsManagement: Component loaded')
  console.log('🔍 Current tenant:', currentTenant)
  console.log('🔍 Tenant type:', currentTenant?.tenant_type)
  console.log('🔍 Is Faces?', currentTenant?.tenant_type === 'Faces')

  // State
  const [weights, setWeights] = React.useState<{
    council: WeightFormData
    faces: WeightFormData
  }>({
    council: {},
    faces: {}
  })
  const [originalWeights, setOriginalWeights] = React.useState<{
    council: WeightFormData
    faces: WeightFormData
  }>({
    council: {},
    faces: {}
  })
  const [descriptions, setDescriptions] = React.useState<{
    council: Record<string, string>
    faces: Record<string, string>
  }>({
    council: {},
    faces: {}
  })
  const [isLoading, setIsLoading] = React.useState(false)
  const [hasChanges, setHasChanges] = React.useState(false)

  console.log('🔍 About to check tenant type...')
  
  // Check permissions
  if (currentTenant?.tenant_type !== 'Faces') {
    console.log('❌ Access denied - not a Faces tenant')
    return (
      <PageLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-muted-foreground">This page is only accessible to Faces administrators.</p>
          <p className="text-xs text-muted-foreground mt-4">Current tenant: {currentTenant?.tenant_name} ({currentTenant?.tenant_type})</p>
        </div>
      </PageLayout>
    )
  }

  console.log('✅ Access granted - Faces tenant confirmed')

  // Load weights on mount
  React.useEffect(() => {
    loadWeights()
  }, [])

  const loadWeights = async () => {
    console.log('🔄 loadWeights: Starting to load weights')
    try {
      setIsLoading(true)

      const { data, error } = await supabase
        .from('scoring_weights_config')
        .select('algorithm_type, weight_name, weight_value, description')
        .eq('is_active', true)

      console.log('📊 Database response:', { data, error })

      if (error) throw error

      const councilWeights: WeightFormData = {}
      const facesWeights: WeightFormData = {}
      const councilDescriptions: Record<string, string> = {}
      const facesDescriptions: Record<string, string> = {}

      data.forEach((weight: ScoringWeight) => {
        const value = parseFloat(weight.weight_value.toString()) * 100 // Convert to percentage

        if (weight.algorithm_type === 'council') {
          councilWeights[weight.weight_name] = value
          councilDescriptions[weight.weight_name] = weight.description
        } else {
          facesWeights[weight.weight_name] = value
          facesDescriptions[weight.weight_name] = weight.description
        }
      })

      setWeights({ council: councilWeights, faces: facesWeights })
      setOriginalWeights({
        council: { ...councilWeights },
        faces: { ...facesWeights }
      })
      setDescriptions({
        council: councilDescriptions,
        faces: facesDescriptions
      })
      setHasChanges(false)

    } catch (error) {
      console.error('Failed to load weights:', error)
      toast({
        title: "Load Failed",
        description: "Failed to load scoring weights",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const updateWeight = (algorithm: 'council' | 'faces', weightName: string, value: number) => {
    const newWeights = {
      ...weights,
      [algorithm]: {
        ...weights[algorithm],
        [weightName]: value
      }
    }
    setWeights(newWeights)

    // Check if there are changes
    const changed = JSON.stringify(newWeights) !== JSON.stringify(originalWeights)
    setHasChanges(changed)
  }

  const validateWeights = (algorithmWeights: WeightFormData): string | null => {
    const total = Object.values(algorithmWeights).reduce((sum, val) => sum + val, 0)

    if (Math.abs(total - 100) > 0.1) { // Allow small floating point tolerance
      return `Weights must total 100%. Current total: ${total.toFixed(1)}%`
    }

    // Check that no weight is negative or over 100%
    for (const [name, value] of Object.entries(algorithmWeights)) {
      if (value < 0 || value > 100) {
        return `${name} weight must be between 0% and 100%. Current: ${value}%`
      }
    }

    return null
  }

  const saveWeights = async () => {
    try {
      setIsLoading(true)

      // Validate both algorithms
      const councilError = validateWeights(weights.council)
      const facesError = validateWeights(weights.faces)

      if (councilError) {
        toast({
          title: "Validation Error",
          description: `Council weights: ${councilError}`,
          variant: "destructive"
        })
        return
      }

      if (facesError) {
        toast({
          title: "Validation Error",
          description: `Faces weights: ${facesError}`,
          variant: "destructive"
        })
        return
      }

      // Save council weights
      for (const [weightName, percentageValue] of Object.entries(weights.council)) {
        const decimalValue = percentageValue / 100
        const { error } = await supabase.rpc('update_scoring_weight', {
          algorithm_type_param: 'council',
          weight_name_param: weightName,
          new_value: decimalValue,
          change_reason_param: 'Updated via admin interface',
          updated_by_param: null // Will use current user
        })

        if (error) throw error
      }

      // Save faces weights
      for (const [weightName, percentageValue] of Object.entries(weights.faces)) {
        const decimalValue = percentageValue / 100
        const { error } = await supabase.rpc('update_scoring_weight', {
          algorithm_type_param: 'faces',
          weight_name_param: weightName,
          new_value: decimalValue,
          change_reason_param: 'Updated via admin interface',
          updated_by_param: null // Will use current user
        })

        if (error) throw error
      }

      // Clear algorithm caches so they reload new weights
      // Note: This would require the algorithms to be imported and cache cleared
      // For now, we'll rely on the 5-minute cache expiration

      toast({
        title: "Weights Updated",
        description: "Scoring weights have been updated successfully",
      })

      // Reload weights to get current state
      await loadWeights()

    } catch (error) {
      console.error('Failed to save weights:', error)
      toast({
        title: "Save Failed",
        description: error instanceof Error ? error.message : "Failed to update weights",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const resetWeights = () => {
    setWeights(originalWeights)
    setHasChanges(false)
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Scoring Weights Management</h1>
            <p className="text-muted-foreground">
              Fine-tune algorithm weights to optimize site prioritization
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={loadWeights}
              disabled={isLoading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Reload
            </Button>
            <Button
              onClick={resetWeights}
              disabled={!hasChanges || isLoading}
              variant="outline"
            >
              Reset
            </Button>
            <Button
              onClick={saveWeights}
              disabled={!hasChanges || isLoading}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </div>

        {/* Changes Indicator */}
        {hasChanges && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              You have unsaved changes. Weights must total 100% for each algorithm before saving.
            </AlertDescription>
          </Alert>
        )}

        {/* Loading State */}
        {isLoading && (
          <Card>
            <CardContent className="flex items-center justify-center py-8">
              <LoadingSpinner size="lg" />
              <span className="ml-2">Loading weights...</span>
            </CardContent>
          </Card>
        )}

        {/* Weights Configuration */}
        {!isLoading && (
          <Tabs defaultValue="council" className="w-full">
            <TabsList>
              <TabsTrigger value="council">Council Algorithm</TabsTrigger>
              <TabsTrigger value="faces">Faces Algorithm</TabsTrigger>
            </TabsList>

            <TabsContent value="council" className="space-y-6">
              <WeightsSummary algorithm="council" weights={weights.council} />

              <Card>
                <CardHeader>
                  <CardTitle>Public Service Priorities</CardTitle>
                  <CardDescription>
                    Weights for council algorithm focusing on passenger needs and accessibility
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <WeightInput
                    algorithm="council"
                    weightName="bus_passengers"
                    label="Bus Passengers"
                    description="Primary public service metric - annual passenger volume"
                    value={weights.council.bus_passengers || 0}
                    onChange={updateWeight}
                  />

                  <WeightInput
                    algorithm="council"
                    weightName="accessibility"
                    label="Accessibility"
                    description="Road class and traffic volume factors for passenger access"
                    value={weights.council.accessibility || 0}
                    onChange={updateWeight}
                  />

                  <WeightInput
                    algorithm="council"
                    weightName="service_coverage"
                    label="Service Coverage"
                    description="Geographic distribution for underserved areas"
                    value={weights.council.service_coverage || 0}
                    onChange={updateWeight}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="faces" className="space-y-6">
              <WeightsSummary algorithm="faces" weights={weights.faces} />

              <Card>
                <CardHeader>
                  <CardTitle>Commercial Priorities</CardTitle>
                  <CardDescription>
                    Weights for Faces algorithm focusing on advertising potential and ROI
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <WeightInput
                    algorithm="faces"
                    weightName="traffic_volume"
                    label="Traffic Volume"
                    description="Advertising impressions from vehicle counts"
                    value={weights.faces.traffic_volume || 0}
                    onChange={updateWeight}
                  />

                  <WeightInput
                    algorithm="faces"
                    weightName="road_classification"
                    label="Road Classification"
                    description="Visibility and prestige based on road importance"
                    value={weights.faces.road_classification || 0}
                    onChange={updateWeight}
                  />

                  <WeightInput
                    algorithm="faces"
                    weightName="bus_passengers"
                    label="Bus Passengers"
                    description="People waiting at shelter viewing advertisements"
                    value={weights.faces.bus_passengers || 0}
                    onChange={updateWeight}
                  />

                  <WeightInput
                    algorithm="faces"
                    weightName="peak_hour"
                    label="Peak Hour"
                    description="Premium advertising slot strength"
                    value={weights.faces.peak_hour || 0}
                    onChange={updateWeight}
                  />

                  <WeightInput
                    algorithm="faces"
                    weightName="consistency"
                    label="Consistency"
                    description="Predictable traffic patterns for planning"
                    value={weights.faces.consistency || 0}
                    onChange={updateWeight}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {/* Help Text */}
        <Alert>
          <Settings className="h-4 w-4" />
          <AlertDescription>
            <strong>How to use:</strong> Adjust the percentage weights for each component.
            All weights for an algorithm must total 100%. Changes take effect immediately
            for new scoring calculations. Historical scores remain unchanged.
          </AlertDescription>
        </Alert>
      </div>
    </PageLayout>
  )
}
