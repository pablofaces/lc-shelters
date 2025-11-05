/**
 * Targeting Tags Component
 * 
 * Displays programmatic advertising targeting tags
 */

import { Badge } from '@/components/ui/badge';
import { Tag, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface TargetingTagsProps {
  tags: string[];
  maxVisible?: number;
  allowCopy?: boolean;
}

export function TargetingTags({ 
  tags, 
  maxVisible = 12,
  allowCopy = true 
}: TargetingTagsProps) {
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState(false);

  const visibleTags = showAll ? tags : tags.slice(0, maxVisible);
  const hasMore = tags.length > maxVisible;

  const handleCopyTags = async () => {
    const tagString = tags.join(', ');
    await navigator.clipboard.writeText(tagString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getTagColor = (tag: string): string => {
    if (tag.startsWith('zone:')) return 'bg-purple-100 text-purple-800 border-purple-300';
    if (tag.startsWith('audience:')) return 'bg-blue-100 text-blue-800 border-blue-300';
    if (tag.startsWith('high-')) return 'bg-green-100 text-green-800 border-green-300';
    if (tag.startsWith('locality:')) return 'bg-orange-100 text-orange-800 border-orange-300';
    if (tag.startsWith('district:')) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (tag.startsWith('road:')) return 'bg-gray-100 text-gray-800 border-gray-300';
    if (tag.includes('density')) return 'bg-indigo-100 text-indigo-800 border-indigo-300';
    if (tag.includes('district')) return 'bg-pink-100 text-pink-800 border-pink-300';
    return 'bg-slate-100 text-slate-800 border-slate-300';
  };

  if (tags.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        No targeting tags available
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Tags Display */}
      <div className="flex flex-wrap gap-2">
        {visibleTags.map((tag, index) => (
          <Badge 
            key={index}
            variant="outline"
            className={getTagColor(tag)}
          >
            <Tag className="h-3 w-3 mr-1" />
            {tag}
          </Badge>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {hasMore && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAll(!showAll)}
            className="text-xs"
          >
            {showAll ? 'Show Less' : `Show ${tags.length - maxVisible} More`}
          </Button>
        )}

        {allowCopy && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyTags}
            className="text-xs"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 mr-1" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 mr-1" />
                Copy All Tags
              </>
            )}
          </Button>
        )}
      </div>

      {/* Tag Count */}
      <div className="text-xs text-muted-foreground">
        {tags.length} targeting tag{tags.length !== 1 ? 's' : ''} available for programmatic advertising
      </div>
    </div>
  );
}
