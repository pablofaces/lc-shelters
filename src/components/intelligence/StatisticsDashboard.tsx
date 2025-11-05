/**
 * Statistics Dashboard Component
 * 
 * Visual analytics and charts for intelligence data
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, PieChart, TrendingUp, Award } from 'lucide-react';

interface StatisticsDashboardProps {
  statistics: {
    total: number;
    average_score: number;
    tier_distribution: Record<number, number>;
    zone_distribution: Record<string, number>;
    audience_distribution: Record<string, number>;
  };
}

export function StatisticsDashboard({ statistics }: StatisticsDashboardProps) {
  const getTierColor = (tier: number): string => {
    if (tier >= 9) return 'bg-amber-500';
    if (tier >= 7) return 'bg-yellow-500';
    if (tier >= 5) return 'bg-blue-500';
    return 'bg-gray-400';
  };

  const getScoreRating = (score: number): { label: string; color: string } => {
    if (score >= 80) return { label: 'Excellent', color: 'text-green-600' };
    if (score >= 60) return { label: 'Good', color: 'text-blue-600' };
    if (score >= 40) return { label: 'Average', color: 'text-yellow-600' };
    return { label: 'Below Average', color: 'text-orange-600' };
  };

  const rating = getScoreRating(statistics.average_score);

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Total Sites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{statistics.total}</div>
            <p className="text-xs text-muted-foreground mt-1">
              With intelligence data
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Average Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${rating.color}`}>
              {statistics.average_score}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {rating.label} performance
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Award className="h-4 w-4" />
              Premium Sites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">
              {(statistics.tier_distribution[9] || 0) + (statistics.tier_distribution[10] || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Tier 9-10 locations
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tier Distribution Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Premium Tier Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((tier) => {
              const count = statistics.tier_distribution[tier] || 0;
              if (count === 0) return null;
              
              const percentage = (count / statistics.total) * 100;
              
              return (
                <div key={tier} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Tier {tier}</span>
                      {tier >= 9 && (
                        <Badge className="bg-amber-100 text-amber-800">Premium</Badge>
                      )}
                    </div>
                    <span className="text-muted-foreground">
                      {count} ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getTierColor(tier)} transition-all`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Zone & Audience Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Zone Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Zone Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(statistics.zone_distribution)
                .sort(([, a], [, b]) => b - a)
                .map(([zone, count]) => {
                  const percentage = (count / statistics.total) * 100;
                  return (
                    <div key={zone} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize">{zone.replace('_', ' ')}</span>
                        <span className="text-muted-foreground">
                          {count} ({percentage.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>

        {/* Audience Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Audience Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(statistics.audience_distribution)
                .sort(([, a], [, b]) => b - a)
                .map(([audience, count]) => {
                  const percentage = (count / statistics.total) * 100;
                  return (
                    <div key={audience} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize">{audience.replace('_', ' ')}</span>
                        <span className="text-muted-foreground">
                          {count} ({percentage.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Key Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
              <p>
                <span className="font-semibold">{statistics.total}</span> sites have been analyzed
                with an average score of <span className="font-semibold">{statistics.average_score}/100</span>
              </p>
            </div>
            
            {Object.entries(statistics.tier_distribution).length > 0 && (
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500 mt-1.5" />
                <p>
                  <span className="font-semibold">
                    {((statistics.tier_distribution[9] || 0) + (statistics.tier_distribution[10] || 0))}
                  </span> premium locations (Tier 9-10) identified for high-value campaigns
                </p>
              </div>
            )}
            
            {Object.keys(statistics.zone_distribution).length > 0 && (
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5" />
                <p>
                  Most common zone type: <span className="font-semibold capitalize">
                    {Object.entries(statistics.zone_distribution)
                      .sort(([, a], [, b]) => b - a)[0]?.[0]
                      .replace('_', ' ')}
                  </span>
                </p>
              </div>
            )}
            
            {Object.keys(statistics.audience_distribution).length > 0 && (
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5" />
                <p>
                  Primary audience: <span className="font-semibold capitalize">
                    {Object.entries(statistics.audience_distribution)
                      .sort(([, a], [, b]) => b - a)[0]?.[0]
                      .replace('_', ' ')}
                  </span>
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
