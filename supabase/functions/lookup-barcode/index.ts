import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { barcode } = await req.json();

    if (!barcode) {
      return new Response(
        JSON.stringify({ error: "Barcode is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Look up product in Open Food Facts database
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`,
      {
        headers: {
          "User-Agent": "FreshScanSaver/1.0 (contact@example.com)",
        },
      }
    );

    const data = await response.json();

    if (data.status !== 1 || !data.product) {
      return new Response(
        JSON.stringify({ 
          found: false, 
          message: "Product not found in database" 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const product = data.product;
    const nutriments = product.nutriments || {};

    // Extract relevant product information
    const productInfo = {
      found: true,
      name: product.product_name || product.product_name_en || "Unknown Product",
      category: product.categories_tags?.[0]?.replace("en:", "") || null,
      image_url: product.image_front_url || product.image_url || null,
      serving_size: product.serving_size || null,
      calories: Math.round(nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0),
      protein: Math.round((nutriments.proteins_100g || nutriments.proteins || 0) * 10) / 10,
      carbs: Math.round((nutriments.carbohydrates_100g || nutriments.carbohydrates || 0) * 10) / 10,
      fat: Math.round((nutriments.fat_100g || nutriments.fat || 0) * 10) / 10,
      fiber: Math.round((nutriments.fiber_100g || nutriments.fiber || 0) * 10) / 10,
      brand: product.brands || null,
    };

    return new Response(
      JSON.stringify(productInfo),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error looking up barcode:", error);
    return new Response(
      JSON.stringify({ error: "Failed to lookup barcode" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
