import { usePremium } from '@/hooks/usePremium';
import { Progress } from '@/components/ui/progress';
import { Crown, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UsageIndicatorProps {
  className?: string;
  showLabel?: boolean;
}

export function UsageIndicator({ className, showLabel = true }: UsageIndicatorProps) {
  const { isPremium, dailyAiUsage, remainingAiUses, FREE_DAILY_AI_LIMIT, openPremiumCheckout } = usePremium();

  if (isPremium) {
    return (
      <div className={cn("flex items-center gap-2 text-sm", className)}>
        <Crown className="w-4 h-4 text-amber-500" />
        <span className="text-amber-600 dark:text-amber-400 font-medium">
          Unlimited AI access
        </span>
      </div>
    );
  }

  const usagePercentage = (dailyAiUsage / FREE_DAILY_AI_LIMIT) * 100;
  const isLow = remainingAiUses <= 1;

  return (
    <div 
      className={cn("space-y-2 cursor-pointer group", className)}
      onClick={openPremiumCheckout}
    >
      {showLabel && (
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground group-hover:text-foreground transition-colors">
            <Zap className={cn("w-4 h-4", isLow && "text-amber-500")} />
            Daily AI Usage
          </span>
          <span className={cn(
            "font-medium",
            isLow ? "text-amber-600 dark:text-amber-400" : "text-foreground"
          )}>
            {dailyAiUsage}/{FREE_DAILY_AI_LIMIT}
          </span>
        </div>
      )}
      <Progress 
        value={usagePercentage} 
        className={cn(
          "h-2",
          isLow && "[&>div]:bg-amber-500"
        )}
      />
      {isLow && (
        <p className="text-xs text-amber-600 dark:text-amber-400 group-hover:underline">
          Click to upgrade for unlimited access
        </p>
      )}
    </div>
  );
}
