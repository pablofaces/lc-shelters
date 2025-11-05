/**
 * Site Intelligence Card
 * 
 * Displays comprehensive location intelligence for a site:
 * - Overall score and breakdown
 * - Zone classification
 * - Audience profile
 * - Premium tier
 * - CPM recommendation
 * - Targeting tags
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SiteLocationIntelligence } from '@/domain/entities/osm-enrichment';
import { 
  TrendingUp, 
  MapPin, 
  Users, 
  DollarSign, 
  Tag,
  Award,
  Activity
} from 'lucide-react';
import { ScoreVisualization } from './ScoreVisualization';
import { ClassificationBadges } from './ClassificationBadges';
import { CPMRecommendation } from './CPMRecommendation';
import { TargetingTags } from './TargetingTags';

interface SiteIntelligenceCardProps {
  intelligence: SiteLocationIntelligence;
  showDetails?: boolean;
}

export function SiteIntelligenceCard({ 
  intelligence, 
  showDetails = true 
}: SiteIntelligenceCardProps) {
  // Calculate overall score from individual scores
  const overallScore = Math.round(
    (intelligence.walkability_score || 0) * 0.25 +
    (intelligence.commercial_intensity || 0) * 0.25 +
    (intelligence.tourism_score || 0) * 0.15 +
    (intelligence.transit_connectivity || 0) * 0.20 +
    (intelligence.visibility_score || 0) * 0.15
  );

  const scores = {
    walkability: intelligence.walkability_score || 0,
    commercial: intelligence.commercial_intensity || 0,
    tourism: intelligence.tourism_score || 0,
    transit: intelligence.transit_connectivity || 0,
    visibility: intelligence.visibility_score || 0,
    overall: overallScore
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Location Intelligence
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              AI-powered site analysis and scoring
            </p>
          </div>
          
          {/* Overall Score Badge */}
          <div className="text-center">
            <div className="text-3xl font-bold text-primary">
              {overallScore}
            </div>
            <div className="text-xs text-muted-foreground">
              Overall Score
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Score Visualization */}
        <div>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Performance Scores
          </h3>
          <ScoreVisualization scores={scores} />
        </div>

        {showDetails && (
          <>
            {/* Classification */}
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Classification
              </h3>
              <ClassificationBadges
                zoneType={intelligence.zone_type}
                audienceProfile={intelligence.audience_primary}
                premiumTier={intelligence.premium_tier}
              />
            </div>

            {/* CPM Recommendation */}
            {intelligence.suggested_cpm && (
              <div>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  CPM Recommendation
                </h3>
                <CPMRecommendation
                  suggestedCpm={intelligence.suggested_cpm}
                  baseMultiplier={intelligence.base_rate_multiplier}
                  premiumTier={intelligence.premium_tier}
                />
              </div>
            )}

            {/* Targeting Tags */}
            {intelligence.targeting_tags && intelligence.targeting_tags.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Targeting Tags
                </h3>
                <TargetingTags tags={intelligence.targeting_tags} />
              </div>
            )}

            {/* Metadata */}
            <div className="pt-4 border-t text-xs text-muted-foreground space-y-1">
              <div className="flex justify-between">
                <span>Intelligence Version:</span>
                <span className="font-medium">v{intelligence.intelligence_version || 1}</span>
              </div>
              {intelligence.calculated_at && (
                <div className="flex justify-between">
                  <span>Calculated:</span>
                  <span className="font-medium">
                    {new Date(intelligence.calculated_at).toLocaleDateString()}
                  </span>
                </div>
              )}
              {intelligence.expires_at && (
                <div className="flex justify-between">
                  <span>Expires:</span>
                  <span className="font-medium">
                    {new Date(intelligence.expires_at).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
