import { FoodItem } from '@/types/food';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { getFreshnessStatus, getTimeRemaining, getFreshnessPercentage } from '@/hooks/useFoodInventory';
import { Clock, Trash2, Check } from 'lucide-react';

interface FoodCardProps {
  food: FoodItem;
  onRemove: (id: string) => void;
}

export function FoodCard({ food, onRemove }: FoodCardProps) {
  const status = getFreshnessStatus(food.expiryDate);
  const timeRemaining = getTimeRemaining(food.expiryDate);
  const percentage = getFreshnessPercentage(food.addedDate, food.expiryDate);

  const cardVariant = status === 'fresh' ? 'fresh' : status === 'expiring-soon' ? 'warning' : 'danger';
  const badgeVariant = status === 'fresh' ? 'fresh' : status === 'expiring-soon' ? 'warning' : 'danger';
  const progressVariant = status === 'fresh' ? 'fresh' : status === 'expiring-soon' ? 'warning' : 'danger';

  return (
    <Card 
      variant={cardVariant} 
      className="group relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/5"
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="text-4xl">{food.emoji}</div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-foreground truncate">{food.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {food.quantity} {food.unit}
                </p>
              </div>
              
              <Badge variant={badgeVariant} className="shrink-0">
                <Clock className="w-3 h-3 mr-1" />
                {timeRemaining}
              </Badge>
            </div>
            
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Freshness</span>
                <span>{Math.round(percentage)}%</span>
              </div>
              <Progress value={percentage} variant={progressVariant} className="h-2" />
            </div>
            
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                ${food.estimatedValue.toFixed(2)}
              </span>
              
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-fresh hover:text-fresh hover:bg-fresh/10"
                  onClick={() => onRemove(food.id)}
                >
                  <Check className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-expired hover:text-expired hover:bg-expired/10"
                  onClick={() => onRemove(food.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
