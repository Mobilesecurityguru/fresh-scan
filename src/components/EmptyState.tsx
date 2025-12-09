import { Button } from '@/components/ui/button';
import { Package, Camera, Utensils } from 'lucide-react';

interface EmptyStateProps {
  type: 'inventory' | 'meals';
  onAction?: () => void;
}

export function EmptyState({ type, onAction }: EmptyStateProps) {
  const config = {
    inventory: {
      icon: Package,
      title: 'Your kitchen is empty',
      description: 'Snap a photo of your groceries to start tracking freshness and reducing waste.',
      actionLabel: 'Add Groceries',
      actionIcon: Camera,
    },
    meals: {
      icon: Utensils,
      title: 'No meal suggestions yet',
      description: 'Add some food items to your inventory and we\'ll suggest delicious recipes.',
      actionLabel: 'Get Started',
      actionIcon: Package,
    },
  };

  const { icon: Icon, title, description, actionLabel, actionIcon: ActionIcon } = config[type];

  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center rounded-2xl border-2 border-dashed border-muted-foreground/20 bg-muted/5">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-primary" />
      </div>
      
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs mb-6">{description}</p>
      
      {onAction && (
        <Button onClick={onAction} className="gap-2">
          <ActionIcon className="w-4 h-4" />
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
