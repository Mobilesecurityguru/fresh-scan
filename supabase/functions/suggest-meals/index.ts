import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const FREE_DAILY_AI_LIMIT = 3;

async function checkPremiumAndUsage(authHeader: string | null): Promise<{ allowed: boolean; isPremium: boolean; userId: string | null; error?: string }> {
  if (!authHeader) {
    return { allowed: false, isPremium: false, userId: null, error: 'Authentication required' };
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Get user from auth header
  const token = authHeader.replace('Bearer ', '');
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { allowed: false, isPremium: false, userId: null, error: 'Invalid authentication' };
  }

  // Check subscription status
  const { data: subscription } = await supabase
    .from('user_subscriptions')
    .select('is_premium')
    .eq('user_id', user.id)
    .single();

  if (subscription?.is_premium) {
    return { allowed: true, isPremium: true, userId: user.id };
  }

  // Check daily usage for free users
  const today = new Date().toISOString().split('T')[0];
  const { data: usage } = await supabase
    .from('daily_usage')
    .select('ai_feature_count')
    .eq('user_id', user.id)
    .eq('usage_date', today)
    .single();

  const count = usage?.ai_feature_count ?? 0;
  if (count >= FREE_DAILY_AI_LIMIT) {
    return { allowed: false, isPremium: false, userId: user.id, error: `Daily AI limit reached (${FREE_DAILY_AI_LIMIT}). Upgrade to premium for unlimited access.` };
  }

  return { allowed: true, isPremium: false, userId: user.id };
}

async function incrementUsage(userId: string): Promise<void> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const today = new Date().toISOString().split('T')[0];
  
  const { data: existing } = await supabase
    .from('daily_usage')
    .select('id, ai_feature_count')
    .eq('user_id', userId)
    .eq('usage_date', today)
    .single();

  if (existing) {
    await supabase
      .from('daily_usage')
      .update({ ai_feature_count: existing.ai_feature_count + 1 })
      .eq('id', existing.id);
  } else {
    await supabase
      .from('daily_usage')
      .insert({ user_id: userId, usage_date: today, ai_feature_count: 1 });
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Check premium status and usage limits
    const authHeader = req.headers.get('authorization');
    const { allowed, isPremium, userId, error } = await checkPremiumAndUsage(authHeader);
    
    if (!allowed) {
      return new Response(
        JSON.stringify({ error: error || 'Access denied' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { expiringItems } = await req.json();
    
    if (!expiringItems || expiringItems.length === 0) {
      return new Response(
        JSON.stringify({ suggestions: [], message: "No expiring items provided" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const ingredientsList = expiringItems.map((item: { name: string; daysUntilExpiry: number; quantity: number; unit: string }) => 
      `${item.name} (${item.quantity} ${item.unit}, expires in ${item.daysUntilExpiry} days)`
    ).join(', ');

    const prompt = `You are a helpful chef assistant. Based on these ingredients that are about to expire, suggest 3-5 practical meal ideas that would use them up effectively.

Expiring ingredients: ${ingredientsList}

For each meal suggestion, provide:
1. A creative but practical name
2. A brief description (1-2 sentences)
3. List of ingredients needed (from the expiring items + common pantry staples)
4. Estimated cook time
5. Urgency level based on how soon the main ingredients expire (use-today, use-soon, or anytime)

Respond with a JSON object in this exact format:
{
  "suggestions": [
    {
      "name": "Meal Name",
      "description": "Brief description of the dish",
      "ingredients": ["ingredient1", "ingredient2"],
      "cookTime": "30 minutes",
      "urgency": "use-today"
    }
  ]
}

Focus on simple, practical recipes that most home cooks can make. Prioritize using items that expire soonest.`;

    console.log('Generating meal suggestions for:', ingredientsList);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'user', content: prompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add funds.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    console.log('AI response:', content);

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from AI response');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    
    // Add unique IDs to suggestions
    const suggestionsWithIds = parsed.suggestions.map((s: any, index: number) => ({
      ...s,
      id: `meal-${Date.now()}-${index}`
    }));

    // Increment usage for free users after successful AI call
    if (!isPremium && userId) {
      await incrementUsage(userId);
    }

    return new Response(
      JSON.stringify({ suggestions: suggestionsWithIds }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in suggest-meals function:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate meal suggestions';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
