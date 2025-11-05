/**
 * Classification Badges Component
 * 
 * Displays zone type, audience profile, and premium tier badges
 */

import { Badge } from '@/components/ui/badge';
import { Award, MapPin, Users } from 'lucide-react';

interface ClassificationBadgesProps {
  zoneType?: string | null;
  audienceProfile?: string | null;
  premiumTier?: number | null;
}

export function ClassificationBadges({
  zoneType,
  audienceProfile,
  premiumTier
}: ClassificationBadgesProps) {
  const getZoneColor = (zone?: string | null): string => {
    switch (zone) {
      case 'urban_core':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'commercial_district':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'tourist_zone':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'residential_area':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'transit_hub':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'suburban':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'coastal':
        return 'bg-cyan-100 text-cyan-800 border-cyan-300';
      case 'mixed_use':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getAudienceColor = (audience?: string | null): string => {
    switch (audience) {
      case 'commuters':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'tourists':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'residents':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'shoppers':
        return 'bg-pink-100 text-pink-800 border-pink-300';
      case 'business_professionals':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'students':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'mixed':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTierColor = (tier?: number | null): string => {
    if (!tier) return 'bg-gray-100 text-gray-800 border-gray-300';
    if (tier >= 9) return 'bg-amber-100 text-amber-800 border-amber-300';
    if (tier >= 7) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (tier >= 5) return 'bg-blue-100 text-blue-800 border-blue-300';
    return 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const formatLabel = (text?: string | null): string => {
    if (!text) return 'Unknown';
    return text
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <div className="flex flex-wrap gap-2">
      {/* Zone Type */}
      <Badge 
        variant="outline" 
        className={getZoneColor(zoneType)}
      >
        <MapPin className="h-3 w-3 mr-1" />
        {formatLabel(zoneType)}
      </Badge>

      {/* Audience Profile */}
      {audienceProfile && (
        <Badge 
          variant="outline" 
          className={getAudienceColor(audienceProfile)}
        >
          <Users className="h-3 w-3 mr-1" />
          {formatLabel(audienceProfile)}
        </Badge>
      )}

      {/* Premium Tier */}
      {premiumTier && (
        <Badge 
          variant="outline" 
          className={getTierColor(premiumTier)}
        >
          <Award className="h-3 w-3 mr-1" />
          Tier {premiumTier}
        </Badge>
      )}
    </div>
  );
}
