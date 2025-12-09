import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, Sparkles } from 'lucide-react';

interface EditNutritionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mealId: string;
  mealName: string;
  initialValues: {
    calories: number | null;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
  };
  onSuccess: () => void;
}

export function EditNutritionDialog({
  open,
  onOpenChange,
  mealId,
  mealName,
  initialValues,
  onSuccess,
}: EditNutritionDialogProps) {
  const [calories, setCalories] = useState(initialValues.calories?.toString() || '');
  const [protein, setProtein] = useState(initialValues.protein?.toString() || '');
  const [carbs, setCarbs] = useState(initialValues.carbs?.toString() || '');
  const [fat, setFat] = useState(initialValues.fat?.toString() || '');
  const [saving, setSaving] = useState(false);
  const [estimating, setEstimating] = useState(false);

  useEffect(() => {
    setCalories(initialValues.calories?.toString() || '');
    setProtein(initialValues.protein?.toString() || '');
    setCarbs(initialValues.carbs?.toString() || '');
    setFat(initialValues.fat?.toString() || '');
  }, [initialValues, open]);

  const handleEstimate = async () => {
    setEstimating(true);
    try {
      const { data, error } = await supabase.functions.invoke('estimate-nutrition', {
        body: { foodName: mealName, quantity: 1, unit: 'serving' },
      });

      if (error) throw error;

      if (data?.nutrition) {
        setCalories(data.nutrition.calories?.toString() || '');
        setProtein(data.nutrition.protein?.toString() || '');
        setCarbs(data.nutrition.carbs?.toString() || '');
        setFat(data.nutrition.fat?.toString() || '');
        toast.success('Nutrition data estimated');
      }
    } catch (err) {
      console.error('Error estimating nutrition:', err);
      toast.error('Failed to estimate nutrition');
    } finally {
      setEstimating(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('saved_meals')
        .update({
          calories: calories ? parseInt(calories) : null,
          protein: protein ? parseFloat(protein) : null,
          carbs: carbs ? parseFloat(carbs) : null,
          fat: fat ? parseFloat(fat) : null,
        })
        .eq('id', mealId);

      if (error) throw error;

      toast.success('Nutrition info updated');
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      console.error('Error updating nutrition:', err);
      toast.error('Failed to update nutrition info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Nutrition for {mealName}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Button
            variant="outline"
            onClick={handleEstimate}
            disabled={estimating}
            className="w-full"
          >
            {estimating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            Estimate with AI
          </Button>
          <div className="grid gap-2">
            <Label htmlFor="calories">Calories</Label>
            <Input
              id="calories"
              type="number"
              placeholder="e.g., 450"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="protein" className="text-blue-600 dark:text-blue-400">
                Protein (g)
              </Label>
              <Input
                id="protein"
                type="number"
                step="0.1"
                placeholder="25"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="carbs" className="text-amber-600 dark:text-amber-400">
                Carbs (g)
              </Label>
              <Input
                id="carbs"
                type="number"
                step="0.1"
                placeholder="40"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="fat" className="text-rose-600 dark:text-rose-400">
                Fat (g)
              </Label>
              <Input
                id="fat"
                type="number"
                step="0.1"
                placeholder="15"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}