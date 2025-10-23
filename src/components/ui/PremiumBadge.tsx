import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Crown, Zap } from 'lucide-react';

interface PremiumBadgeProps {
  type?: 'PRO' | 'ENTERPRISE' | 'PREMIUM';
  size?: 'sm' | 'md';
  className?: string;
}

export const PremiumBadge: React.FC<PremiumBadgeProps> = ({ 
  type = 'PRO', 
  size = 'sm',
  className 
}) => {
  const badgeConfig = {
    PRO: {
      label: 'PRO',
      icon: Crown,
      className: 'bg-gradient-to-r from-amber-400 to-orange-500 text-white'
    },
    ENTERPRISE: {
      label: 'ENT',
      icon: Zap,
      className: 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white'
    },
    PREMIUM: {
      label: 'PREMIUM',
      icon: Crown,
      className: 'bg-gradient-to-r from-rose-400 to-pink-500 text-white'
    }
  };

  const config = badgeConfig[type];
  const IconComponent = config.icon;
  
  return (
    <Badge 
      className={`${config.className} ${size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-sm px-2 py-1'} ${className}`}
      variant="secondary"
    >
      <IconComponent className={`${size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} mr-1`} />
      {config.label}
    </Badge>
  );
};

export default PremiumBadge;