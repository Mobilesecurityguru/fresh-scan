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

  const token = authHeader.replace('Bearer ', '');
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { allowed: false, isPremium: false, userId: null, error: 'Invalid authentication' };
  }

  const { data: subscription } = await supabase
    .from('user_subscriptions')
    .select('is_premium')
    .eq('user_id', user.id)
    .single();

  if (subscription?.is_premium) {
    return { allowed: true, isPremium: true, userId: user.id };
  }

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
    const authHeader = req.headers.get('authorization');
    const { allowed, isPremium, userId, error } = await checkPremiumAndUsage(authHeader);
    
    if (!allowed) {
      return new Response(
        JSON.stringify({ error: error || 'Access denied' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { foodName, quantity, unit } = await req.json();

    if (!foodName) {
      return new Response(
        JSON.stringify({ error: 'Food name is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const prompt = `Estimate the nutritional information for: "${foodName}" (${quantity || 1} ${unit || 'serving'}).

Provide realistic estimates based on typical nutritional values. Return a JSON object with this exact format:
{
  "calories": <number in kcal>,
  "protein": <number in grams>,
  "carbs": <number in grams>,
  "fat": <number in grams>,
  "fiber": <number in grams>,
  "serving_size": "<description like '1 medium apple' or '100g'>"
}

Only return the JSON object, no other text. Use realistic values for the specified food item.`;

    console.log('Estimating nutrition for:', foodName);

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
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    console.log('AI response:', content);

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from AI response');
    }

    const nutrition = JSON.parse(jsonMatch[0]);

    if (!isPremium && userId) {
      await incrementUsage(userId);
    }

    return new Response(
      JSON.stringify({ nutrition }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in estimate-nutrition function:', error);
    const message = error instanceof Error ? error.message : 'Failed to estimate nutrition';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
