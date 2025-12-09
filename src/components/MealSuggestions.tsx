import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Clock, ChefHat, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MealSuggestion {
  id: string;
  name: string;
  description: string;
  ingredients: string[];
  cookTime: string;
  urgency: 'use-today' | 'use-soon' | 'anytime';
}

interface ExpiringItem {
  id: string;
  name: string;
  daysUntilExpiry: number;
  quantity: number;
  unit: string;
}

interface MealSuggestionsProps {
  expiringItems: ExpiringItem[];
}

export function MealSuggestions({ expiringItems }: MealSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSuggestions = async () => {
    if (expiringItems.length === 0) {
      toast.info('No expiring items to suggest meals for');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('suggest-meals', {
        body: { expiringItems }
      });

      if (fnError) throw fnError;

      if (data.error) {
        throw new Error(data.error);
      }

      setSuggestions(data.suggestions || []);
      
      if (data.suggestions?.length > 0) {
        toast.success(`Generated ${data.suggestions.length} meal ideas!`);
      } else {
        toast.info('No meal suggestions generated');
      }
    } catch (err) {
      console.error('Error generating suggestions:', err);
      const message = err instanceof Error ? err.message : 'Failed to generate suggestions';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'use-today':
        return 'bg-destructive text-destructive-foreground';
      case 'use-soon':
        return 'bg-warning text-warning-foreground';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  const getUrgencyLabel = (urgency: string) => {
    switch (urgency) {
      case 'use-today':
        return 'Use Today';
      case 'use-soon':
        return 'Use Soon';
      default:
        return 'Anytime';
    }
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ChefHat className="h-5 w-5 text-primary" />
            AI Meal Suggestions
          </CardTitle>
          <Button
            onClick={generateSuggestions}
            disabled={loading || expiringItems.length === 0}
            size="sm"
            className="gap-2"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loading ? 'Generating...' : 'Get Ideas'}
          </Button>
        </div>
        {expiringItems.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Based on {expiringItems.length} item{expiringItems.length !== 1 ? 's' : ''} expiring soon
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {expiringItems.length === 0 && !loading && (
          <div className="text-center py-8 text-muted-foreground">
            <ChefHat className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No expiring items to suggest meals for.</p>
            <p className="text-sm">Add food items to get personalized recipes!</p>
          </div>
        )}

        {suggestions.length === 0 && expiringItems.length > 0 && !loading && !error && (
          <div className="text-center py-8 text-muted-foreground">
            <Sparkles className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Click "Get Ideas" to generate meal suggestions</p>
            <p className="text-sm">AI will create recipes using your expiring ingredients</p>
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="grid gap-4">
            {suggestions.map((meal) => (
              <Card key={meal.id} className="bg-card/50 border-border/30">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h4 className="font-semibold text-foreground">{meal.name}</h4>
                    <Badge className={getUrgencyColor(meal.urgency)}>
                      {getUrgencyLabel(meal.urgency)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{meal.description}</p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {meal.ingredients.map((ingredient, idx) => (
                      <Badge 
                        key={idx} 
                        variant="outline" 
                        className="text-xs bg-background/50"
                      >
                        {ingredient}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {meal.cookTime}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
