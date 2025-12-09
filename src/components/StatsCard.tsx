import { Card, CardContent } from '@/components/ui/card';
import { WasteStats } from '@/types/food';
import { TrendingUp, Leaf, DollarSign, Package } from 'lucide-react';
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter';

interface StatsCardProps {
  stats: WasteStats;
}

function AnimatedValue({ value, prefix = '', suffix = '' }: { value: number; prefix?: string; suffix?: string }) {
  const animatedValue = useAnimatedCounter(value, 1200);
  return <>{prefix}{Math.round(animatedValue)}{suffix}</>;
}

export function StatsCard({ stats }: StatsCardProps) {
  const statItems = [
    {
      icon: DollarSign,
      label: 'Money Saved',
      value: stats.totalSaved,
      prefix: '$',
      suffix: '',
      color: 'text-savings',
      bg: 'bg-savings/10',
    },
    {
      icon: Package,
      label: 'Items Saved',
      value: stats.itemsSaved,
      prefix: '',
      suffix: '',
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      icon: Leaf,
      label: 'Waste Reduced',
      value: stats.wasteReduced,
      prefix: '',
      suffix: '%',
      color: 'text-fresh',
      bg: 'bg-fresh/10',
    },
    {
      icon: TrendingUp,
      label: 'Inventory Value',
      value: stats.currentInventoryValue,
      prefix: '$',
      suffix: '',
      color: 'text-expiring-soon',
      bg: 'bg-expiring-soon/10',
    },
  ];

  return (
    <Card variant="glass" className="overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5">
      <CardContent className="p-6">
        <h2 className="text-lg font-bold text-foreground mb-4">Your Impact</h2>
        
        <div className="grid grid-cols-2 gap-4">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 p-3 rounded-xl bg-background/50 transition-all duration-200 hover:bg-background/80"
            >
              <div className={`p-2 rounded-lg ${item.bg} transition-transform duration-200 group-hover:scale-110`}>
                <item.icon className={`w-5 h-5 ${item.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  <AnimatedValue value={item.value} prefix={item.prefix} suffix={item.suffix} />
                </p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
