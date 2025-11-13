// =====================================================
// ENHANCED TRAFFIC ANALYSIS CARD
// =====================================================
// Displays traffic estimates with breakdown, trends, and validation
// =====================================================

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, AlertTriangle, CheckCircle, Info, RefreshCw, Car, Users, Bus } from 'lucide-react';
import { useTrafficEstimation, useTrafficValidation, useTrafficEstimatesHistory, useSaveTrafficEstimate } from '@/hooks/useTrafficEstimation';
import { useState } from 'react';
import { toast } from 'sonner';

interface EnhancedTrafficAnalysisCardProps {
  busStopId: string;
  locality?: string;
  poiCount?: number;
}

export function EnhancedTrafficAnalysisCard({ 
  busStopId, 
  locality = 'default',
  poiCount = 0 
}: EnhancedTrafficAnalysisCardProps) {
  const [isEstimating, setIsEstimating] = useState(false);
  
  // Fetch traffic estimation
  const { data: estimate, isLoading: isLoadingEstimate, refetch: refetchEstimate } = useTrafficEstimation(
    isEstimating ? { busStopId } : undefined
  );
  
  // Fetch validation results
  const { data: validation } = useTrafficValidation(
    busStopId,
    estimate ? {
      vehicular_traffic: estimate.vehicular_traffic,
      pedestrian_footfall: estimate.pedestrian_footfall,
      daily_passengers: estimate.daily_passengers
    } : undefined,
    locality,
    poiCount
  );
  
  // Fetch historical data
  const { data: history } = useTrafficEstimatesHistory(busStopId, 30);
  
  // Save mutation
  const saveEstimate = useSaveTrafficEstimate();
  
  const handleEstimateTraffic = async () => {
    setIsEstimating(true);
    try {
      const result = await refetchEstimate();
      if (result.data) {
        toast.success('Traffic estimated successfully');
      }
    } catch (error) {
      toast.error('Failed to estimate traffic');
      console.error(error);
    } finally {
      setIsEstimating(false);
    }
  };
  
  const handleSaveEstimate = async () => {
    if (!estimate) return;
    
    try {
      await saveEstimate.mutateAsync({ busStopId, estimate });
      toast.success('Estimate saved successfully');
    } catch (error) {
      toast.error('Failed to save estimate');
      console.error(error);
    }
  };
  
  if (isLoadingEstimate && isEstimating) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 animate-spin" />
            Estimating Traffic...
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Analyzing road characteristics, tourism data, POI impact, and locality factors...
          </p>
        </CardContent>
      </Card>
    );
  }
  
  if (!estimate && !isEstimating) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Traffic Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm font-medium text-blue-900 mb-2">
              📊 Automated Traffic Estimation Available
            </p>
            <p className="text-sm text-blue-700 mb-3">
              Generate traffic estimates using our unified 4-tier model combining:
            </p>
            <ul className="text-xs text-blue-600 space-y-1 mb-3 ml-4">
              <li>• Speed-based capacity (Highway Capacity Manual)</li>
              <li>• Tourism seasonality (Malta NSO data)</li>
              <li>• POI impact analysis (nearby businesses)</li>
              <li>• Locality factors (Malta-specific)</li>
            </ul>
            <p className="text-xs text-blue-600 mb-3">
              <strong>Note:</strong> For best results, click "Refresh Data" button first to enrich OpenStreetMap data.
            </p>
          </div>
          <Button onClick={handleEstimateTraffic} className="w-full">
            <RefreshCw className="h-4 w-4 mr-2" />
            Estimate Traffic
          </Button>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Traffic Analysis
          </CardTitle>
          <div className="flex items-center gap-2">
            <ConfidenceBadge confidence={estimate.confidence} />
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleEstimateTraffic}
              disabled={isEstimating}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isEstimating ? 'animate-spin' : ''}`} />
              Re-estimate
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Current Metrics */}
        <div className="grid grid-cols-3 gap-4">
          <MetricCard
            label="Vehicular Traffic"
            value={estimate.vehicular_traffic}
            unit="vehicles/day"
            icon={<Car className="h-4 w-4" />}
            color="blue"
          />
          <MetricCard
            label="Pedestrian Footfall"
            value={estimate.pedestrian_footfall}
            unit="pedestrians/day"
            icon={<Users className="h-4 w-4" />}
            color="green"
          />
          <MetricCard
            label="Bus Passengers"
            value={estimate.daily_passengers}
            unit="passengers/day"
            icon={<Bus className="h-4 w-4" />}
            color="purple"
          />
        </div>
        
        {/* Estimation Method Badge */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline" className="text-xs">
            {estimate.estimation_method}
          </Badge>
          <span>•</span>
          <span>Sources: {estimate.data_sources.join(', ')}</span>
        </div>
        
        {/* Estimation Breakdown */}
        <div>
          <h3 className="text-sm font-semibold mb-3">Estimation Breakdown</h3>
          <EstimationBreakdownChart breakdown={estimate.breakdown} />
        </div>
        
        {/* Historical Trend */}
        {history && history.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-3">30-Day Trend</h3>
            <HistoricalTrendChart data={history} />
          </div>
        )}
        
        {/* Validation Results */}
        {validation && (
          <ValidationResults validation={validation} />
        )}
        
        {/* Save Button */}
        <Button 
          onClick={handleSaveEstimate} 
          disabled={saveEstimate.isPending}
          className="w-full"
        >
          {saveEstimate.isPending ? 'Saving...' : 'Save Estimate to Database'}
        </Button>
      </CardContent>
    </Card>
  );
}

function MetricCard({ 
  label, 
  value, 
  unit, 
  icon, 
  color 
}: { 
  label: string; 
  value: number; 
  unit: string; 
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'purple';
}) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    purple: 'bg-purple-50 border-purple-200 text-purple-700'
  };
  
  return (
    <div className={`p-4 rounded-lg border ${colorClasses[color]}`}>
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <p className="text-xs font-medium">{label}</p>
      </div>
      <p className="text-2xl font-bold">{value.toLocaleString()}</p>
      <p className="text-xs opacity-75 mt-1">{unit}</p>
    </div>
  );
}

function EstimationBreakdownChart({ breakdown }: { breakdown: any }) {
  const data = [
    { name: 'Speed-Based', value: breakdown.tier1_speed, percentage: 50, fill: '#3b82f6' },
    { name: 'Tourism', value: breakdown.tier2_tourism, percentage: 20, fill: '#10b981' },
    { name: 'POI Impact', value: breakdown.tier3_poi, percentage: 20, fill: '#f59e0b' },
    { name: 'Locality', value: breakdown.tier4_locality, percentage: 10, fill: '#8b5cf6' }
  ];
  
  return (
    <div className="space-y-2">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip 
            formatter={(value: number) => value.toLocaleString()}
            labelStyle={{ fontSize: 12 }}
          />
          <Bar dataKey="value" />
        </BarChart>
      </ResponsiveContainer>
      
      <div className="grid grid-cols-4 gap-2 text-xs">
        {data.map((tier) => (
          <div key={tier.name} className="text-center">
            <div className="font-semibold">{tier.percentage}%</div>
            <div className="text-muted-foreground">{tier.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HistoricalTrendChart({ data }: { data: any[] }) {
  const chartData = data.map(d => ({
    date: new Date(d.estimate_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    vehicles: d.vehicular_traffic,
    pedestrians: d.pedestrian_footfall
  }));
  
  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip formatter={(value: number) => value.toLocaleString()} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line 
          type="monotone" 
          dataKey="vehicles" 
          stroke="#3b82f6" 
          name="Vehicles"
          strokeWidth={2}
        />
        <Line 
          type="monotone" 
          dataKey="pedestrians" 
          stroke="#10b981" 
          name="Pedestrians"
          strokeWidth={2}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function ValidationResults({ validation }: { validation: any }) {
  const hasIssues = validation.errors.length > 0 || validation.warnings.length > 0;
  
  if (!hasIssues) {
    return (
      <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg border border-green-200">
        <CheckCircle className="h-5 w-5 flex-shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-medium">All validation checks passed</p>
          <p className="text-xs text-green-600/80 mt-0.5">
            Confidence: {Math.round(validation.overallConfidence * 100)}%
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Validation Results</h3>
      
      {validation.errors.map((error: any, i: number) => (
        <div key={i} className="flex items-start gap-2 text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{error.message}</p>
            {error.suggestion && (
              <p className="text-xs text-red-600/80 mt-1">{error.suggestion}</p>
            )}
          </div>
        </div>
      ))}
      
      {validation.warnings.map((warning: any, i: number) => (
        <div key={i} className="flex items-start gap-2 text-yellow-600 bg-yellow-50 p-3 rounded-lg border border-yellow-200">
          <Info className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{warning.message}</p>
            {warning.suggestion && (
              <p className="text-xs text-yellow-600/80 mt-1">{warning.suggestion}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const percentage = Math.round(confidence * 100);
  
  let variant: 'default' | 'secondary' | 'outline' = 'default';
  let colorClass = '';
  
  if (percentage >= 90) {
    colorClass = 'bg-green-100 text-green-700 border-green-300';
  } else if (percentage >= 75) {
    colorClass = 'bg-blue-100 text-blue-700 border-blue-300';
  } else {
    colorClass = 'bg-yellow-100 text-yellow-700 border-yellow-300';
  }
  
  return (
    <Badge variant="outline" className={colorClass}>
      {percentage}% Confidence
    </Badge>
  );
}
