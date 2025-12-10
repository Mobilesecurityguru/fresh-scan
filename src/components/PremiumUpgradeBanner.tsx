import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Crown, Zap, Sparkles, Users, BarChart3, Scan, Check } from 'lucide-react';
import { usePremium } from '@/hooks/usePremium';
import { cn } from '@/lib/utils';

const premiumFeatures = [
  { icon: Scan, label: 'Unlimited AI Features' },
  { icon: BarChart3, label: 'Full Nutrition Tracking' },
  { icon: Users, label: 'Household Sharing' },
  { icon: Sparkles, label: 'Unlimited Inventory' },
];

export function PremiumUpgradeBanner() {
  const { 
    isPremium, 
    dailyAiUsage, 
    remainingAiUses, 
    FREE_DAILY_AI_LIMIT, 
    openPremiumCheckout,
    loading 
  } = usePremium();

  if (loading) {
    return null;
  }

  if (isPremium) {
    return (
      <Card className="border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                Premium Member
                <Check className="w-5 h-5 text-green-500" />
              </h3>
              <p className="text-sm text-muted-foreground">
                You have unlimited access to all FreshTrack features
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {premiumFeatures.map((feature) => (
              <div key={feature.label} className="flex items-center gap-2 text-sm text-muted-foreground">
                <feature.icon className="w-4 h-4 text-amber-500" />
                <span>{feature.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const usagePercentage = (dailyAiUsage / FREE_DAILY_AI_LIMIT) * 100;
  const isLow = remainingAiUses <= 1;

  return (
    <Card className="border-border/50 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-orange-500/5 to-transparent pointer-events-none" />
      <CardContent className="p-6 relative">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
            <Crown className="w-7 h-7 text-white" />
          </div>
          
          <div className="flex-1 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Upgrade to Premium
              </h3>
              <p className="text-sm text-muted-foreground">
                Unlock unlimited AI features and get the most out of FreshTrack
              </p>
            </div>

            {/* Usage Stats */}
            <div className="p-4 rounded-lg bg-muted/50 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Zap className={cn("w-4 h-4", isLow && "text-amber-500")} />
                  Today's AI Usage
                </span>
                <span className={cn(
                  "font-semibold",
                  isLow ? "text-amber-600 dark:text-amber-400" : "text-foreground"
                )}>
                  {dailyAiUsage} / {FREE_DAILY_AI_LIMIT} used
                </span>
              </div>
              <Progress 
                value={usagePercentage} 
                className={cn("h-2", isLow && "[&>div]:bg-amber-500")}
              />
              <p className="text-xs text-muted-foreground">
                {remainingAiUses === 0 
                  ? "You've used all free AI features today. Upgrade for unlimited access!"
                  : `${remainingAiUses} AI feature${remainingAiUses !== 1 ? 's' : ''} remaining today`
                }
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-2 gap-2">
              {premiumFeatures.map((feature) => (
                <div key={feature.label} className="flex items-center gap-2 text-sm">
                  <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center">
                    <feature.icon className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <span className="text-muted-foreground">{feature.label}</span>
                </div>
              ))}
            </div>

            <Button
              onClick={openPremiumCheckout}
              className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold"
              size="lg"
            >
              <Crown className="w-4 h-4 mr-2" />
              Upgrade Now
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
