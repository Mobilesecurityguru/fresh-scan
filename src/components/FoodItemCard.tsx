import { format } from 'date-fns';
import { MoreHorizontal, Check, Trash2, Clock, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FoodItem, useFoodInventory } from '@/hooks/useFoodInventory';
import { cn } from '@/lib/utils';

interface FoodItemCardProps {
  item: FoodItem;
}

const categoryEmojis: Record<string, string> = {
  Produce: '🥬',
  Dairy: '🥛',
  Meat: '🥩',
  Seafood: '🐟',
  Bakery: '🍞',
  Frozen: '🧊',
  Pantry: '🥫',
  Beverages: '🥤',
  Condiments: '🧂',
  Snacks: '🍿',
  Other: '📦',
};

const storageLabels: Record<string, { label: string; icon: string }> = {
  fridge: { label: 'Fridge', icon: '🧊' },
  freezer: { label: 'Freezer', icon: '❄️' },
  pantry: { label: 'Pantry', icon: '🗄️' },
  counter: { label: 'Counter', icon: '🍎' },
  cabinet: { label: 'Cabinet', icon: '🚪' },
};

export function FoodItemCard({ item }: FoodItemCardProps) {
  const { markAsConsumed, deleteItem, getFreshnessStatus } = useFoodInventory();
  const freshness = getFreshnessStatus(item.expiration_date);

  const statusColors: Record<string, string> = {
    expired: 'bg-destructive/10 text-destructive border-destructive/20',
    today: 'bg-destructive/10 text-destructive border-destructive/20',
    tomorrow: 'bg-expiring-soon/10 text-expiring-soon border-expiring-soon/20',
    soon: 'bg-expiring-soon/10 text-expiring-soon border-expiring-soon/20',
    week: 'bg-primary/10 text-primary border-primary/20',
    fresh: 'bg-fresh/10 text-fresh border-fresh/20',
  };

  const cardVariants: Record<string, 'default' | 'fresh' | 'warning' | 'danger'> = {
    expired: 'danger',
    today: 'danger',
    tomorrow: 'warning',
    soon: 'warning',
    week: 'default',
    fresh: 'fresh',
  };

  const emoji = item.category ? categoryEmojis[item.category] || '📦' : '📦';

  return (
    <Card variant={cardVariants[freshness.status]} className="group hover:shadow-md transition-all">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="text-2xl shrink-0">{emoji}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-foreground truncate">{item.name}</h3>
                {item.category && (
                  <Badge variant="secondary" className="text-xs">
                    {item.category}
                  </Badge>
                )}
                {item.storage_location && storageLabels[item.storage_location] && (
                  <Badge variant="outline" className="text-xs gap-1">
                    <span>{storageLabels[item.storage_location].icon}</span>
                    {storageLabels[item.storage_location].label}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {item.quantity} {item.unit}
                {item.quantity > 1 && item.unit === 'item' ? 's' : ''}
              </p>
              <div className="flex items-center gap-1.5 mt-2">
                {freshness.status === 'expired' || freshness.status === 'today' ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                <span
                  className={cn(
                    'text-xs font-medium px-2 py-0.5 rounded-full border',
                    statusColors[freshness.status]
                  )}
                >
                  {freshness.label}
                </span>
              </div>
              {item.notes && (
                <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{item.notes}</p>
              )}
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-popover">
              <DropdownMenuItem onClick={() => markAsConsumed(item.id)}>
                <Check className="w-4 h-4 mr-2" />
                Mark as Consumed
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => deleteItem(item.id)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
          <span className="text-xs text-muted-foreground">
            Expires {format(new Date(item.expiration_date), 'MMM d, yyyy')}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={() => markAsConsumed(item.id)}
          >
            <Check className="w-3.5 h-3.5 mr-1" />
            Used it
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
