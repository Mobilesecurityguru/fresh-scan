import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, TrendingUp, Trash2, ShoppingBag, PiggyBank } from 'lucide-react';
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter';

interface SavingsItem {
  id: string;
  name: string;
  price: number | null;
  is_consumed: boolean;
  expiration_date: string;
}

interface SavingsStatsProps {
  items: SavingsItem[];
}

function AnimatedValue({ value, prefix = '', suffix = '', decimals = 0 }: { 
  value: number; 
  prefix?: string; 
  suffix?: string;
  decimals?: number;
}) {
  const animatedValue = useAnimatedCounter(value, 1200);
  return <>{prefix}{animatedValue.toFixed(decimals)}{suffix}</>;
}

export function SavingsStats({ items }: SavingsStatsProps) {
  const stats = useMemo(() => {
    const today = new Date();
    const itemsWithPrice = items.filter(i => i.price !== null && i.price > 0);
    
    // Total spent (all items with prices)
    const totalSpent = itemsWithPrice.reduce((sum, i) => sum + (i.price || 0), 0);
    
    // Money saved (consumed items with prices)
    const consumed = itemsWithPrice.filter(i => i.is_consumed);
    const moneySaved = consumed.reduce((sum, i) => sum + (i.price || 0), 0);
    
    // Money wasted (expired items that weren't consumed)
    const wasted = itemsWithPrice.filter(
      i => !i.is_consumed && new Date(i.expiration_date) < today
    );
    const moneyWasted = wasted.reduce((sum, i) => sum + (i.price || 0), 0);
    
    // Current inventory value (active items)
    const active = itemsWithPrice.filter(
      i => !i.is_consumed && new Date(i.expiration_date) >= today
    );
    const inventoryValue = active.reduce((sum, i) => sum + (i.price || 0), 0);
    
    // Savings rate
    const savingsRate = totalSpent > 0 
      ? ((moneySaved / totalSpent) * 100) 
      : 0;

    return {
      totalSpent,
      moneySaved,
      moneyWasted,
      inventoryValue,
      savingsRate,
      consumedCount: consumed.length,
      wastedCount: wasted.length,
    };
  }, [items]);

  const statItems = [
    {
      icon: PiggyBank,
      label: 'Money Saved',
      value: stats.moneySaved,
      prefix: '$',
      decimals: 2,
      color: 'text-fresh',
      bg: 'bg-fresh/10',
      description: `${stats.consumedCount} items consumed`,
    },
    {
      icon: Trash2,
      label: 'Money Wasted',
      value: stats.moneyWasted,
      prefix: '$',
      decimals: 2,
      color: 'text-destructive',
      bg: 'bg-destructive/10',
      description: `${stats.wastedCount} items expired`,
    },
    {
      icon: ShoppingBag,
      label: 'Inventory Value',
      value: stats.inventoryValue,
      prefix: '$',
      decimals: 2,
      color: 'text-primary',
      bg: 'bg-primary/10',
      description: 'Current stock',
    },
    {
      icon: TrendingUp,
      label: 'Savings Rate',
      value: stats.savingsRate,
      prefix: '',
      suffix: '%',
      decimals: 1,
      color: 'text-expiring-soon',
      bg: 'bg-expiring-soon/10',
      description: 'Of purchases used',
    },
  ];

  // Don't show if no items have prices
  if (stats.totalSpent === 0) {
    return (
      <Card variant="glass">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <DollarSign className="w-5 h-5 text-primary" />
            Savings Tracker
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Add prices to your food items to track savings and waste.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="glass" className="overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <DollarSign className="w-5 h-5 text-primary" />
          Savings Tracker
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 p-3 rounded-xl bg-background/50 transition-all duration-200 hover:bg-background/80"
            >
              <div className={`p-2 rounded-lg ${item.bg}`}>
                <item.icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground">
                  <AnimatedValue 
                    value={item.value} 
                    prefix={item.prefix} 
                    suffix={item.suffix}
                    decimals={item.decimals}
                  />
                </p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-4 pt-3 border-t border-border/50">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total tracked spending</span>
            <span className="font-semibold text-foreground">${stats.totalSpent.toFixed(2)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
