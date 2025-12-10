import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Validate cron secret to prevent unauthorized access
  const cronSecret = Deno.env.get('CRON_SECRET');
  const providedSecret = req.headers.get('x-cron-secret');

  if (!cronSecret || providedSecret !== cronSecret) {
    console.log('Unauthorized cron request attempt');
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    
    console.log('Checking for meal prep reminders...');
    console.log('Current time:', now.toISOString());

    // Get all unsent reminders that are due
    const { data: dueReminders, error: fetchError } = await supabase
      .from('meal_prep_reminders')
      .select(`
        *,
        meal_plans (
          id,
          date,
          meal_type,
          custom_meal_name,
          saved_meals (
            name
          )
        )
      `)
      .eq('is_sent', false)
      .lte('remind_at', now.toISOString());

    if (fetchError) {
      console.error('Error fetching reminders:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${dueReminders?.length || 0} due reminders`);

    if (!dueReminders || dueReminders.length === 0) {
      return new Response(JSON.stringify({ 
        message: 'No due reminders found',
        notificationsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const notifications: Array<{
      user_id: string;
      type: string;
      title: string;
      message: string;
      metadata: Record<string, unknown>;
    }> = [];

    const reminderIdsToUpdate: string[] = [];

    for (const reminder of dueReminders) {
      const mealPlan = reminder.meal_plans;
      if (!mealPlan) continue;

      const mealName = mealPlan.saved_meals?.name || mealPlan.custom_meal_name || 'Planned meal';
      const mealDate = new Date(mealPlan.date);
      const formattedDate = mealDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        month: 'short', 
        day: 'numeric' 
      });

      let title = '';
      let message = '';

      switch (reminder.reminder_type) {
        case 'day_before':
          title = '📅 Meal prep reminder for tomorrow';
          message = `Don't forget: ${mealName} is planned for ${mealPlan.meal_type} tomorrow (${formattedDate}). Start prepping!`;
          break;
        case 'morning_of':
          title = '🍳 Time to prep today\'s meal!';
          message = `${mealName} is planned for ${mealPlan.meal_type} today. Start preparing!`;
          break;
        case 'before_meal':
        default:
          title = '⏰ Meal prep reminder';
          message = `Time to start preparing ${mealName} for ${mealPlan.meal_type}!`;
          break;
      }

      notifications.push({
        user_id: reminder.user_id,
        type: 'meal_suggestion',
        title,
        message,
        metadata: {
          meal_plan_id: mealPlan.id,
          meal_name: mealName,
          meal_type: mealPlan.meal_type,
          meal_date: mealPlan.date,
          reminder_type: reminder.reminder_type,
        },
      });

      reminderIdsToUpdate.push(reminder.id);
    }

    console.log(`Creating ${notifications.length} notifications`);

    if (notifications.length > 0) {
      const { error: insertError } = await supabase
        .from('notifications')
        .insert(notifications);

      if (insertError) {
        console.error('Error inserting notifications:', insertError);
        throw insertError;
      }

      // Mark reminders as sent
      const { error: updateError } = await supabase
        .from('meal_prep_reminders')
        .update({ is_sent: true })
        .in('id', reminderIdsToUpdate);

      if (updateError) {
        console.error('Error updating reminders:', updateError);
      }
    }

    return new Response(JSON.stringify({ 
      message: 'Meal reminder check complete',
      remindersProcessed: dueReminders.length,
      notificationsCreated: notifications.length,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in check-meal-reminders function:', error);
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});