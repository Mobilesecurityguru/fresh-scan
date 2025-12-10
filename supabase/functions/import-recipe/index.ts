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

    const { url } = await req.json();
    
    if (!url) {
      return new Response(
        JSON.stringify({ error: 'URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Fetching recipe from URL:', url);

    const pageResponse = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RecipeBot/1.0)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      }
    });

    if (!pageResponse.ok) {
      throw new Error(`Failed to fetch recipe page: ${pageResponse.status}`);
    }

    const htmlContent = await pageResponse.text();
    const truncatedContent = htmlContent.slice(0, 50000);

    console.log('Fetched page content, sending to AI for parsing...');

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are a recipe parser. Extract recipe information from HTML content and return it as JSON.
            
Extract the following fields:
- name: The recipe title
- description: A brief description (1-2 sentences)
- ingredients: Array of ingredient strings with quantities (e.g., "2 cups flour", "1 lb chicken breast")
- instructions: Array of step-by-step cooking instructions
- cookTime: Total cooking/prep time as a string (e.g., "30 minutes", "1 hour 15 minutes")
- servings: Number of servings as a string (e.g., "4 servings", "6-8 servings")
- sourceUrl: The original URL

Return ONLY valid JSON, no markdown or explanation.`
          },
          {
            role: 'user',
            content: `Parse this recipe page HTML and extract the recipe details:\n\nURL: ${url}\n\nHTML Content:\n${truncatedContent}`
          }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "parse_recipe",
              description: "Parse and return structured recipe data from a webpage",
              parameters: {
                type: "object",
                properties: {
                  name: { type: "string", description: "Recipe title" },
                  description: { type: "string", description: "Brief recipe description" },
                  ingredients: { 
                    type: "array", 
                    items: { type: "string" },
                    description: "List of ingredients with quantities"
                  },
                  instructions: { 
                    type: "array", 
                    items: { type: "string" },
                    description: "Step-by-step cooking instructions"
                  },
                  cookTime: { type: "string", description: "Total cook/prep time" },
                  servings: { type: "string", description: "Number of servings" }
                },
                required: ["name", "ingredients", "instructions"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "parse_recipe" } }
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'API credits exhausted. Please add credits.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error('Failed to parse recipe with AI');
    }

    const aiData = await aiResponse.json();
    console.log('AI response received');

    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      throw new Error('Failed to extract recipe data from AI response');
    }

    const recipe = JSON.parse(toolCall.function.arguments);
    recipe.sourceUrl = url;

    console.log('Successfully parsed recipe:', recipe.name);

    if (!isPremium && userId) {
      await incrementUsage(userId);
    }

    return new Response(
      JSON.stringify({ recipe }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error importing recipe:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Failed to import recipe' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
