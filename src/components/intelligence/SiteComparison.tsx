/**
 * Site Comparison Component
 * 
 * Compare intelligence metrics across multiple sites side-by-side
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SiteLocationIntelligence } from '@/domain/entities/osm-enrichment';
import { 
  TrendingUp, 
  MapPin, 
  Users, 
  Award,
  ArrowUp,
  ArrowDown,
  Minus
} from 'lucide-react';

interface SiteComparisonProps {
  sites: SiteLocationIntelligence[];
}

export function SiteComparison({ sites }: SiteComparisonProps) {
  if (sites.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          No sites selected for comparison
        </CardContent>
      </Card>
    );
  }

  const calculateOverallScore = (site: SiteLocationIntelligence): number => {
    return Math.round(
      (site.walkability_score || 0) * 0.25 +
      (site.commercial_intensity || 0) * 0.25 +
      (site.tourism_score || 0) * 0.15 +
      (site.transit_connectivity || 0) * 0.20 +
      (site.visibility_score || 0) * 0.15
    );
  };

  const getComparisonIcon = (value: number, avgValue: number) => {
    if (value > avgValue + 5) return <ArrowUp className="h-4 w-4 text-green-600" />;
    if (value < avgValue - 5) return <ArrowDown className="h-4 w-4 text-red-600" />;
    return <Minus className="h-4 w-4 text-gray-400" />;
  };

  const metrics = [
    { key: 'walkability_score', label: 'Walkability', weight: 0.25 },
    { key: 'commercial_intensity', label: 'Commercial', weight: 0.25 },
    { key: 'tourism_score', label: 'Tourism', weight: 0.15 },
    { key: 'transit_connectivity', label: 'Transit', weight: 0.20 },
    { key: 'visibility_score', label: 'Visibility', weight: 0.15 }
  ];

  // Calculate averages
  const averages = metrics.reduce((acc, metric) => {
    const sum = sites.reduce((s, site) => s + ((site[metric.key as keyof SiteLocationIntelligence] as number) || 0), 0);
    acc[metric.key] = sum / sites.length;
    return acc;
  }, {} as Record<string, number>);

  const avgOverallScore = sites.reduce((sum, site) => sum + calculateOverallScore(site), 0) / sites.length;

  return (
    <div className="space-y-6">
      {/* Overall Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Overall Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sites.map((site) => {
              const score = calculateOverallScore(site);
              const isAboveAvg = score > avgOverallScore;
              
              return (
                <div
                  key={site.id}
                  className={`p-4 rounded-lg border-2 ${
                    isAboveAvg ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-muted-foreground">
                      Site {site.site_id.slice(0, 8)}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-3xl font-bold text-primary">
                        {score}
                      </div>
                      {getComparisonIcon(score, avgOverallScore)}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        Tier {site.premium_tier}
                      </Badge>
                      {site.suggested_cpm && (
                        <span className="text-xs text-muted-foreground">
                          €{site.suggested_cpm.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Detailed Metrics Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {metrics.map((metric) => (
              <div key={metric.key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">{metric.label}</h4>
                  <span className="text-xs text-muted-foreground">
                    Avg: {averages[metric.key].toFixed(0)}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {sites.map((site) => {
                    const value = (site[metric.key as keyof SiteLocationIntelligence] as number) || 0;
                    const avgValue = averages[metric.key];
                    const isAboveAvg = value > avgValue;
                    
                    return (
                      <div
                        key={site.id}
                        className={`p-3 rounded-lg ${
                          isAboveAvg ? 'bg-green-50' : 'bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">
                            {site.site_id.slice(0, 8)}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold">{value}</span>
                            {getComparisonIcon(value, avgValue)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Classification Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Zone Types */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Zone Classification
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sites.map((site) => (
                <div
                  key={site.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                >
                  <span className="text-sm">
                    Site {site.site_id.slice(0, 8)}
                  </span>
                  <Badge variant="outline" className="capitalize">
                    {site.zone_type?.replace('_', ' ') || 'Unknown'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Audience Profiles */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Audience Profiles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sites.map((site) => (
                <div
                  key={site.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                >
                  <span className="text-sm">
                    Site {site.site_id.slice(0, 8)}
                  </span>
                  <Badge variant="outline" className="capitalize">
                    {site.audience_primary?.replace('_', ' ') || 'Unknown'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CPM Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            CPM Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sites.map((site) => {
              const avgCpm = sites.reduce((sum, s) => sum + (s.suggested_cpm || 0), 0) / sites.length;
              const isAboveAvg = (site.suggested_cpm || 0) > avgCpm;
              
              return (
                <div
                  key={site.id}
                  className={`p-4 rounded-lg border ${
                    isAboveAvg ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground">
                      Site {site.site_id.slice(0, 8)}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-2xl font-bold text-primary">
                        €{(site.suggested_cpm || 0).toFixed(2)}
                      </div>
                      {getComparisonIcon(site.suggested_cpm || 0, avgCpm)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {site.base_rate_multiplier?.toFixed(2)}x multiplier
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
