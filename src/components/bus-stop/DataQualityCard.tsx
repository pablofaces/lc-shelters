/**
 * Data Quality Card
 * Shows all extracted data, reconciliation status, and vision analysis progress
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, AlertTriangle, XCircle, Info, Database, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DataSource {
  name: string;
  status: 'available' | 'missing' | 'partial';
  coverage: number;
  lastUpdated?: string;
}

interface POIData {
  source: 'OSM' | 'Google' | 'Reconciled';
  restaurants: number;
  cafes: number;
  bars: number;
  retail: number;
  hotels: number;
  total: number;
}

interface ReconciliationInfo {
  hasConflict: boolean;
  discrepancy: number; // 0-1
  confidence: 'high' | 'medium' | 'low';
  notes?: string;
}

interface VisionProgress {
  overall: number; // 0-100
  components: {
    osm: number;
    googlePlaces: number;
    locality: number;
    passengers: number;
    coordinates: number;
    pois: number;
    nso: number;
    events: number;
  };
}

interface DataQualityCardProps {
  stopId: string;
  dataSources: DataSource[];
  osmPOIs?: POIData;
  googlePOIs?: POIData;
  reconciledPOIs?: POIData;
  reconciliation?: ReconciliationInfo;
  visionProgress: VisionProgress;
}

export function DataQualityCard({
  stopId,
  dataSources,
  osmPOIs,
  googlePOIs,
  reconciledPOIs,
  reconciliation,
  visionProgress
}: DataQualityCardProps) {
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'available':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'partial':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case 'missing':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Info className="h-4 w-4 text-gray-400" />;
    }
  };
  
  const ConfidenceBadge = ({ confidence }: { confidence: string | number }) => {
    // Convert numeric confidence to string label
    let confidenceLabel: string;
    if (typeof confidence === 'number') {
      if (confidence >= 0.8) confidenceLabel = 'high';
      else if (confidence >= 0.6) confidenceLabel = 'medium';
      else confidenceLabel = 'low';
    } else {
      confidenceLabel = confidence.toLowerCase();
    }
    
    const variants = {
      high: 'bg-green-100 text-green-800 border-green-300',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      low: 'bg-red-100 text-red-800 border-red-300'
    };
    
    return (
      <Badge variant="outline" className={cn('text-xs', variants[confidenceLabel as keyof typeof variants])}>
        {confidenceLabel.toUpperCase()} CONFIDENCE
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Data Quality & Enrichment
          </CardTitle>
          {reconciliation && <ConfidenceBadge confidence={reconciliation.confidence} />}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Vision Analysis Progress */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Vision Analysis Implementation</h3>
            <span className="text-sm font-bold text-primary">{visionProgress.overall}%</span>
          </div>
          <Progress value={visionProgress.overall} className="h-2" />
          
          {/* Component Breakdown - Foundation Layer (Phase 0) */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-gray-700">Foundation Layer (Phase 0)</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">OSM Data:</span>
                <span className="font-medium">{visionProgress.components.osm}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Google Places:</span>
                <span className="font-medium">{visionProgress.components.googlePlaces}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Locality Data:</span>
                <span className="font-medium">{visionProgress.components.locality}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Passenger Data:</span>
                <span className="font-medium">{visionProgress.components.passengers}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Coordinates:</span>
                <span className="font-medium">{visionProgress.components.coordinates}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">POI Data:</span>
                <span className="font-medium">{visionProgress.components.pois}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">NSO Demographics:</span>
                <span className="font-medium">{visionProgress.components.nso}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Events Calendar:</span>
                <span className="font-medium text-gray-400">{visionProgress.components.events}% (Phase 1)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Data Sources Status */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Data Sources</h3>
          <div className="space-y-2">
            {dataSources.map((source) => (
              <div key={source.name} className="flex items-center justify-between py-2 border-b last:border-0">
                <div className="flex items-center gap-2">
                  {getStatusIcon(source.status)}
                  <span className="text-sm font-medium">{source.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{source.coverage}%</span>
                  {source.lastUpdated && (
                    <span className="text-xs text-muted-foreground">
                      {new Date(source.lastUpdated).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* POI Data Comparison */}
        {(osmPOIs || googlePOIs || reconciledPOIs) && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">POI Data (100 meters)</h3>
              {reconciliation?.hasConflict && (
                <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-300">
                  {Math.round(reconciliation.discrepancy * 100)}% Discrepancy
                </Badge>
              )}
            </div>
            
            {/* POI Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-2 font-medium">Category</th>
                    {osmPOIs && <th className="text-center p-2 font-medium">OSM</th>}
                    {googlePOIs && <th className="text-center p-2 font-medium">Google</th>}
                    {reconciledPOIs && (
                      <th className="text-center p-2 font-medium bg-green-50">
                        Primary Source
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {['restaurants', 'cafes', 'bars', 'retail', 'hotels', 'schools', 'offices', 'banks', 'healthcare', 'parking'].map((category) => {
                    const osmVal = osmPOIs?.[category as keyof POIData] || 0;
                    const googleVal = googlePOIs?.[category as keyof POIData] || 0;
                    const reconciledVal = reconciledPOIs?.[category as keyof POIData] || 0;
                    const hasConflict = osmVal !== googleVal && osmVal > 0 && googleVal > 0;
                    
                    return (
                      <tr key={category} className={cn('border-b', hasConflict && 'bg-yellow-50/50')}>
                        <td className="p-2 capitalize">{category}</td>
                        {osmPOIs && (
                          <td className={cn(
                            'text-center p-2',
                            hasConflict && osmVal === reconciledVal && 'font-bold text-green-600'
                          )}>
                            {osmVal}
                          </td>
                        )}
                        {googlePOIs && (
                          <td className={cn(
                            'text-center p-2',
                            hasConflict && googleVal === reconciledVal && 'font-bold text-green-600'
                          )}>
                            {googleVal}
                          </td>
                        )}
                        {reconciledPOIs && (
                          <td className="text-center p-2 font-bold bg-green-50">
                            {reconciledVal}
                            {reconciledVal > 0 && (
                              <span className="ml-1 text-green-600">✓</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  <tr className="font-bold bg-gray-50">
                    <td className="p-2">Total</td>
                    {osmPOIs && <td className="text-center p-2">{osmPOIs.total}</td>}
                    {googlePOIs && <td className="text-center p-2">{googlePOIs.total}</td>}
                    {reconciledPOIs && (
                      <td className="text-center p-2 bg-green-100 font-bold">{reconciledPOIs.total}</td>
                    )}
                  </tr>
                </tbody>
              </table>
            </div>
            
            {/* Reconciliation Notes */}
            {reconciliation?.notes && (
              <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-blue-900">{reconciliation.notes}</p>
              </div>
            )}
          </div>
        )}

        {/* Coordinate Information */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Coordinate Quality
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">Source:</span>
              <span className="ml-2 font-medium">
                {visionProgress.components.coordinates === 100 ? 'Google (GPS)' : 'Database'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Accuracy:</span>
              <span className="ml-2 font-medium">
                {visionProgress.components.coordinates === 100 ? 'High (<5m)' : 'Medium'}
              </span>
            </div>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
