import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FoodItem {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  expiration_date: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const today = new Date();
    const threeDaysFromNow = new Date(today);
    threeDaysFromNow.setDate(today.getDate() + 3);
    
    const oneDayFromNow = new Date(today);
    oneDayFromNow.setDate(today.getDate() + 1);

    console.log('Checking for expiring items...');
    console.log('Today:', today.toISOString().split('T')[0]);
    console.log('3 days from now:', threeDaysFromNow.toISOString().split('T')[0]);

    // Get all non-consumed items expiring within 3 days
    const { data: expiringItems, error: fetchError } = await supabase
      .from('food_inventory')
      .select('id, user_id, name, category, expiration_date')
      .eq('is_consumed', false)
      .lte('expiration_date', threeDaysFromNow.toISOString().split('T')[0])
      .gte('expiration_date', today.toISOString().split('T')[0]);

    if (fetchError) {
      console.error('Error fetching expiring items:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${expiringItems?.length || 0} items expiring soon`);

    if (!expiringItems || expiringItems.length === 0) {
      return new Response(JSON.stringify({ 
        message: 'No expiring items found',
        notificationsCreated: 0 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Group items by user
    const itemsByUser = expiringItems.reduce((acc, item) => {
      if (!acc[item.user_id]) {
        acc[item.user_id] = [];
      }
      acc[item.user_id].push(item);
      return acc;
    }, {} as Record<string, FoodItem[]>);

    const notifications: Array<{
      user_id: string;
      type: string;
      title: string;
      message: string;
      metadata: Record<string, unknown>;
    }> = [];

    // Create notifications for each user
    for (const [userId, items] of Object.entries(itemsByUser)) {
      // Check for existing notifications today to avoid duplicates
      const todayStart = new Date(today);
      todayStart.setHours(0, 0, 0, 0);
      
      const { data: existingNotifications } = await supabase
        .from('notifications')
        .select('metadata')
        .eq('user_id', userId)
        .eq('type', 'expiration_warning')
        .gte('created_at', todayStart.toISOString());

      const existingItemIds = new Set(
        existingNotifications?.flatMap(n => (n.metadata as { item_ids?: string[] })?.item_ids || []) || []
      );

      // Filter out items that already have notifications
      const newItems = items.filter(item => !existingItemIds.has(item.id));
      
      if (newItems.length === 0) continue;

      // Categorize by urgency
      const expiringToday = newItems.filter(item => 
        item.expiration_date === today.toISOString().split('T')[0]
      );
      const expiringTomorrow = newItems.filter(item => 
        item.expiration_date === oneDayFromNow.toISOString().split('T')[0]
      );
      const expiringSoon = newItems.filter(item => 
        item.expiration_date !== today.toISOString().split('T')[0] &&
        item.expiration_date !== oneDayFromNow.toISOString().split('T')[0]
      );

      // Create urgent notification for items expiring today
      if (expiringToday.length > 0) {
        const itemNames = expiringToday.map(i => i.name).slice(0, 3).join(', ');
        const moreCount = expiringToday.length > 3 ? ` and ${expiringToday.length - 3} more` : '';
        
        notifications.push({
          user_id: userId,
          type: 'expiration_warning',
          title: '⚠️ Food expires TODAY!',
          message: `${itemNames}${moreCount} will expire today. Use them now to avoid waste!`,
          metadata: {
            item_ids: expiringToday.map(i => i.id),
            urgency: 'high',
            expiration_date: today.toISOString().split('T')[0],
          },
        });
      }

      // Create notification for items expiring tomorrow
      if (expiringTomorrow.length > 0) {
        const itemNames = expiringTomorrow.map(i => i.name).slice(0, 3).join(', ');
        const moreCount = expiringTomorrow.length > 3 ? ` and ${expiringTomorrow.length - 3} more` : '';
        
        notifications.push({
          user_id: userId,
          type: 'expiration_warning',
          title: 'Food expires tomorrow',
          message: `${itemNames}${moreCount} will expire tomorrow. Plan to use them soon!`,
          metadata: {
            item_ids: expiringTomorrow.map(i => i.id),
            urgency: 'medium',
            expiration_date: oneDayFromNow.toISOString().split('T')[0],
          },
        });
      }

      // Create notification for items expiring in 2-3 days
      if (expiringSoon.length > 0) {
        const itemNames = expiringSoon.map(i => i.name).slice(0, 3).join(', ');
        const moreCount = expiringSoon.length > 3 ? ` and ${expiringSoon.length - 3} more` : '';
        
        notifications.push({
          user_id: userId,
          type: 'expiration_warning',
          title: 'Items expiring soon',
          message: `${itemNames}${moreCount} will expire in the next few days. Consider using them this week.`,
          metadata: {
            item_ids: expiringSoon.map(i => i.id),
            urgency: 'low',
          },
        });
      }
    }

    console.log(`Creating ${notifications.length} notifications`);

    // Insert all notifications
    if (notifications.length > 0) {
      const { error: insertError } = await supabase
        .from('notifications')
        .insert(notifications);

      if (insertError) {
        console.error('Error inserting notifications:', insertError);
        throw insertError;
      }
    }

    return new Response(JSON.stringify({ 
      message: 'Expiration check complete',
      itemsChecked: expiringItems.length,
      notificationsCreated: notifications.length,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in check-expiring-food function:', error);
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
