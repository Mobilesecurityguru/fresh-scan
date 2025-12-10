import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Crown, Sparkles, Users, BarChart3, Scan, Check } from 'lucide-react';

interface PremiumPaywallProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpgrade: () => void;
  remainingUses?: number;
}

const premiumFeatures = [
  {
    icon: Scan,
    title: 'Unlimited AI Features',
    description: 'Barcode scanning, receipt scanning, meal suggestions, and more',
  },
  {
    icon: BarChart3,
    title: 'Full Nutrition Tracking',
    description: 'Detailed nutrition reports and personalized goal tracking',
  },
  {
    icon: Users,
    title: 'Household Sharing',
    description: 'Share your inventory with family members',
  },
  {
    icon: Sparkles,
    title: 'Unlimited Inventory',
    description: 'Track as many food items as you need',
  },
];

export function PremiumPaywall({ open, onOpenChange, onUpgrade, remainingUses }: PremiumPaywallProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <Crown className="w-8 h-8 text-white" />
          </div>
          <DialogTitle className="text-2xl font-bold">
            Upgrade to Premium
          </DialogTitle>
          <DialogDescription className="text-base">
            {remainingUses === 0 ? (
              <span className="text-destructive font-medium">
                You've used all 3 free AI features for today
              </span>
            ) : (
              <span>
                You have <span className="font-semibold text-foreground">{remainingUses}</span> free AI uses remaining today
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center justify-center gap-2">
            <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
              Most Popular
            </Badge>
          </div>

          <div className="space-y-3">
            {premiumFeatures.map((feature) => (
              <div key={feature.title} className="flex items-start gap-3">
                <div className="mt-0.5 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <feature.icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground flex items-center gap-2">
                    {feature.title}
                    <Check className="w-4 h-4 text-green-500" />
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-2">
          <Button
            onClick={onUpgrade}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold"
            size="lg"
          >
            <Crown className="w-4 h-4 mr-2" />
            Upgrade Now
          </Button>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="w-full"
          >
            Maybe later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
