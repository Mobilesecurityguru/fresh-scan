import { useState, useEffect, DragEvent } from 'react';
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
import { Calendar, ChevronLeft, ChevronRight, Plus, X, ShoppingCart, Loader2, GripVertical, Copy, Clipboard, Bell, Pencil } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { MealReminderDialog } from './MealReminderDialog';
import { EditNutritionDialog } from './EditNutritionDialog';

interface SavedMeal {
  id: string;
  name: string;
  ingredients: string[];
  cook_time: string | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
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
  const [draggedMeal, setDraggedMeal] = useState<MealPlan | null>(null);
  const [dropTarget, setDropTarget] = useState<{ date: string; mealType: string } | null>(null);
  const [copiedMeal, setCopiedMeal] = useState<{ saved_meal_id: string | null; custom_meal_name: string | null; name: string } | null>(null);
  const [reminderMeal, setReminderMeal] = useState<MealPlan | null>(null);
  const [editNutritionMeal, setEditNutritionMeal] = useState<MealPlan | null>(null);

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

  const moveMeal = async (mealId: string, newDate: string, newMealType: string) => {
    try {
      const { error } = await supabase
        .from('meal_plans')
        .update({ date: newDate, meal_type: newMealType })
        .eq('id', mealId);

      if (error) throw error;
      
      toast.success('Meal moved');
      fetchMealPlans();
    } catch (err) {
      console.error('Error moving meal:', err);
      toast.error('Failed to move meal');
    }
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, meal: MealPlan) => {
    setDraggedMeal(meal);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', meal.id);
    // Add a slight delay to show the dragging state
    setTimeout(() => {
      (e.target as HTMLElement).style.opacity = '0.5';
    }, 0);
  };

  const handleDragEnd = (e: DragEvent<HTMLDivElement>) => {
    (e.target as HTMLElement).style.opacity = '1';
    setDraggedMeal(null);
    setDropTarget(null);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, date: string, mealType: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget({ date, mealType });
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, date: string, mealType: string) => {
    e.preventDefault();
    setDropTarget(null);
    
    if (draggedMeal && (draggedMeal.date !== date || draggedMeal.meal_type !== mealType)) {
      moveMeal(draggedMeal.id, date, mealType);
    }
    setDraggedMeal(null);
  };

  const copyMeal = (meal: MealPlan) => {
    setCopiedMeal({
      saved_meal_id: meal.saved_meal_id,
      custom_meal_name: meal.custom_meal_name,
      name: meal.saved_meals?.name || meal.custom_meal_name || 'Meal'
    });
    toast.success(`Copied "${meal.saved_meals?.name || meal.custom_meal_name}" - click any slot to paste`);
  };

  const pasteMeal = async (date: string, mealType: string) => {
    if (!user || !copiedMeal) return;

    try {
      const { error } = await supabase.from('meal_plans').insert({
        user_id: user.id,
        date,
        meal_type: mealType,
        saved_meal_id: copiedMeal.saved_meal_id,
        custom_meal_name: copiedMeal.custom_meal_name
      });

      if (error) throw error;

      toast.success(`Pasted "${copiedMeal.name}"`);
      fetchMealPlans();
    } catch (err) {
      console.error('Error pasting meal:', err);
      toast.error('Failed to paste meal');
    }
  };

  const clearCopiedMeal = () => {
    setCopiedMeal(null);
  };

  const generateShoppingList = async () => {
    if (!user) return;

    setGeneratingList(true);
    try {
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

      const inventoryNames = inventoryItems.map(item => item.name.toLowerCase().trim());

      const missingIngredients = allIngredients.filter(
        ({ ingredient }) => !inventoryNames.some(inv => 
          inv.includes(ingredient) || ingredient.includes(inv)
        )
      );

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

  const isDropTargetActive = (date: string, mealType: string) => {
    return dropTarget?.date === date && dropTarget?.mealType === mealType;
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
            {copiedMeal && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm animate-fade-in">
                <Clipboard className="h-3.5 w-3.5" />
                <span className="font-medium truncate max-w-[120px]">{copiedMeal.name}</span>
                <button
                  onClick={clearCopiedMeal}
                  className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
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
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const meals = getMealsForDayAndType(day, mealType);
                    const isActive = isDropTargetActive(dateStr, mealType);
                    
                    return (
                      <div
                        key={`${day.toISOString()}-${mealType}`}
                        className={`p-1 min-h-[60px] rounded-lg border transition-all duration-200 ${
                          isActive
                            ? 'bg-primary/20 border-primary border-dashed scale-[1.02]'
                            : 'bg-muted/30 border-border/30 hover:border-border/50'
                        }`}
                        onDragOver={(e) => handleDragOver(e, dateStr, mealType)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, dateStr, mealType)}
                      >
                        <div className="space-y-1">
                          {meals.map((meal) => (
                            <div
                              key={meal.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, meal)}
                              onDragEnd={handleDragEnd}
                              className={`group relative p-1.5 rounded bg-card text-xs flex items-center gap-1 cursor-grab active:cursor-grabbing transition-all duration-200 ${
                                draggedMeal?.id === meal.id ? 'opacity-50 scale-95' : 'hover:shadow-md'
                              }`}
                            >
                              <GripVertical className="h-3 w-3 text-muted-foreground/50 flex-shrink-0" />
                              <span className="truncate font-medium flex-1">
                                {meal.saved_meals?.name || meal.custom_meal_name}
                              </span>
                              <div className="flex items-center gap-0.5">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyMeal(meal);
                                  }}
                                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-opacity flex-shrink-0 p-0.5"
                                  title="Copy meal"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                                {meal.saved_meals && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditNutritionMeal(meal);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-opacity flex-shrink-0 p-0.5"
                                    title="Edit nutrition"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                )}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setReminderMeal(meal);
                                  }}
                                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-opacity flex-shrink-0 p-0.5"
                                  title="Set reminder"
                                >
                                  <Bell className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => removeMealFromPlan(meal.id)}
                                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity flex-shrink-0 p-0.5"
                                  title="Remove meal"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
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
                                onClick={() => {
                                  if (copiedMeal) {
                                    pasteMeal(dateStr, mealType);
                                  } else {
                                    setAddingMeal({ date: day, mealType });
                                  }
                                }}
                                className={`w-full p-1 text-xs rounded transition-colors flex items-center justify-center gap-1 ${
                                  copiedMeal
                                    ? 'text-primary hover:bg-primary/10 border border-dashed border-primary/50'
                                    : 'text-muted-foreground hover:text-primary hover:bg-primary/5'
                                }`}
                              >
                                {copiedMeal ? (
                                  <>
                                    <Clipboard className="h-3 w-3" />
                                    <span className="hidden lg:inline">Paste</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3 w-3" />
                                    <span className="hidden lg:inline">Add</span>
                                  </>
                                )}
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
          <div className="mt-4 pt-4 border-t border-border/50 space-y-3">
            {/* Nutrition Summary */}
            {(() => {
              const nutritionTotals = mealPlans.reduce(
                (acc, plan) => {
                  if (plan.saved_meals) {
                    acc.calories += plan.saved_meals.calories || 0;
                    acc.protein += plan.saved_meals.protein || 0;
                    acc.carbs += plan.saved_meals.carbs || 0;
                    acc.fat += plan.saved_meals.fat || 0;
                    if (plan.saved_meals.calories) acc.mealsWithData++;
                  }
                  return acc;
                },
                { calories: 0, protein: 0, carbs: 0, fat: 0, mealsWithData: 0 }
              );

              return nutritionTotals.mealsWithData > 0 ? (
                <div className="p-3 rounded-lg bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-foreground">Weekly Nutrition</span>
                    <Badge variant="outline" className="text-xs">
                      {nutritionTotals.mealsWithData} meals with data
                    </Badge>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    <div className="text-center">
                      <p className="text-lg font-bold text-foreground">{Math.round(nutritionTotals.calories)}</p>
                      <p className="text-xs text-muted-foreground">Calories</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-blue-600 dark:text-blue-400">{Math.round(nutritionTotals.protein)}g</p>
                      <p className="text-xs text-muted-foreground">Protein</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{Math.round(nutritionTotals.carbs)}g</p>
                      <p className="text-xs text-muted-foreground">Carbs</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{Math.round(nutritionTotals.fat)}g</p>
                      <p className="text-xs text-muted-foreground">Fat</p>
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">This week:</span>
              <Badge variant="secondary">
                {mealPlans.length} meal{mealPlans.length !== 1 ? 's' : ''} planned
              </Badge>
              <Badge variant="outline">
                {mealPlans.filter(p => p.saved_meal_id).length} from recipes
              </Badge>
              <span className="text-xs text-muted-foreground ml-2">
                💡 Drag to move, click <Copy className="h-3 w-3 inline" /> to copy
              </span>
            </div>
          </div>
        )}
      </CardContent>

      {/* Meal Reminder Dialog */}
      {reminderMeal && (
        <MealReminderDialog
          open={!!reminderMeal}
          onOpenChange={(open) => !open && setReminderMeal(null)}
          mealPlanId={reminderMeal.id}
          mealName={reminderMeal.saved_meals?.name || reminderMeal.custom_meal_name || 'Meal'}
          mealDate={reminderMeal.date}
          mealType={reminderMeal.meal_type}
        />
      )}

      {/* Edit Nutrition Dialog */}
      {editNutritionMeal && editNutritionMeal.saved_meals && (
        <EditNutritionDialog
          open={!!editNutritionMeal}
          onOpenChange={(open) => !open && setEditNutritionMeal(null)}
          mealId={editNutritionMeal.saved_meals.id}
          mealName={editNutritionMeal.saved_meals.name}
          initialValues={{
            calories: editNutritionMeal.saved_meals.calories ?? null,
            protein: editNutritionMeal.saved_meals.protein ?? null,
            carbs: editNutritionMeal.saved_meals.carbs ?? null,
            fat: editNutritionMeal.saved_meals.fat ?? null,
          }}
          onSuccess={fetchMealPlans}
        />
      )}
    </Card>
  );
}