import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Bell, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { format, subDays, setHours, setMinutes } from 'date-fns';

interface MealReminderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mealPlanId: string;
  mealName: string;
  mealDate: string;
  mealType: string;
}

type ReminderType = 'before_meal' | 'day_before' | 'morning_of';

const REMINDER_OPTIONS: { value: ReminderType; label: string; description: string }[] = [
  {
    value: 'before_meal',
    label: '2 hours before',
    description: 'Get reminded 2 hours before the meal',
  },
  {
    value: 'morning_of',
    label: 'Morning of',
    description: 'Get reminded at 8 AM on the day of the meal',
  },
  {
    value: 'day_before',
    label: 'Day before',
    description: 'Get reminded the evening before at 6 PM',
  },
];

const MEAL_TIMES: Record<string, number> = {
  breakfast: 8,
  lunch: 12,
  dinner: 18,
  snack: 15,
};

export function MealReminderDialog({
  open,
  onOpenChange,
  mealPlanId,
  mealName,
  mealDate,
  mealType,
}: MealReminderDialogProps) {
  const { user } = useAuth();
  const [reminderType, setReminderType] = useState<ReminderType>('morning_of');
  const [saving, setSaving] = useState(false);

  const calculateRemindAt = (type: ReminderType): Date => {
    const mealDateObj = new Date(mealDate);
    const mealHour = MEAL_TIMES[mealType] || 12;

    switch (type) {
      case 'before_meal':
        // 2 hours before meal time
        return setMinutes(setHours(mealDateObj, mealHour - 2), 0);
      case 'morning_of':
        // 8 AM on the day
        return setMinutes(setHours(mealDateObj, 8), 0);
      case 'day_before':
        // 6 PM the day before
        return setMinutes(setHours(subDays(mealDateObj, 1), 18), 0);
      default:
        return setMinutes(setHours(mealDateObj, 8), 0);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const remindAt = calculateRemindAt(reminderType);

      // Check if reminder is in the past
      if (remindAt < new Date()) {
        toast.error('Cannot set a reminder in the past');
        setSaving(false);
        return;
      }

      // Check for existing reminder
      const { data: existing } = await supabase
        .from('meal_prep_reminders')
        .select('id')
        .eq('meal_plan_id', mealPlanId)
        .eq('user_id', user.id)
        .single();

      if (existing) {
        // Update existing reminder
        const { error } = await supabase
          .from('meal_prep_reminders')
          .update({
            remind_at: remindAt.toISOString(),
            reminder_type: reminderType,
            is_sent: false,
          })
          .eq('id', existing.id);

        if (error) throw error;
        toast.success('Reminder updated');
      } else {
        // Create new reminder
        const { error } = await supabase.from('meal_prep_reminders').insert({
          user_id: user.id,
          meal_plan_id: mealPlanId,
          remind_at: remindAt.toISOString(),
          reminder_type: reminderType,
        });

        if (error) throw error;
        toast.success('Reminder set');
      }

      onOpenChange(false);
    } catch (err) {
      console.error('Error saving reminder:', err);
      toast.error('Failed to set reminder');
    } finally {
      setSaving(false);
    }
  };

  const formattedDate = format(new Date(mealDate), 'EEEE, MMMM d');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            Set Meal Prep Reminder
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="font-medium text-foreground">{mealName}</p>
            <p className="text-sm text-muted-foreground">
              {mealType.charAt(0).toUpperCase() + mealType.slice(1)} on {formattedDate}
            </p>
          </div>

          <div className="space-y-3">
            <Label>When should we remind you?</Label>
            <RadioGroup
              value={reminderType}
              onValueChange={(v) => setReminderType(v as ReminderType)}
              className="space-y-2"
            >
              {REMINDER_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    reminderType === option.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-border/80'
                  }`}
                >
                  <RadioGroupItem value={option.value} className="mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">{option.label}</p>
                    <p className="text-sm text-muted-foreground">{option.description}</p>
                  </div>
                </label>
              ))}
            </RadioGroup>
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} className="flex-1 gap-2">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
              Set Reminder
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}