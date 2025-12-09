import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Calendar, ChevronLeft, ChevronRight, Plus, X, ShoppingCart, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';

interface SavedMeal {
  id: string;
  name: string;
  ingredients: string[];
  cook_time: string | null;
}

interface MealPlan {
  id: string;
  date: string;
  meal_type: string;
  saved_meal_id: string | null;
  custom_meal_name: string | null;
  saved_meals?: SavedMeal | null;
}

interface InventoryItem {
  name: string;
}

interface WeeklyMealPlannerProps {
  savedMeals: SavedMeal[];
  inventoryItems: InventoryItem[];
}

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

export function WeeklyMealPlanner({ savedMeals, inventoryItems }: WeeklyMealPlannerProps) {
  const { user } = useAuth();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingMeal, setAddingMeal] = useState<{ date: Date; mealType: string } | null>(null);
  const [selectedMealId, setSelectedMealId] = useState<string>('');
  const [customMealName, setCustomMealName] = useState('');
  const [generatingList, setGeneratingList] = useState(false);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  useEffect(() => {
    if (user) fetchMealPlans();
  }, [user, weekStart]);

  const fetchMealPlans = async () => {
    if (!user) return;
    
    const weekEnd = addDays(weekStart, 6);
    const { data, error } = await supabase
      .from('meal_plans')
      .select('*, saved_meals(*)')
      .gte('date', format(weekStart, 'yyyy-MM-dd'))
      .lte('date', format(weekEnd, 'yyyy-MM-dd'))
      .order('date')
      .order('meal_type');

    if (error) {
      console.error('Error fetching meal plans:', error);
    } else {
      setMealPlans(data || []);
    }
    setLoading(false);
  };

  const addMealToPlan = async () => {
    if (!user || !addingMeal) return;
    if (!selectedMealId && !customMealName.trim()) {
      toast.error('Select a meal or enter a custom name');
      return;
    }

    try {
      const { error } = await supabase.from('meal_plans').insert({
        user_id: user.id,
        date: format(addingMeal.date, 'yyyy-MM-dd'),
        meal_type: addingMeal.mealType,
        saved_meal_id: selectedMealId || null,
        custom_meal_name: selectedMealId ? null : customMealName.trim()
      });

      if (error) throw error;

      toast.success('Meal added to plan');
      setAddingMeal(null);
      setSelectedMealId('');
      setCustomMealName('');
      fetchMealPlans();
    } catch (err) {
      console.error('Error adding meal:', err);
      toast.error('Failed to add meal');
    }
  };

  const removeMealFromPlan = async (id: string) => {
    try {
      const { error } = await supabase.from('meal_plans').delete().eq('id', id);
      if (error) throw error;
      fetchMealPlans();
    } catch (err) {
      console.error('Error removing meal:', err);
      toast.error('Failed to remove meal');
    }
  };

  const generateShoppingList = async () => {
    if (!user) return;

    setGeneratingList(true);
    try {
      // Get all ingredients from planned meals for this week
      const plannedMealsWithRecipes = mealPlans.filter(p => p.saved_meal_id && p.saved_meals);
      
      if (plannedMealsWithRecipes.length === 0) {
        toast.info('No saved recipes in this week\'s plan');
        setGeneratingList(false);
        return;
      }

      const allIngredients = plannedMealsWithRecipes.flatMap(plan => 
        (plan.saved_meals?.ingredients || []).map(ing => ({
          ingredient: ing.toLowerCase().trim(),
          meal: plan.saved_meals?.name || ''
        }))
      );

      // Get inventory item names for comparison
      const inventoryNames = inventoryItems.map(item => item.name.toLowerCase().trim());

      // Filter out ingredients already in inventory
      const missingIngredients = allIngredients.filter(
        ({ ingredient }) => !inventoryNames.some(inv => 
          inv.includes(ingredient) || ingredient.includes(inv)
        )
      );

      // Deduplicate
      const uniqueIngredients = missingIngredients.reduce((acc, { ingredient, meal }) => {
        const existing = acc.find(i => i.ingredient === ingredient);
        if (!existing) {
          acc.push({ ingredient, meals: [meal] });
        } else if (!existing.meals.includes(meal)) {
          existing.meals.push(meal);
        }
        return acc;
      }, [] as { ingredient: string; meals: string[] }[]);

      if (uniqueIngredients.length === 0) {
        toast.info('You already have all ingredients!');
        setGeneratingList(false);
        return;
      }

      // Insert into shopping list
      const { error } = await supabase.from('shopping_list').insert(
        uniqueIngredients.map(({ ingredient, meals }) => ({
          user_id: user.id,
          name: ingredient.charAt(0).toUpperCase() + ingredient.slice(1),
          source_meal: meals.join(', ')
        }))
      );

      if (error) throw error;

      toast.success(`Added ${uniqueIngredients.length} items to shopping list!`);
    } catch (err) {
      console.error('Error generating list:', err);
      toast.error('Failed to generate shopping list');
    } finally {
      setGeneratingList(false);
    }
  };

  const getMealsForDayAndType = (date: Date, mealType: string) => {
    return mealPlans.filter(
      plan => plan.date === format(date, 'yyyy-MM-dd') && plan.meal_type === mealType
    );
  };

  const getMealTypeIcon = (type: string) => {
    switch (type) {
      case 'breakfast': return '🌅';
      case 'lunch': return '☀️';
      case 'dinner': return '🌙';
      case 'snack': return '🍿';
      default: return '🍽️';
    }
  };

  return (
    <Card className="border-border/50 col-span-full">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-primary" />
            Weekly Meal Plan
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={generateShoppingList}
              disabled={generatingList || mealPlans.length === 0}
              className="gap-2"
            >
              {generatingList ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              Generate Shopping List
            </Button>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setWeekStart(addDays(weekStart, -7))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium px-2 min-w-[180px] text-center">
                {format(weekStart, 'MMM d')} - {format(addDays(weekStart, 6), 'MMM d, yyyy')}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setWeekStart(addDays(weekStart, 7))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="grid grid-cols-8 gap-2 min-w-[800px]">
              {/* Header row */}
              <div className="p-2 font-medium text-muted-foreground text-sm" />
              {weekDays.map((day) => (
                <div
                  key={day.toISOString()}
                  className={`p-2 text-center rounded-lg ${
                    isSameDay(day, new Date())
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-foreground'
                  }`}
                >
                  <div className="text-xs text-muted-foreground">
                    {format(day, 'EEE')}
                  </div>
                  <div className="text-lg">{format(day, 'd')}</div>
                </div>
              ))}

              {/* Meal type rows */}
              {MEAL_TYPES.map((mealType) => (
                <>
                  <div
                    key={mealType}
                    className="p-2 flex items-center gap-1 text-sm font-medium text-muted-foreground capitalize"
                  >
                    <span>{getMealTypeIcon(mealType)}</span>
                    <span className="hidden sm:inline">{mealType}</span>
                  </div>
                  {weekDays.map((day) => {
                    const meals = getMealsForDayAndType(day, mealType);
                    return (
                      <div
                        key={`${day.toISOString()}-${mealType}`}
                        className="p-1 min-h-[60px] rounded-lg bg-muted/30 border border-border/30 hover:border-border/50 transition-colors"
                      >
                        <div className="space-y-1">
                          {meals.map((meal) => (
                            <div
                              key={meal.id}
                              className="group relative p-1.5 rounded bg-card text-xs flex items-center justify-between gap-1"
                            >
                              <span className="truncate font-medium">
                                {meal.saved_meals?.name || meal.custom_meal_name}
                              </span>
                              <button
                                onClick={() => removeMealFromPlan(meal.id)}
                                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                          <Dialog
                            open={
                              addingMeal?.date.toISOString() === day.toISOString() &&
                              addingMeal?.mealType === mealType
                            }
                            onOpenChange={(open) => {
                              if (!open) {
                                setAddingMeal(null);
                                setSelectedMealId('');
                                setCustomMealName('');
                              }
                            }}
                          >
                            <DialogTrigger asChild>
                              <button
                                onClick={() => setAddingMeal({ date: day, mealType })}
                                className="w-full p-1 text-xs text-muted-foreground hover:text-primary hover:bg-primary/5 rounded transition-colors flex items-center justify-center gap-1"
                              >
                                <Plus className="h-3 w-3" />
                                <span className="hidden lg:inline">Add</span>
                              </button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>
                                  Add {mealType} for {format(day, 'EEEE, MMM d')}
                                </DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4 pt-4">
                                <div>
                                  <label className="text-sm font-medium mb-2 block">
                                    Select from saved recipes
                                  </label>
                                  <Select
                                    value={selectedMealId}
                                    onValueChange={(v) => {
                                      setSelectedMealId(v);
                                      setCustomMealName('');
                                    }}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Choose a recipe..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {savedMeals.length === 0 ? (
                                        <div className="p-2 text-sm text-muted-foreground">
                                          No saved recipes yet
                                        </div>
                                      ) : (
                                        savedMeals.map((meal) => (
                                          <SelectItem key={meal.id} value={meal.id}>
                                            {meal.name}
                                          </SelectItem>
                                        ))
                                      )}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="relative">
                                  <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t" />
                                  </div>
                                  <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-background px-2 text-muted-foreground">
                                      Or
                                    </span>
                                  </div>
                                </div>
                                <div>
                                  <label className="text-sm font-medium mb-2 block">
                                    Enter custom meal
                                  </label>
                                  <Input
                                    placeholder="e.g., Leftover pasta"
                                    value={customMealName}
                                    onChange={(e) => {
                                      setCustomMealName(e.target.value);
                                      setSelectedMealId('');
                                    }}
                                  />
                                </div>
                                <Button
                                  onClick={addMealToPlan}
                                  disabled={!selectedMealId && !customMealName.trim()}
                                  className="w-full"
                                >
                                  Add to Plan
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    );
                  })}
                </>
              ))}
            </div>
          </div>
        )}

        {!loading && mealPlans.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border/50">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">This week:</span>
              <Badge variant="secondary">
                {mealPlans.length} meal{mealPlans.length !== 1 ? 's' : ''} planned
              </Badge>
              <Badge variant="outline">
                {mealPlans.filter(p => p.saved_meal_id).length} from recipes
              </Badge>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}