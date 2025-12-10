import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sparkles, Clock, ChefHat, Loader2, AlertCircle, Heart, Trash2, Crown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { usePremium } from '@/hooks/usePremium';
import { PremiumPaywall } from '@/components/PremiumPaywall';
interface MealSuggestion {
  id: string;
  name: string;
  description: string;
  ingredients: string[];
  cookTime: string;
  urgency: 'use-today' | 'use-soon' | 'anytime';
}

interface SavedMeal {
  id: string;
  name: string;
  description: string | null;
  ingredients: string[];
  cook_time: string | null;
  created_at: string;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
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
  onSavedMealsChange?: (meals: SavedMeal[]) => void;
}

export function MealSuggestions({ expiringItems, onSavedMealsChange }: MealSuggestionsProps) {
  const { user } = useAuth();
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([]);
  const [savedMeals, setSavedMeals] = useState<SavedMeal[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const { canUseAiFeature, remainingAiUses, incrementAiUsage, openPremiumCheckout, isPremium } = usePremium();
  // Fetch saved meals
  useEffect(() => {
    if (!user) return;

    const fetchSavedMeals = async () => {
      const { data, error } = await supabase
        .from('saved_meals')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching saved meals:', error);
      } else {
        setSavedMeals(data || []);
        onSavedMealsChange?.(data || []);
      }
    };

    fetchSavedMeals();

    // Subscribe to changes
    const channel = supabase
      .channel('saved-meals-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved_meals' },
        () => fetchSavedMeals()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const generateSuggestions = async () => {
    if (expiringItems.length === 0) {
      toast.info('No expiring items to suggest meals for');
      return;
    }

    // Check if user can use AI feature
    if (!canUseAiFeature) {
      setShowPaywall(true);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Increment usage before making the request
      const canProceed = await incrementAiUsage();
      if (!canProceed) {
        setShowPaywall(true);
        setLoading(false);
        return;
      }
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

  const saveMeal = async (meal: MealSuggestion) => {
    if (!user) {
      toast.error('Please sign in to save meals');
      return;
    }

    setSavingId(meal.id);

    try {
      const { error } = await supabase.from('saved_meals').insert({
        user_id: user.id,
        name: meal.name,
        description: meal.description,
        ingredients: meal.ingredients,
        cook_time: meal.cookTime
      });

      if (error) throw error;

      toast.success(`Saved "${meal.name}" to favorites!`);
    } catch (err) {
      console.error('Error saving meal:', err);
      toast.error('Failed to save meal');
    } finally {
      setSavingId(null);
    }
  };

  const deleteSavedMeal = async (id: string) => {
    try {
      const { error } = await supabase.from('saved_meals').delete().eq('id', id);

      if (error) throw error;

      toast.success('Removed from favorites');
    } catch (err) {
      console.error('Error deleting meal:', err);
      toast.error('Failed to remove meal');
    }
  };

  const isMealSaved = (name: string) => {
    return savedMeals.some(saved => saved.name === name);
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
    <>
    <PremiumPaywall 
      open={showPaywall} 
      onOpenChange={setShowPaywall}
      onUpgrade={openPremiumCheckout}
      remainingUses={remainingAiUses}
    />
    <Card className="border-border/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ChefHat className="h-5 w-5 text-primary" />
            AI Meal Suggestions
            {isPremium && (
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-xs">
                <Crown className="w-3 h-3 mr-1" />
                Premium
              </Badge>
            )}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="suggestions" className="w-full">
          <TabsList className="w-full">
            <TabsTrigger value="suggestions" className="flex-1">
              <Sparkles className="h-4 w-4 mr-2" />
              Suggestions
            </TabsTrigger>
            <TabsTrigger value="saved" className="flex-1">
              <Heart className="h-4 w-4 mr-2" />
              Saved ({savedMeals.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="suggestions" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {expiringItems.length > 0 
                  ? `Based on ${expiringItems.length} item${expiringItems.length !== 1 ? 's' : ''} expiring soon`
                  : 'Add items to get suggestions'}
              </p>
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
                        <div className="flex items-center gap-2">
                          <Badge className={getUrgencyColor(meal.urgency)}>
                            {getUrgencyLabel(meal.urgency)}
                          </Badge>
                          <Button
                            size="icon"
                            variant={isMealSaved(meal.name) ? "default" : "ghost"}
                            className="h-8 w-8"
                            onClick={() => saveMeal(meal)}
                            disabled={savingId === meal.id || isMealSaved(meal.name)}
                          >
                            {savingId === meal.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Heart className={`h-4 w-4 ${isMealSaved(meal.name) ? 'fill-current' : ''}`} />
                            )}
                          </Button>
                        </div>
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
          </TabsContent>

          <TabsContent value="saved" className="mt-4 space-y-4">
            {savedMeals.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Heart className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No saved recipes yet</p>
                <p className="text-sm">Save meal suggestions to access them later!</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {savedMeals.map((meal) => (
                  <Card key={meal.id} className="bg-card/50 border-border/30">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <h4 className="font-semibold text-foreground">{meal.name}</h4>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => deleteSavedMeal(meal.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {meal.description && (
                        <p className="text-sm text-muted-foreground mb-3">{meal.description}</p>
                      )}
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
                      {meal.cook_time && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {meal.cook_time}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
    </>
  );
}
