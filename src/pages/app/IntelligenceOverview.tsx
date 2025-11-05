/**
 * Intelligence Overview Page
 * 
 * Main admin dashboard for location intelligence:
 * - Statistics summary
 * - Top performing sites
 * - Tier distribution
 * - Zone distribution
 * - Batch processing controls
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  TrendingUp, 
  MapPin, 
  Award,
  RefreshCw,
  Download,
  BarChart3,
  Users
} from 'lucide-react';
import { intelligenceService } from '@/services/LocationIntelligenceService';
import { SiteLocationIntelligence } from '@/domain/entities/osm-enrichment';

interface Statistics {
  total: number;
  average_score: number;
  tier_distribution: Record<number, number>;
  zone_distribution: Record<string, number>;
  audience_distribution: Record<string, number>;
}

export default function IntelligenceOverview() {
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [topSites, setTopSites] = useState<SiteLocationIntelligence[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [stats, sites] = await Promise.all([
        intelligenceService.getStatistics(),
        intelligenceService.getTopSites(10)
      ]);
      setStatistics(stats);
      setTopSites(sites);
    } catch (error) {
      console.error('Failed to load intelligence data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProcessAll = async () => {
    setProcessing(true);
    try {
      await intelligenceService.processAllSites();
      await loadData();
    } catch (error) {
      console.error('Failed to process sites:', error);
    } finally {
      setProcessing(false);
    }
  };

  const handleRefreshStale = async () => {
    setProcessing(true);
    try {
      await intelligenceService.refreshStaleIntelligence();
      await loadData();
    } catch (error) {
      console.error('Failed to refresh intelligence:', error);
    } finally {
      setProcessing(false);
    }
  };

  const calculateOverallScore = (site: SiteLocationIntelligence): number => {
    return Math.round(
      (site.walkability_score || 0) * 0.25 +
      (site.commercial_intensity || 0) * 0.25 +
      (site.tourism_score || 0) * 0.15 +
      (site.transit_connectivity || 0) * 0.20 +
      (site.visibility_score || 0) * 0.15
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Activity className="h-8 w-8 text-primary" />
            Location Intelligence
          </h1>
          <p className="text-muted-foreground mt-1">
            AI-powered site analysis and performance metrics
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleRefreshStale}
            disabled={processing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${processing ? 'animate-spin' : ''}`} />
            Refresh Stale
          </Button>
          <Button
            onClick={handleProcessAll}
            disabled={processing}
          >
            <TrendingUp className="h-4 w-4 mr-2" />
            Process All Sites
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Sites */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Sites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{statistics?.total || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              With intelligence data
            </p>
          </CardContent>
        </Card>

        {/* Average Score */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Average Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">
              {statistics?.average_score || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Out of 100
            </p>
          </CardContent>
        </Card>

        {/* Top Tier Sites */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Premium Sites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">
              {(statistics?.tier_distribution[9] || 0) + (statistics?.tier_distribution[10] || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Tier 9-10 locations
            </p>
          </CardContent>
        </Card>

        {/* Commercial Districts */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Commercial
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {statistics?.zone_distribution['commercial_district'] || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Commercial districts
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Sites */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Top Performing Sites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topSites.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No intelligence data available. Process sites to see results.
                </p>
              ) : (
                topSites.map((site, index) => {
                  const score = calculateOverallScore(site);
                  return (
                    <div
                      key={site.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-medium">Site {site.site_id.slice(0, 8)}</div>
                          <div className="text-xs text-muted-foreground">
                            {site.zone_type?.replace('_', ' ')}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300">
                          Tier {site.premium_tier}
                        </Badge>
                        <div className="text-2xl font-bold text-primary">
                          {score}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tier Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Premium Tier Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((tier) => {
                const count = statistics?.tier_distribution[tier] || 0;
                const total = statistics?.total || 1;
                const percentage = (count / total) * 100;
                
                if (count === 0) return null;
                
                return (
                  <div key={tier} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Tier {tier}</span>
                      <span className="text-muted-foreground">
                        {count} site{count !== 1 ? 's' : ''} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          tier >= 9 ? 'bg-amber-500' :
                          tier >= 7 ? 'bg-yellow-500' :
                          tier >= 5 ? 'bg-blue-500' :
                          'bg-gray-400'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Zone Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Zone Classification
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(statistics?.zone_distribution || {}).map(([zone, count]) => (
                <div
                  key={zone}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <span className="text-sm capitalize">
                    {zone.replace('_', ' ')}
                  </span>
                  <Badge variant="outline">
                    {count}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Audience Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Audience Profiles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(statistics?.audience_distribution || {}).map(([audience, count]) => (
                <div
                  key={audience}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <span className="text-sm capitalize">
                    {audience.replace('_', ' ')}
                  </span>
                  <Badge variant="outline">
                    {count}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => window.location.href = '/app/intelligence-demo'}>
              <Activity className="h-4 w-4 mr-2" />
              View Demo
            </Button>
            <Button variant="outline" disabled>
              <Download className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button variant="outline" disabled>
              <BarChart3 className="h-4 w-4 mr-2" />
              View Analytics
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
