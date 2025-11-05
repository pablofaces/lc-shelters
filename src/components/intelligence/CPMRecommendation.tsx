/**
 * CPM Recommendation Component
 * 
 * Displays CPM pricing recommendation with range and multiplier
 */

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign, TrendingUp, Award } from 'lucide-react';

interface CPMRecommendationProps {
  suggestedCpm?: number | null;
  baseMultiplier?: number | null;
  premiumTier?: number | null;
}

export function CPMRecommendation({
  suggestedCpm,
  baseMultiplier,
  premiumTier
}: CPMRecommendationProps) {
  if (!suggestedCpm) {
    return (
      <div className="text-sm text-muted-foreground">
        CPM recommendation not available
      </div>
    );
  }

  const minCpm = suggestedCpm * 0.7;
  const maxCpm = suggestedCpm * 1.5;

  return (
    <div className="space-y-3">
      {/* Main CPM Display */}
      <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border">
        <div className="space-y-1">
          <div className="text-sm text-muted-foreground">Recommended CPM</div>
          <div className="text-3xl font-bold text-primary flex items-center gap-1">
            <DollarSign className="h-6 w-6" />
            {suggestedCpm.toFixed(2)}
          </div>
        </div>
        
        {premiumTier && (
          <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300">
            <Award className="h-3 w-3 mr-1" />
            Tier {premiumTier}
          </Badge>
        )}
      </div>

      {/* CPM Range */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-muted/50 rounded-lg">
          <div className="text-xs text-muted-foreground mb-1">Min CPM</div>
          <div className="text-lg font-semibold">€{minCpm.toFixed(2)}</div>
        </div>
        <div className="p-3 bg-muted/50 rounded-lg">
          <div className="text-xs text-muted-foreground mb-1">Max CPM</div>
          <div className="text-lg font-semibold">€{maxCpm.toFixed(2)}</div>
        </div>
      </div>

      {/* Multiplier Info */}
      {baseMultiplier && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <TrendingUp className="h-4 w-4" />
          <span>
            Premium multiplier: <span className="font-semibold text-foreground">{baseMultiplier.toFixed(2)}x</span>
          </span>
        </div>
      )}

      {/* Pricing Context */}
      <div className="text-xs text-muted-foreground pt-2 border-t">
        <p>
          Based on Malta market rates (€2-€12 CPM) and location intelligence scoring.
          Adjust pricing based on campaign objectives and advertiser budgets.
        </p>
      </div>
    </div>
  );
}
