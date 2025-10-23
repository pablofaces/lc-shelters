import { cn } from "@/lib/utils"

interface LoadingSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "card" | "list" | "avatar" | "text";
  rows?: number;
}

export function LoadingSkeleton({ 
  className, 
  variant = "default", 
  rows = 1,
  ...props 
}: LoadingSkeletonProps) {
  const baseClasses = "animate-pulse bg-gray-200 dark:bg-gray-800";
  
  if (variant === "card") {
    return (
      <div className={cn("space-y-3", className)} {...props}>
        <div className={cn(baseClasses, "h-48 rounded-lg")} />
        <div className="space-y-2">
          <div className={cn(baseClasses, "h-4 rounded w-3/4")} />
          <div className={cn(baseClasses, "h-4 rounded w-1/2")} />
        </div>
      </div>
    );
  }
  
  if (variant === "list") {
    return (
      <div className={cn("space-y-3", className)} {...props}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center space-x-3">
            <div className={cn(baseClasses, "h-10 w-10 rounded-full")} />
            <div className="flex-1 space-y-2">
              <div className={cn(baseClasses, "h-4 rounded w-3/4")} />
              <div className={cn(baseClasses, "h-3 rounded w-1/2")} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  
  if (variant === "avatar") {
    return (
      <div className={cn(baseClasses, "h-10 w-10 rounded-full", className)} {...props} />
    );
  }
  
  if (variant === "text") {
    return (
      <div className={cn("space-y-2", className)} {...props}>
        {Array.from({ length: rows }).map((_, i) => (
          <div 
            key={i} 
            className={cn(baseClasses, "h-4 rounded", 
              i === rows - 1 ? "w-3/4" : "w-full"
            )} 
          />
        ))}
      </div>
    );
  }
  
  return (
    <div className={cn(baseClasses, "h-4 rounded", className)} {...props} />
  );
}