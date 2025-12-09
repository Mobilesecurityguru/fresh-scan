import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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

    // Extract the tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    let result: ScanResult;

    if (toolCall?.function?.arguments) {
      result = JSON.parse(toolCall.function.arguments);
    } else {
      // Fallback: try to parse from content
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
