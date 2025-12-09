import { MealSuggestion } from '@/types/food';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, ChefHat, ArrowRight } from 'lucide-react';

interface MealCardProps {
  meal: MealSuggestion;
}

export function MealCard({ meal }: MealCardProps) {
  const urgencyConfig = {
    'use-today': { badge: 'danger' as const, label: 'Use Today!' },
    'use-soon': { badge: 'warning' as const, label: 'Use Soon' },
    'anytime': { badge: 'fresh' as const, label: 'Anytime' },
  };

  const config = urgencyConfig[meal.urgency];

  return (
    <Card variant="glass" className="group transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/5">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <ChefHat className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground">{meal.name}</h3>
            </div>
            
            <p className="text-sm text-muted-foreground mb-3">
              {meal.description}
            </p>
            
            <div className="flex flex-wrap gap-1.5 mb-3">
              {meal.ingredients.map((ing) => (
                <span
                  key={ing}
                  className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground"
                >
                  {ing}
                </span>
              ))}
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant={config.badge}>{config.label}</Badge>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {meal.cookTime}
                </span>
              </div>
              
              <Button
                size="sm"
                variant="ghost"
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              >
                Cook <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
