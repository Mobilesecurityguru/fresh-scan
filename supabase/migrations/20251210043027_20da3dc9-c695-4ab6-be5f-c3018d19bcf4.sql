-- Remove the overly permissive service role SELECT policy on food_inventory
-- Edge functions using SUPABASE_SERVICE_ROLE_KEY bypass RLS by default,
-- so this explicit policy is unnecessary and creates a security concern
DROP POLICY IF EXISTS "Service role can read all food items" ON public.food_inventory;