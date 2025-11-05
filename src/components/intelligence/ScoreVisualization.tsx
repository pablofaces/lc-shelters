/**
 * Score Visualization Component
 * 
 * Displays intelligence scores with progress bars and colors
 */

import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { 
  Footprints, 
  ShoppingBag, 
  Palmtree, 
  Bus, 
  Eye 
} from 'lucide-react';

interface ScoreVisualizationProps {
  scores: {
    walkability: number;
    commercial: number;
    tourism: number;
    transit: number;
    visibility: number;
    overall: number;
  };
  showLabels?: boolean;
}

export function ScoreVisualization({ 
  scores, 
  showLabels = true 
}: ScoreVisualizationProps) {
  const scoreItems = [
    {
      key: 'walkability',
      label: 'Walkability',
      value: scores.walkability,
      icon: Footprints,
      color: 'text-green-600'
    },
    {
      key: 'commercial',
      label: 'Commercial',
      value: scores.commercial,
      icon: ShoppingBag,
      color: 'text-blue-600'
    },
    {
      key: 'tourism',
      label: 'Tourism',
      value: scores.tourism,
      icon: Palmtree,
      color: 'text-orange-600'
    },
    {
      key: 'transit',
      label: 'Transit',
      value: scores.transit,
      icon: Bus,
      color: 'text-purple-600'
    },
    {
      key: 'visibility',
      label: 'Visibility',
      value: scores.visibility,
      icon: Eye,
      color: 'text-pink-600'
    }
  ];

  const getScoreColor = (score: number): string => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-blue-500';
    if (score >= 40) return 'bg-yellow-500';
    if (score >= 20) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getScoreLabel = (score: number): string => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Average';
    if (score >= 20) return 'Below Average';
    return 'Poor';
  };

  return (
    <div className="space-y-4">
      {scoreItems.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.key} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Icon className={cn('h-4 w-4', item.color)} />
                {showLabels && (
                  <span className="font-medium">{item.label}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold">{item.value}</span>
                <span className="text-muted-foreground text-xs">
                  {getScoreLabel(item.value)}
                </span>
              </div>
            </div>
            <div className="relative">
              <Progress 
                value={item.value} 
                className="h-2"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
