import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const FREE_DAILY_AI_LIMIT = 3;

interface GroceryItem {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  estimated_days_until_expiry: number;
}

interface ScanResult {
  items: GroceryItem[];
  confidence: string;
}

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

    const { imageBase64 } = await req.json();

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ error: 'No image provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      console.error('LOVABLE_API_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Scanning grocery image with AI...');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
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
            content: `You are a grocery scanning assistant. Analyze images of groceries and identify food items.
For each item, provide:
- name: The specific name of the food item
- category: One of: Produce, Dairy, Meat, Seafood, Bakery, Frozen, Pantry, Beverages, Condiments, Snacks, Other
- quantity: Estimated count or amount visible
- unit: One of: item, lb, oz, kg, g, liter, ml, cup, pack, dozen
- estimated_days_until_expiry: Typical shelf life in days based on the food type and storage (refrigerated):
  - Fresh produce: 3-7 days
  - Dairy (milk, yogurt): 7-14 days
  - Cheese: 14-30 days
  - Fresh meat: 3-5 days
  - Bread/bakery: 3-7 days
  - Eggs: 21-28 days
  - Frozen items: 90+ days
  - Pantry items: 180+ days

Return ONLY a valid JSON object with this exact structure:
{
  "items": [
    {
      "name": "string",
      "category": "string",
      "quantity": number,
      "unit": "string",
      "estimated_days_until_expiry": number
    }
  ],
  "confidence": "high" | "medium" | "low"
}

If no food items are visible or the image is unclear, return {"items": [], "confidence": "low"}`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Please scan this grocery image and identify all food items visible. Return the structured JSON response.'
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`
                }
              }
            ]
          }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'identify_groceries',
              description: 'Identify grocery items from an image',
              parameters: {
                type: 'object',
                properties: {
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string', description: 'Name of the food item' },
                        category: { 
                          type: 'string', 
                          enum: ['Produce', 'Dairy', 'Meat', 'Seafood', 'Bakery', 'Frozen', 'Pantry', 'Beverages', 'Condiments', 'Snacks', 'Other']
                        },
                        quantity: { type: 'number', description: 'Quantity visible' },
                        unit: { 
                          type: 'string', 
                          enum: ['item', 'lb', 'oz', 'kg', 'g', 'liter', 'ml', 'cup', 'pack', 'dozen']
                        },
                        estimated_days_until_expiry: { type: 'number', description: 'Days until typical expiry' }
                      },
                      required: ['name', 'category', 'quantity', 'unit', 'estimated_days_until_expiry']
                    }
                  },
                  confidence: {
                    type: 'string',
                    enum: ['high', 'medium', 'low'],
                    description: 'Confidence level of the identification'
                  }
                },
                required: ['items', 'confidence']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'identify_groceries' } }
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
          JSON.stringify({ error: 'AI usage limit reached. Please add credits.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: 'Failed to analyze image' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    console.log('AI response:', JSON.stringify(data, null, 2));

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    let result: ScanResult;

    if (toolCall?.function?.arguments) {
      result = JSON.parse(toolCall.function.arguments);
    } else {
      const content = data.choices?.[0]?.message?.content || '';
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          result = JSON.parse(jsonMatch[0]);
        } else {
          result = { items: [], confidence: 'low' };
        }
      } catch {
        result = { items: [], confidence: 'low' };
      }
    }

    console.log('Parsed result:', result);

    if (!isPremium && userId) {
      await incrementUsage(userId);
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in scan-groceries function:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
