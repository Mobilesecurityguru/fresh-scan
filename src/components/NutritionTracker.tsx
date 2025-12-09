import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Apple, Flame, Beef, Wheat, Droplet, Plus, Loader2, Target, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface NutritionLog {
  id: string;
  food_name: string;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  logged_at: string;
}

interface NutritionGoals {
  daily_calories: number;
  daily_protein: number;
  daily_carbs: number;
  daily_fat: number;
}

interface InventoryItem {
  id: string;
  name: string;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
}

interface NutritionTrackerProps {
  inventoryItems: InventoryItem[];
}

const defaultGoals: NutritionGoals = {
  daily_calories: 2000,
  daily_protein: 50,
  daily_carbs: 250,
  daily_fat: 65,
};

export function NutritionTracker({ inventoryItems }: NutritionTrackerProps) {
  const { user } = useAuth();
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [goals, setGoals] = useState<NutritionGoals>(defaultGoals);
  const [loading, setLoading] = useState(true);
  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [selectedFood, setSelectedFood] = useState('');
  const [servings, setServings] = useState('1');
  const [logging, setLogging] = useState(false);
  const [estimating, setEstimating] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [logsRes, goalsRes] = await Promise.all([
      supabase
        .from('nutrition_logs')
        .select('*')
        .gte('logged_at', today.toISOString())
        .order('logged_at', { ascending: false }),
      supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle()
    ]);

    if (logsRes.data) {
      setLogs(logsRes.data.map(log => ({
        ...log,
        servings: Number(log.servings),
        protein: Number(log.protein),
        carbs: Number(log.carbs),
        fat: Number(log.fat),
      })));
    }

    if (goalsRes.data) {
      setGoals({
        daily_calories: goalsRes.data.daily_calories,
        daily_protein: Number(goalsRes.data.daily_protein),
        daily_carbs: Number(goalsRes.data.daily_carbs),
        daily_fat: Number(goalsRes.data.daily_fat),
      });
    }

    setLoading(false);
  };

  const logMeal = async () => {
    if (!user || !selectedFood) return;

    const item = inventoryItems.find(i => i.id === selectedFood);
    if (!item) return;

    // If no nutrition data, estimate it first
    if (!item.calories) {
      setEstimating(true);
      try {
        const { data, error } = await supabase.functions.invoke('estimate-nutrition', {
          body: { foodName: item.name }
        });

        if (error) throw error;
        if (data.error) throw new Error(data.error);

        // Update the inventory item with nutrition data
        await supabase
          .from('food_inventory')
          .update({
            calories: data.nutrition.calories,
            protein: data.nutrition.protein,
            carbs: data.nutrition.carbs,
            fat: data.nutrition.fat,
            serving_size: data.nutrition.serving_size
          })
          .eq('id', item.id);

        item.calories = data.nutrition.calories;
        item.protein = data.nutrition.protein;
        item.carbs = data.nutrition.carbs;
        item.fat = data.nutrition.fat;
      } catch (err) {
        console.error('Error estimating nutrition:', err);
        toast.error('Failed to estimate nutrition');
        setEstimating(false);
        return;
      }
      setEstimating(false);
    }

    setLogging(true);
    try {
      const servingsNum = parseFloat(servings) || 1;
      const { error } = await supabase.from('nutrition_logs').insert({
        user_id: user.id,
        food_item_id: item.id,
        food_name: item.name,
        servings: servingsNum,
        calories: Math.round((item.calories || 0) * servingsNum),
        protein: (item.protein || 0) * servingsNum,
        carbs: (item.carbs || 0) * servingsNum,
        fat: (item.fat || 0) * servingsNum,
      });

      if (error) throw error;

      toast.success('Meal logged!');
      setLogDialogOpen(false);
      setSelectedFood('');
      setServings('1');
      fetchData();
    } catch (err) {
      console.error('Error logging meal:', err);
      toast.error('Failed to log meal');
    } finally {
      setLogging(false);
    }
  };

  // Calculate totals
  const totals = logs.reduce(
    (acc, log) => ({
      calories: acc.calories + log.calories,
      protein: acc.protein + log.protein,
      carbs: acc.carbs + log.carbs,
      fat: acc.fat + log.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const getProgress = (current: number, goal: number) => Math.min((current / goal) * 100, 100);
  const getProgressColor = (percent: number) => {
    if (percent >= 100) return 'bg-destructive';
    if (percent >= 80) return 'bg-warning';
    return 'bg-primary';
  };

  if (loading) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Apple className="h-5 w-5 text-primary" />
            Nutrition Tracker
          </CardTitle>
          <Dialog open={logDialogOpen} onOpenChange={setLogDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                Log Meal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log a Meal</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Select food from inventory</Label>
                  <select
                    value={selectedFood}
                    onChange={(e) => setSelectedFood(e.target.value)}
                    className="w-full p-2 border rounded-md bg-background"
                  >
                    <option value="">Choose an item...</option>
                    {inventoryItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} {item.calories ? `(${item.calories} cal)` : '(AI will estimate)'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Servings</Label>
                  <Input
                    type="number"
                    value={servings}
                    onChange={(e) => setServings(e.target.value)}
                    min="0.25"
                    step="0.25"
                  />
                </div>
                <Button
                  onClick={logMeal}
                  disabled={!selectedFood || logging || estimating}
                  className="w-full"
                >
                  {estimating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Estimating nutrition...
                    </>
                  ) : logging ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Logging...
                    </>
                  ) : (
                    'Log Meal'
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="today" className="w-full">
          <TabsList className="w-full">
            <TabsTrigger value="today" className="flex-1">
              <TrendingUp className="h-4 w-4 mr-2" />
              Today
            </TabsTrigger>
            <TabsTrigger value="goals" className="flex-1">
              <Target className="h-4 w-4 mr-2" />
              Goals
            </TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="mt-4 space-y-4">
            {/* Calorie Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  <span className="text-sm font-medium">Calories</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {totals.calories} / {goals.daily_calories} kcal
                </span>
              </div>
              <Progress 
                value={getProgress(totals.calories, goals.daily_calories)} 
                className={`h-2 ${getProgressColor(getProgress(totals.calories, goals.daily_calories))}`}
              />
            </div>

            {/* Macros Grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <div className="flex items-center gap-1 mb-1">
                  <Beef className="h-3 w-3 text-blue-500" />
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400">Protein</span>
                </div>
                <p className="text-lg font-bold text-foreground">{totals.protein.toFixed(1)}g</p>
                <p className="text-xs text-muted-foreground">/ {goals.daily_protein}g</p>
              </div>

              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-center gap-1 mb-1">
                  <Wheat className="h-3 w-3 text-amber-500" />
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">Carbs</span>
                </div>
                <p className="text-lg font-bold text-foreground">{totals.carbs.toFixed(1)}g</p>
                <p className="text-xs text-muted-foreground">/ {goals.daily_carbs}g</p>
              </div>

              <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                <div className="flex items-center gap-1 mb-1">
                  <Droplet className="h-3 w-3 text-purple-500" />
                  <span className="text-xs font-medium text-purple-600 dark:text-purple-400">Fat</span>
                </div>
                <p className="text-lg font-bold text-foreground">{totals.fat.toFixed(1)}g</p>
                <p className="text-xs text-muted-foreground">/ {goals.daily_fat}g</p>
              </div>
            </div>

            {/* Recent Logs */}
            {logs.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Today's meals</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {logs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/30"
                    >
                      <div>
                        <p className="text-sm font-medium">{log.food_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {log.servings} serving{log.servings !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <Badge variant="secondary">{log.calories} cal</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {logs.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">
                <Apple className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>No meals logged today</p>
                <p className="text-sm">Log your first meal to track nutrition</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="goals" className="mt-4 space-y-4">
            <p className="text-sm text-muted-foreground">
              Your daily nutrition goals. Customize these based on your dietary needs.
            </p>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  <span>Calories</span>
                </div>
                <span className="font-medium">{goals.daily_calories} kcal</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <Beef className="h-4 w-4 text-blue-500" />
                  <span>Protein</span>
                </div>
                <span className="font-medium">{goals.daily_protein}g</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <Wheat className="h-4 w-4 text-amber-500" />
                  <span>Carbs</span>
                </div>
                <span className="font-medium">{goals.daily_carbs}g</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <Droplet className="h-4 w-4 text-purple-500" />
                  <span>Fat</span>
                </div>
                <span className="font-medium">{goals.daily_fat}g</span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
