import * as React from "react"
import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Ruler,
  TreeDeciduous,
  Building2,
  Droplets,
  Eye,
  Accessibility,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MapPin,
  FileText,
  Camera,
  Loader2,
  ArrowLeft,
  Save
} from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface SurveyData {
  // Site Measurements
  survey_date: string
  pavement_width_total: number
  pavement_width_effective: number
  pavement_width_minimum: number
  carriageway_width: number
  kerb_height: number
  cross_fall_percentage: number
  longitudinal_fall_percentage: number
  distance_to_nearest_boundary: number
  distance_to_nearest_tree: number
  distance_to_nearest_furniture: number
  distance_to_electrical_supply: number

  // Trees
  trees_within_5m: number
  trees_rpa_conflict: boolean
  tree_data: any[]

  // Utilities
  utilities_in_foundation_zone: boolean
  nearest_manhole_distance: number
  nearest_gully_distance: number
  utility_notes: string

  // Drainage
  drainage_adequate: boolean
  ponding_observed: boolean
  drainage_notes: string

  // Heritage
  in_uca: boolean
  in_aca: boolean
  near_scheduled_property: boolean
  heritage_notes: string

  // Visibility
  sightline_30m_clear: boolean
  sightline_50m_clear: boolean
  sightline_100m_clear: boolean
  visibility_obstructions: string

  // Accessibility
  dropped_kerb_present: boolean
  tactile_paving_present: boolean
  min_headroom_clearance: number
  accessibility_notes: string

  // General
  surface_material: string
  surface_condition: string
  surveyor_observations: string
  survey_limitations: string
}

interface SiteEvaluation {
  id: string
  project_id: string
  faces_user_id: string
  pa_malta_compliant: boolean
  transport_malta_compliant: boolean
  outdoor_media_suitable: boolean
  overall_suitability: 'suitable' | 'suitable_with_conditions' | 'not_suitable'
  conditions: string[]
  comments: string
  created_at: string
  updated_at: string
}

export default function SiteEvaluationCard() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const [evaluation, setEvaluation] = useState<SiteEvaluation | null>(null)
  const [comments, setComments] = useState('')
  const [overallSuitability, setOverallSuitability] = useState<'suitable' | 'suitable_with_conditions' | 'not_suitable'>('suitable')
  const [conditions, setConditions] = useState<string[]>([])

  // Fetch project data
  const { data: project, isLoading: projectLoading, error: projectError } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      console.log('Fetching project:', id)
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          bus_stop:bus_stop_refs!bus_stop_id(*),
          tenant:tenants!tenant_id(*)
        `)
        .eq('id', id)
        .single()
      
      if (error) {
        console.error('Project fetch error:', error)
        throw error
      }
      console.log('Project data:', data)
      return data
    },
    enabled: !!id
  })

  // Fetch survey data
  const { data: surveyData, isLoading: surveyLoading, error: surveyError } = useQuery({
    queryKey: ['survey_data', id],
    queryFn: async () => {
      console.log('Fetching survey data for project:', id)
      const { data, error } = await supabase
        .from('survey_data')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()
      
      if (error) {
        console.error('Survey data fetch error:', error)
        throw error
      }
      console.log('Survey data:', data)
      return data as SurveyData
    },
    enabled: !!id
  })

  // Fetch existing evaluation (if any) - table may not exist yet
  const { data: existingEvaluation, isLoading: evaluationLoading } = useQuery({
    queryKey: ['site_evaluation', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_evaluations')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      
      // Ignore 404 errors (table doesn't exist yet)
      if (error && error.code !== 'PGRST116') {
        console.warn('Site evaluations table not found (optional):', error)
      }
      return data as SiteEvaluation | null
    },
    enabled: !!id,
    retry: false // Don't retry if table doesn't exist
  })

  // Mock save evaluation mutation
  const saveEvaluation = {
    mutate: (evalData: Partial<SiteEvaluation>) => {
      console.log('Mock save evaluation:', evalData)
      toast({
        title: "Evaluation saved (Mock)",
        description: "Site evaluation has been saved successfully (mock implementation)",
      })
      setEvaluation(evalData as SiteEvaluation)
    },
    isPending: false
  }

  // Initialize form with existing evaluation
  useEffect(() => {
    if (existingEvaluation) {
      setEvaluation(existingEvaluation)
      setComments(existingEvaluation.comments || '')
      setOverallSuitability(existingEvaluation.overall_suitability)
      setConditions(existingEvaluation.conditions || [])
    }
  }, [existingEvaluation])

  // Compliance scoring
  const calculatePACompliance = (data: SurveyData) => {
    const checks = [
      data.pavement_width_total >= 2.5, // Minimum width
      data.kerb_height >= 100 && data.kerb_height <= 200, // Kerb height
      data.distance_to_nearest_boundary >= 1.0, // Boundary clearance
      data.dropped_kerb_present, // Accessibility
      data.tactile_paving_present, // Accessibility
      data.drainage_adequate, // Drainage
      !data.ponding_observed, // No ponding
      !data.utilities_in_foundation_zone, // No utilities in foundation
      !data.trees_rpa_conflict, // No tree conflicts
    ]
    return checks.filter(Boolean).length / checks.length * 100
  }

  const calculateTransportMaltaCompliance = (data: SurveyData) => {
    const checks = [
      data.carriageway_width >= 6.0, // Road width
      data.distance_to_nearest_furniture >= 0.5, // Furniture clearance
      data.surface_condition !== 'poor' && data.surface_condition !== 'damaged',
      data.longitudinal_fall_percentage <= 8.0, // Gradient
      data.cross_fall_percentage >= 1.5 && data.cross_fall_percentage <= 3.0,
    ]
    return checks.filter(Boolean).length / checks.length * 100
  }

  const calculateOutdoorMediaSuitability = (data: SurveyData) => {
    const checks = [
      data.sightline_30m_clear,
      data.sightline_50m_clear,
      data.sightline_100m_clear,
      !data.in_uca && !data.in_aca && !data.near_scheduled_property, // Heritage clearance
      data.pavement_width_effective >= 3.0, // Advertising space
      !data.visibility_obstructions || data.visibility_obstructions === '' || data.visibility_obstructions.length < 50,
    ]
    return checks.filter(Boolean).length / checks.length * 100
  }

  const handleSave = () => {
    if (!surveyData) return

    const paCompliance = calculatePACompliance(surveyData)
    const transportCompliance = calculateTransportMaltaCompliance(surveyData)
    const mediaSuitability = calculateOutdoorMediaSuitability(surveyData)

    saveEvaluation.mutate({
      pa_malta_compliant: paCompliance >= 80,
      transport_malta_compliant: transportCompliance >= 80,
      outdoor_media_suitable: mediaSuitability >= 70,
      overall_suitability: overallSuitability,
      conditions: conditions,
      comments: comments
    })
  }

  const handleConditionToggle = (condition: string, checked: boolean) => {
    if (checked) {
      setConditions([...conditions, condition])
    } else {
      setConditions(conditions.filter(c => c !== condition))
    }
  }

  if (projectLoading || surveyLoading || evaluationLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (projectError || surveyError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Alert className="max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p className="font-semibold">Error loading data:</p>
              {projectError && <p>Project: {(projectError as Error).message}</p>}
              {surveyError && <p>Survey: {(surveyError as Error).message}</p>}
            </div>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (!project || !surveyData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Alert className="max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p>Project ID: {id}</p>
              <p>Project loaded: {project ? 'Yes' : 'No'}</p>
              <p>Survey data loaded: {surveyData ? 'Yes' : 'No'}</p>
              <p className="mt-2">Please ensure the survey has been submitted.</p>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const paScore = calculatePACompliance(surveyData)
  const transportScore = calculateTransportMaltaCompliance(surveyData)
  const mediaScore = calculateOutdoorMediaSuitability(surveyData)

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Site Evaluation</h1>
          <p className="text-muted-foreground">
            Bus Stop {project.bus_stop?.bus_stop_id} - {project.bus_stop?.street_name}
          </p>
        </div>
      </div>

      <Tabs defaultValue="survey" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="survey">Survey Data</TabsTrigger>
          <TabsTrigger value="compliance">Compliance Check</TabsTrigger>
          <TabsTrigger value="evaluation">Evaluation</TabsTrigger>
        </TabsList>

        {/* Survey Data Tab */}
        <TabsContent value="survey" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Site Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{surveyData.pavement_width_total}m</div>
                  <div className="text-sm text-muted-foreground">Total Width</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{surveyData.carriageway_width}m</div>
                  <div className="text-sm text-muted-foreground">Road Width</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">{surveyData.trees_within_5m}</div>
                  <div className="text-sm text-muted-foreground">Trees within 5m</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {surveyData.sightline_30m_clear && surveyData.sightline_50m_clear && surveyData.sightline_100m_clear ? '✓' : '✗'}
                  </div>
                  <div className="text-sm text-muted-foreground">Visibility</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Site Measurements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ruler className="h-5 w-5 text-blue-600" />
                Site Measurements
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="font-medium">Pavement Dimensions</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Total Width:</span>
                      <span className="font-medium">{surveyData.pavement_width_total}m</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Effective Width:</span>
                      <span className="font-medium">{surveyData.pavement_width_effective}m</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Minimum Width:</span>
                      <span className="font-medium">{surveyData.pavement_width_minimum}m</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium">Clearances</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Nearest Boundary:</span>
                      <span className="font-medium">{surveyData.distance_to_nearest_boundary}m</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Nearest Tree:</span>
                      <span className="font-medium">{surveyData.distance_to_nearest_tree}m</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Electrical Supply:</span>
                      <span className="font-medium">{surveyData.distance_to_electrical_supply}m</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Trees */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TreeDeciduous className="h-5 w-5 text-green-600" />
                Tree Assessment (BS 5837:2012)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-lg font-bold">{surveyData.trees_within_5m}</div>
                  <div className="text-sm text-muted-foreground">Trees within 5m</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold">
                    {surveyData.trees_rpa_conflict ? (
                      <XCircle className="h-6 w-6 text-red-500 mx-auto" />
                    ) : (
                      <CheckCircle2 className="h-6 w-6 text-green-500 mx-auto" />
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">RPA Conflict</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compliance Check Tab */}
        <TabsContent value="compliance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>PA Malta Planning Compliance</CardTitle>
              <CardDescription>Requirements for DNO submissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Overall Compliance Score</span>
                  <Badge variant={paScore >= 80 ? "default" : "outline"}>
                    {paScore.toFixed(0)}%
                  </Badge>
                </div>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.pavement_width_total >= 2.5 ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Minimum pavement width (2.5m)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.kerb_height >= 100 && surveyData.kerb_height <= 200 ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Kerb height within acceptable range</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.distance_to_nearest_boundary >= 1.0 ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Minimum boundary clearance (1.0m)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.dropped_kerb_present ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Dropped kerb present</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${!surveyData.trees_rpa_conflict ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">No tree RPA conflicts</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Transport Malta Compliance</CardTitle>
              <CardDescription>Road and traffic requirements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Compliance Score</span>
                  <Badge variant={transportScore >= 80 ? "default" : "outline"}>
                    {transportScore.toFixed(0)}%
                  </Badge>
                </div>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.carriageway_width >= 6.0 ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Carriageway width ≥ 6.0m</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.surface_condition !== 'poor' && surveyData.surface_condition !== 'damaged' ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Surface condition acceptable</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.longitudinal_fall_percentage <= 8.0 ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Longitudinal gradient ≤ 8%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Outdoor Media Suitability</CardTitle>
              <CardDescription>Advertising panel requirements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Suitability Score</span>
                  <Badge variant={mediaScore >= 70 ? "default" : "outline"}>
                    {mediaScore.toFixed(0)}%
                  </Badge>
                </div>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.sightline_30m_clear ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">30m sightline clear</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.sightline_50m_clear ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">50m sightline clear</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${!surveyData.in_uca && !surveyData.in_aca && !surveyData.near_scheduled_property ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">No heritage restrictions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={`h-4 w-4 ${surveyData.pavement_width_effective >= 3.0 ? 'text-green-500' : 'text-red-500'}`} />
                    <span className="text-sm">Effective width ≥ 3.0m</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Evaluation Tab */}
        <TabsContent value="evaluation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Site Evaluation Decision</CardTitle>
              <CardDescription>Provide your assessment of site suitability</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label>Overall Suitability Assessment</Label>
                <RadioGroup value={overallSuitability} onValueChange={(value) => setOverallSuitability(value as any)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="suitable" id="suitable" />
                    <Label htmlFor="suitable" className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      Suitable
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="suitable_with_conditions" id="suitable_with_conditions" />
                    <Label htmlFor="suitable_with_conditions" className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                      Suitable with Conditions
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="not_suitable" id="not_suitable" />
                    <Label htmlFor="not_suitable" className="flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-500" />
                      Not Suitable
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {overallSuitability === 'suitable_with_conditions' && (
                <div className="space-y-4">
                  <Label>Conditions (select all that apply)</Label>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="tree-pruning"
                        checked={conditions.includes('tree-pruning')}
                        onCheckedChange={(checked) => handleConditionToggle('tree-pruning', checked as boolean)}
                      />
                      <Label htmlFor="tree-pruning">Tree pruning required</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="utility-relocation"
                        checked={conditions.includes('utility-relocation')}
                        onCheckedChange={(checked) => handleConditionToggle('utility-relocation', checked as boolean)}
                      />
                      <Label htmlFor="utility-relocation">Utility relocation required</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="surface-repair"
                        checked={conditions.includes('surface-repair')}
                        onCheckedChange={(checked) => handleConditionToggle('surface-repair', checked as boolean)}
                      />
                      <Label htmlFor="surface-repair">Surface repair required</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="visibility-improvements"
                        checked={conditions.includes('visibility-improvements')}
                        onCheckedChange={(checked) => handleConditionToggle('visibility-improvements', checked as boolean)}
                      />
                      <Label htmlFor="visibility-improvements">Visibility improvements required</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="heritage-consultation"
                        checked={conditions.includes('heritage-consultation')}
                        onCheckedChange={(checked) => handleConditionToggle('heritage-consultation', checked as boolean)}
                      />
                      <Label htmlFor="heritage-consultation">Heritage consultation required</Label>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="comments">Evaluation Comments</Label>
                <Textarea
                  id="comments"
                  placeholder="Provide detailed comments about your evaluation decision..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSave} disabled={saveEvaluation.isPending}>
                  {saveEvaluation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Evaluation
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
