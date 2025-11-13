/**
 * Validation Warning Component
 * 
 * Displays warnings when values have been adjusted due to validation.
 * Shows original value, adjusted value, and reason for adjustment.
 */

import { AlertTriangle, Info, XCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

interface ValidationWarningProps {
  field: string;
  originalValue: number;
  adjustedValue: number;
  reason: string;
  severity?: 'low' | 'medium' | 'high';
  className?: string;
}

export function ValidationWarning({
  field,
  originalValue,
  adjustedValue,
  reason,
  severity = 'medium',
  className
}: ValidationWarningProps) {
  const config = getSeverityConfig(severity);
  
  return (
    <Alert className={cn(config.className, className)}>
      <config.Icon className="h-4 w-4" />
      <AlertTitle className="text-sm font-medium">
        Value Adjusted: {field}
      </AlertTitle>
      <AlertDescription className="text-xs space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Original:</span>
          <span className="font-mono font-medium line-through">
            {formatValue(originalValue)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Adjusted:</span>
          <span className="font-mono font-medium">
            {formatValue(adjustedValue)}
          </span>
        </div>
        <div className="text-muted-foreground mt-2">
          {reason}
        </div>
      </AlertDescription>
    </Alert>
  );
}

/**
 * Compact inline warning for tables/cards
 */
export function ValidationWarningInline({
  field,
  originalValue,
  adjustedValue,
  severity = 'medium',
  className
}: Omit<ValidationWarningProps, 'reason'>) {
  const config = getSeverityConfig(severity);
  
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs',
        config.inlineClassName,
        className
      )}
      title={`${field}: ${formatValue(originalValue)} → ${formatValue(adjustedValue)}`}
    >
      <config.Icon className="h-3 w-3" />
      <span className="font-medium">Adjusted</span>
    </div>
  );
}

/**
 * Icon-only indicator
 */
export function ValidationWarningIcon({
  field,
  originalValue,
  adjustedValue,
  reason,
  severity = 'medium',
  className
}: ValidationWarningProps) {
  const config = getSeverityConfig(severity);
  
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center w-5 h-5 rounded-full cursor-help',
        config.iconOnlyClassName,
        className
      )}
      title={`${field}: ${formatValue(originalValue)} → ${formatValue(adjustedValue)}\n${reason}`}
    >
      <config.Icon className="h-3 w-3" />
    </div>
  );
}

/**
 * List of multiple warnings
 */
export function ValidationWarningList({
  warnings,
  className
}: {
  warnings: ValidationWarningProps[];
  className?: string;
}) {
  if (warnings.length === 0) return null;
  
  return (
    <div className={cn('space-y-2', className)}>
      <div className="text-sm font-medium flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-yellow-600" />
        <span>Data Adjustments ({warnings.length})</span>
      </div>
      <div className="space-y-2">
        {warnings.map((warning, index) => (
          <ValidationWarning key={index} {...warning} />
        ))}
      </div>
    </div>
  );
}

/**
 * Summary badge showing count of warnings
 */
export function ValidationWarningSummary({
  count,
  severity = 'medium',
  onClick,
  className
}: {
  count: number;
  severity?: 'low' | 'medium' | 'high';
  onClick?: () => void;
  className?: string;
}) {
  if (count === 0) return null;
  
  const config = getSeverityConfig(severity);
  
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
        config.summaryClassName,
        onClick && 'cursor-pointer hover:opacity-80',
        className
      )}
    >
      <config.Icon className="h-4 w-4" />
      <span>{count} {count === 1 ? 'Adjustment' : 'Adjustments'}</span>
    </button>
  );
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function formatValue(value: number): string {
  // Format numbers with appropriate precision
  if (Math.abs(value) >= 1000) {
    return value.toLocaleString();
  }
  if (Math.abs(value) < 1) {
    return value.toFixed(2);
  }
  return value.toFixed(1);
}

interface SeverityConfig {
  Icon: React.ComponentType<{ className?: string }>;
  className: string;
  inlineClassName: string;
  iconOnlyClassName: string;
  summaryClassName: string;
}

function getSeverityConfig(severity: 'low' | 'medium' | 'high'): SeverityConfig {
  switch (severity) {
    case 'high':
      return {
        Icon: XCircle,
        className: 'border-red-200 bg-red-50 text-red-800',
        inlineClassName: 'bg-red-100 text-red-800 border border-red-200',
        iconOnlyClassName: 'bg-red-100 text-red-700',
        summaryClassName: 'bg-red-100 text-red-800 border border-red-200'
      };
    
    case 'medium':
      return {
        Icon: AlertTriangle,
        className: 'border-yellow-200 bg-yellow-50 text-yellow-800',
        inlineClassName: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
        iconOnlyClassName: 'bg-yellow-100 text-yellow-700',
        summaryClassName: 'bg-yellow-100 text-yellow-800 border border-yellow-200'
      };
    
    case 'low':
      return {
        Icon: Info,
        className: 'border-blue-200 bg-blue-50 text-blue-800',
        inlineClassName: 'bg-blue-100 text-blue-800 border border-blue-200',
        iconOnlyClassName: 'bg-blue-100 text-blue-700',
        summaryClassName: 'bg-blue-100 text-blue-800 border border-blue-200'
      };
  }
}
