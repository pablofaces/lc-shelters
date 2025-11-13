/**
 * Impression Badge Component
 * Displays impression count with confidence indicator
 */

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Eye, TrendingUp, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CompleteImpressionBreakdown } from "@/calculations/stop-impressions-complete";

interface ImpressionBadgeProps {
  impressions: CompleteImpressionBreakdown;
  variant?: 'default' | 'compact';
  className?: string;
}

export function ImpressionBadge({ 
  impressions, 
  variant = 'default',
  className 
}: ImpressionBadgeProps) {
  const quality = 
    impressions.confidence_score >= 0.9 ? 'excellent' :
    impressions.confidence_score >= 0.7 ? 'good' :
    impressions.confidence_score >= 0.5 ? 'fair' : 'poor';
  
  const qualityColors = {
    excellent: 'bg-green-100 text-green-800 border-green-200',
    good: 'bg-blue-100 text-blue-800 border-blue-200',
    fair: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    poor: 'bg-gray-100 text-gray-800 border-gray-200'
  };
  
  if (variant === 'compact') {
    return (
      <div className={cn("flex items-center gap-1.5", className)}>
        <Badge 
          variant="outline" 
          className={cn(qualityColors[quality])}
        >
          <Eye className="h-3 w-3 mr-1" />
          {impressions.total.toLocaleString()}/day
        </Badge>
        <span className="text-[10px] text-muted-foreground">
          🚗 {impressions.vehicular_pct.toFixed(0)}% • 🚶 {impressions.pedestrian_pct.toFixed(0)}%
        </span>
      </div>
    );
  }
  
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center gap-2">
        <Badge 
          variant="outline" 
          className={cn(qualityColors[quality], "font-semibold")}
        >
          <Eye className="h-3 w-3 mr-1" />
          {impressions.total.toLocaleString()} impressions/day
        </Badge>
      </div>
      
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <TrendingUp className="h-3 w-3" />
        <span>
          {impressions.vehicular_pct.toFixed(0)}% vehicular, 
          {' '}{impressions.pedestrian_pct.toFixed(0)}% pedestrian
        </span>
      </div>
      
      <div className="flex items-center gap-1 text-xs">
        <AlertCircle className="h-3 w-3" />
        <span className={cn(
          quality === 'excellent' && 'text-green-600',
          quality === 'good' && 'text-blue-600',
          quality === 'fair' && 'text-yellow-600',
          quality === 'poor' && 'text-gray-600'
        )}>
          {(impressions.confidence_score * 100).toFixed(0)}% confidence
        </span>
        <span className="text-muted-foreground">
          ({impressions.data_sources_used.length} sources)
        </span>
      </div>
    </div>
  );
}

/**
 * Loading state for impression badge
 */
export function ImpressionBadgeSkeleton({ variant = 'default' }: { variant?: 'default' | 'compact' }) {
  if (variant === 'compact') {
    return (
      <Badge variant="outline" className="bg-gray-100 animate-pulse">
        <Eye className="h-3 w-3 mr-1" />
        Loading...
      </Badge>
    );
  }
  
  return (
    <div className="space-y-1">
      <div className="h-6 w-40 bg-gray-200 rounded animate-pulse" />
      <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
      <div className="h-4 w-36 bg-gray-200 rounded animate-pulse" />
    </div>
  );
}
