/**
 * Confidence Badge Component
 * 
 * Displays confidence score with color-coded badge and tooltip
 * showing detailed breakdown of confidence factors.
 */

import { Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ConfidenceBadgeProps {
  score: number; // 0-100
  level?: 'high' | 'medium' | 'low';
  showDetails?: boolean;
  details?: {
    dataCompleteness?: number;
    dataFreshness?: number;
    dataQuality?: number;
    description?: string;
  };
  className?: string;
}

export function ConfidenceBadge({
  score,
  level,
  showDetails = true,
  details,
  className
}: ConfidenceBadgeProps) {
  // Determine level from score if not provided
  const confidenceLevel = level || getConfidenceLevel(score);
  
  // Get badge styling
  const badgeConfig = getBadgeConfig(confidenceLevel);
  
  // Format score
  const formattedScore = Math.round(score);
  
  if (!showDetails) {
    // Simple badge without tooltip
    return (
      <Badge
        variant="outline"
        className={cn(badgeConfig.className, className)}
      >
        <span className={badgeConfig.iconClassName}>{badgeConfig.icon}</span>
        <span className="ml-1">{formattedScore}%</span>
      </Badge>
    );
  }
  
  // Badge with detailed tooltip
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            className={cn(
              badgeConfig.className,
              'cursor-help transition-all hover:scale-105',
              className
            )}
          >
            <span className={badgeConfig.iconClassName}>{badgeConfig.icon}</span>
            <span className="ml-1">{formattedScore}%</span>
            <Info className="ml-1 h-3 w-3 opacity-70" />
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs p-4" side="bottom">
          <div className="space-y-3">
            {/* Header */}
            <div>
              <div className="font-semibold text-sm mb-1">
                Confidence Score: {formattedScore}%
              </div>
              <div className="text-xs text-muted-foreground">
                {badgeConfig.label} - {badgeConfig.description}
              </div>
            </div>
            
            {/* Factor Breakdown */}
            {details && (
              <div className="space-y-2 border-t pt-2">
                <div className="text-xs font-medium">Score Breakdown:</div>
                
                {details.dataCompleteness !== undefined && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Data Completeness:</span>
                    <span className="font-medium">
                      {Math.round(details.dataCompleteness * 100)}%
                    </span>
                  </div>
                )}
                
                {details.dataFreshness !== undefined && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Data Freshness:</span>
                    <span className="font-medium">
                      {Math.round(details.dataFreshness * 100)}%
                    </span>
                  </div>
                )}
                
                {details.dataQuality !== undefined && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Data Quality:</span>
                    <span className="font-medium">
                      {Math.round(details.dataQuality * 100)}%
                    </span>
                  </div>
                )}
              </div>
            )}
            
            {/* Custom Description */}
            {details?.description && (
              <div className="text-xs text-muted-foreground border-t pt-2">
                {details.description}
              </div>
            )}
            
            {/* Recommendation */}
            <div className="text-xs border-t pt-2">
              <span className="font-medium">Recommendation: </span>
              <span className="text-muted-foreground">
                {badgeConfig.recommendation}
              </span>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * Compact version for tables/lists
 */
export function ConfidenceBadgeCompact({
  score,
  level,
  className
}: Pick<ConfidenceBadgeProps, 'score' | 'level' | 'className'>) {
  const confidenceLevel = level || getConfidenceLevel(score);
  const badgeConfig = getBadgeConfig(confidenceLevel);
  
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
        badgeConfig.compactClassName,
        className
      )}
      title={`Confidence: ${Math.round(score)}% (${badgeConfig.label})`}
    >
      <span className="text-xs">{badgeConfig.icon}</span>
      <span>{Math.round(score)}%</span>
    </div>
  );
}

/**
 * Icon-only version for minimal space
 */
export function ConfidenceIcon({
  score,
  level,
  className
}: Pick<ConfidenceBadgeProps, 'score' | 'level' | 'className'>) {
  const confidenceLevel = level || getConfidenceLevel(score);
  const badgeConfig = getBadgeConfig(confidenceLevel);
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              'inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold cursor-help',
              badgeConfig.iconOnlyClassName,
              className
            )}
          >
            {badgeConfig.icon}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-xs">
            <div className="font-medium">Confidence: {Math.round(score)}%</div>
            <div className="text-muted-foreground">{badgeConfig.label}</div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getConfidenceLevel(score: number): 'high' | 'medium' | 'low' {
  if (score >= 75) return 'high';
  if (score >= 50) return 'medium';
  return 'low';
}

interface BadgeConfig {
  icon: string;
  label: string;
  description: string;
  recommendation: string;
  className: string;
  iconClassName: string;
  compactClassName: string;
  iconOnlyClassName: string;
}

function getBadgeConfig(level: 'high' | 'medium' | 'low'): BadgeConfig {
  switch (level) {
    case 'high':
      return {
        icon: '✓',
        label: 'High Confidence',
        description: 'This metric is highly reliable and can be used with confidence.',
        recommendation: 'Safe to use for decision-making.',
        className: 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100',
        iconClassName: 'text-green-600 font-bold',
        compactClassName: 'bg-green-100 text-green-800',
        iconOnlyClassName: 'bg-green-100 text-green-700'
      };
    
    case 'medium':
      return {
        icon: '⚠',
        label: 'Medium Confidence',
        description: 'This metric is reasonably reliable but may benefit from additional data sources.',
        recommendation: 'Use with awareness of data limitations.',
        className: 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100',
        iconClassName: 'text-yellow-600 font-bold',
        compactClassName: 'bg-yellow-100 text-yellow-800',
        iconOnlyClassName: 'bg-yellow-100 text-yellow-700'
      };
    
    case 'low':
      return {
        icon: '!',
        label: 'Low Confidence',
        description: 'This metric has limited reliability. Consider enriching data or use with caution.',
        recommendation: 'Enrich data before making decisions.',
        className: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100',
        iconClassName: 'text-red-600 font-bold',
        compactClassName: 'bg-red-100 text-red-800',
        iconOnlyClassName: 'bg-red-100 text-red-700'
      };
  }
}
