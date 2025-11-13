/**
 * Bus Stop Card Component with Impressions
 */

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Image as ImageIcon, Car } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImpressionBadge, ImpressionBadgeSkeleton } from "./ImpressionBadge";
import { useImpressions } from "@/hooks/useImpressions";
import { usePrimaryPhoto } from "@/hooks/useBusStopPhotos";
import { InfrastructureIcons } from "@/components/bus-stop/InfrastructureBadges";

interface BusStopCardProps {
  busStop: {
    id: string;
    tm_ref: string;
    tm_number?: string;
    street_name: string;
    locality: string;
    lat?: number;
    lng?: number;
    google_photo_url?: string;
    project?: any;
    bench_count?: number;
    lighting_count?: number;
    wheelchair_accessible?: string | null;
    parking_available?: boolean;
    // Traffic data (NEW)
    daily_traffic?: number;
    peak_hour_traffic?: number;
    average_speed_kmh?: number;
    congestion_percent?: number;
    traffic_confidence?: string;
  };
  onClick: () => void;
  getStageColor: (stage: string | null) => string;
  getStageLabel: (stage: string | null) => string;
}

export function BusStopCard({ 
  busStop, 
  onClick, 
  getStageColor, 
  getStageLabel 
}: BusStopCardProps) {
  const project = Array.isArray(busStop.project) ? busStop.project[0] : busStop.project;
  const hasProject = !!project;
  const stage = project?.status || null;
  
  // Fetch impressions for this stop
  const { data: impressions, isLoading: impressionsLoading, error: impressionsError } = useImpressions(busStop.id);
  
  // Fetch primary photo from photos table
  const { data: primaryPhoto } = usePrimaryPhoto(busStop.id);
  
  // Debug logging
  React.useEffect(() => {
    if (impressionsError) {
      console.error('[BusStopCard] Error loading impressions:', impressionsError);
    }
    if (impressions) {
      console.log('[BusStopCard] Loaded impressions for', busStop.street_name, ':', impressions.total);
    }
  }, [impressions, impressionsError, busStop.street_name]);

  return (
    <Card 
      className="overflow-hidden transition-all group cursor-pointer hover:shadow-lg hover:border-primary"
      onClick={onClick}
    >
      {/* Image/Placeholder */}
      <div className="relative h-32 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden">
        {primaryPhoto ? (
          <img 
            src={primaryPhoto.storage_path} 
            alt={`${busStop.street_name} Bus Stop`}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              // Fallback to icon on error
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <ImageIcon className="h-10 w-10 text-gray-400" />
        )}
        
        {/* Stage Badge */}
        {hasProject && (
          <div className="absolute top-3 right-3">
            <Badge className={cn("text-xs font-medium shadow-md", getStageColor(stage))}>
              {getStageLabel(stage)}
            </Badge>
          </div>
        )}
        
        {/* No Project Badge */}
        {!hasProject && (
          <div className="absolute top-3 right-3">
            <Badge className={cn("text-xs font-medium shadow-md", getStageColor(null))}>
              Available
            </Badge>
          </div>
        )}
      </div>

      {/* Card Content */}
      <CardContent className="p-3">
        {/* References */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3 w-3 text-primary" />
            <span className="text-xs font-mono font-semibold text-primary">
              TMN {busStop.tm_number || busStop.tm_ref}
            </span>
          </div>
          {busStop.tm_ref && (
            <span className="text-xs font-mono font-medium text-gray-600">
              {busStop.tm_ref}
            </span>
          )}
        </div>

        {/* Street Name */}
        <h3 className="text-sm font-semibold text-gray-900 mb-1 line-clamp-2 group-hover:text-primary transition-colors">
          {busStop.street_name}
        </h3>

        {/* Locality */}
        <p className="text-xs text-muted-foreground mb-2">
          {busStop.locality}
        </p>

        {/* Impressions */}
        {impressionsLoading ? (
          <ImpressionBadgeSkeleton variant="compact" />
        ) : impressions ? (
          <ImpressionBadge impressions={impressions} variant="compact" />
        ) : null}

        {/* Traffic Data (NEW) */}
        {busStop.daily_traffic && (
          <Badge 
            variant="outline" 
            className="mt-2 bg-orange-50 text-orange-700 border-orange-200"
          >
            <Car className="h-3 w-3 mr-1" />
            {busStop.daily_traffic.toLocaleString()} vehicles/day
          </Badge>
        )}

        {/* Infrastructure Icons */}
        <InfrastructureIcons
          benchCount={busStop.bench_count}
          lightingCount={busStop.lighting_count}
          wheelchairAccessible={busStop.wheelchair_accessible}
          parkingAvailable={busStop.parking_available}
          className="mt-2"
        />
      </CardContent>
    </Card>
  );
}
