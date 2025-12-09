import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.0";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  userId: string;
  type: 'expiration' | 'meal_reminder';
  items?: { name: string; expiresIn: string }[];
  mealSuggestions?: { name: string; cookTime: string }[];
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { userId, type, items, mealSuggestions }: EmailRequest = await req.json();

    // Get user email from auth
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(userId);
    
    if (userError || !userData?.user?.email) {
      console.error('Error getting user email:', userError);
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userEmail = userData.user.email;
    let subject = '';
    let html = '';

    if (type === 'expiration' && items && items.length > 0) {
      subject = `🍎 ${items.length} item${items.length > 1 ? 's' : ''} expiring soon - FreshTrack`;
      
      const itemsList = items.map(item => 
        `<li style="padding: 8px 0; border-bottom: 1px solid #eee;">
          <strong>${item.name}</strong> - expires ${item.expiresIn}
        </li>`
      ).join('');

      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
          <div style="background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🥗 FreshTrack Alert</h1>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">Food items expiring soon!</h2>
            <p style="color: #666; line-height: 1.6;">
              The following items in your inventory need attention to avoid waste:
            </p>
            <ul style="list-style: none; padding: 0; margin: 20px 0;">
              ${itemsList}
            </ul>
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
              <strong style="color: #92400e;">💡 Tip:</strong>
              <span style="color: #78350f;"> Check the app for AI-powered meal suggestions using these ingredients!</span>
            </div>
            <a href="${supabaseUrl.replace('.supabase.co', '.lovable.app')}/inventory" 
               style="display: inline-block; background: #22c55e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 10px;">
              View Inventory
            </a>
          </div>
          <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
            You're receiving this because you have expiring items in your FreshTrack inventory.
          </p>
        </body>
        </html>
      `;
    } else if (type === 'meal_reminder' && mealSuggestions && mealSuggestions.length > 0) {
      subject = `🍳 Your daily meal ideas - FreshTrack`;

      const mealsList = mealSuggestions.map(meal => 
        `<li style="padding: 12px 0; border-bottom: 1px solid #eee;">
          <strong style="color: #333;">${meal.name}</strong>
          <br><span style="color: #888; font-size: 14px;">⏱️ ${meal.cookTime}</span>
        </li>`
      ).join('');

      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
          <div style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🍳 Daily Meal Ideas</h1>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">Today's meal suggestions</h2>
            <p style="color: #666; line-height: 1.6;">
              Based on your saved recipes, here are some ideas for today:
            </p>
            <ul style="list-style: none; padding: 0; margin: 20px 0;">
              ${mealsList}
            </ul>
            <a href="${supabaseUrl.replace('.supabase.co', '.lovable.app')}/inventory" 
               style="display: inline-block; background: #8b5cf6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 10px;">
              View All Recipes
            </a>
          </div>
          <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
            You're receiving this because you have saved meals in FreshTrack.
          </p>
        </body>
        </html>
      `;
    } else {
      return new Response(JSON.stringify({ error: 'Invalid request' }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Sending ${type} email to ${userEmail}`);

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "FreshTrack <onboarding@resend.dev>",
        to: [userEmail],
        subject,
        html,
      }),
    });

    const responseData = await emailResponse.json();
    
    if (!emailResponse.ok) {
      console.error("Resend API error:", responseData);
      throw new Error(responseData.message || 'Failed to send email');
    }

    console.log("Email sent successfully:", responseData);

    return new Response(JSON.stringify({ success: true, emailResponse: responseData }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in send-notification-email:", error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
