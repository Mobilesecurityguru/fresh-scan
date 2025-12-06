import { Card, CardContent } from '@/components/ui/card';
import { WasteStats } from '@/types/food';
import { TrendingUp, Leaf, DollarSign, Package } from 'lucide-react';

interface StatsCardProps {
  stats: WasteStats;
}

export function StatsCard({ stats }: StatsCardProps) {
  const statItems = [
    {
      icon: DollarSign,
      label: 'Money Saved',
      value: `$${stats.totalSaved.toFixed(0)}`,
      color: 'text-savings',
      bg: 'bg-savings/10',
    },
    {
      icon: Package,
      label: 'Items Saved',
      value: stats.itemsSaved.toString(),
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      icon: Leaf,
      label: 'Waste Reduced',
      value: `${stats.wasteReduced}%`,
      color: 'text-fresh',
      bg: 'bg-fresh/10',
    },
    {
      icon: TrendingUp,
      label: 'Inventory Value',
      value: `$${stats.currentInventoryValue.toFixed(0)}`,
      color: 'text-expiring-soon',
      bg: 'bg-expiring-soon/10',
    },
  ];

  return (
    <Card variant="glass" className="overflow-hidden">
      <CardContent className="p-6">
        <h2 className="text-lg font-bold text-foreground mb-4">Your Impact</h2>
        
        <div className="grid grid-cols-2 gap-4">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 p-3 rounded-xl bg-background/50"
            >
              <div className={`p-2 rounded-lg ${item.bg}`}>
                <item.icon className={`w-5 h-5 ${item.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{item.value}</p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
