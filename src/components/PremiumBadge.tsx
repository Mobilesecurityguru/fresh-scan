import { Crown, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePremium } from '@/hooks/usePremium';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface PremiumBadgeProps {
  showUpgrade?: boolean;
  variant?: 'badge' | 'button' | 'compact';
}

export function PremiumBadge({ showUpgrade = true, variant = 'badge' }: PremiumBadgeProps) {
  const { isPremium, remainingAiUses, openPremiumCheckout, FREE_DAILY_AI_LIMIT } = usePremium();

  if (isPremium) {
    return (
      <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
        <Crown className="w-3 h-3 mr-1" />
        Premium
      </Badge>
    );
  }

  if (variant === 'compact') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant="outline" 
            className="cursor-pointer hover:bg-muted"
            onClick={openPremiumCheckout}
          >
            <Zap className="w-3 h-3 mr-1" />
            {remainingAiUses}/{FREE_DAILY_AI_LIMIT}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p>{remainingAiUses} free AI uses remaining today</p>
          <p className="text-xs text-muted-foreground">Click to upgrade</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  if (variant === 'button' && showUpgrade) {
    return (
      <Button
        onClick={openPremiumCheckout}
        size="sm"
        className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white"
      >
        <Crown className="w-3 h-3 mr-1" />
        Upgrade
      </Button>
    );
  }

  return (
    <Badge variant="outline" className="text-muted-foreground">
      <Zap className="w-3 h-3 mr-1" />
      {remainingAiUses} AI uses left
    </Badge>
  );
}
