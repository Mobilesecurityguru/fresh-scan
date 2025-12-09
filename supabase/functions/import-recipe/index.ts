import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();
    
    if (!url) {
      return new Response(
        JSON.stringify({ error: 'URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Fetching recipe from URL:', url);

    // Fetch the recipe page content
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
    
    // Limit content size to avoid token limits
    const truncatedContent = htmlContent.slice(0, 50000);

    console.log('Fetched page content, sending to AI for parsing...');

    // Use Lovable AI to parse the recipe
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

    // Extract the parsed recipe from tool call
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      throw new Error('Failed to extract recipe data from AI response');
    }

    const recipe = JSON.parse(toolCall.function.arguments);
    recipe.sourceUrl = url;

    console.log('Successfully parsed recipe:', recipe.name);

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
