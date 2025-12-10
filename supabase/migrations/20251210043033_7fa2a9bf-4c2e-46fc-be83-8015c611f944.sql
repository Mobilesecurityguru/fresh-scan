-- Remove the overly permissive service role INSERT policy on notifications
-- Edge functions using SUPABASE_SERVICE_ROLE_KEY bypass RLS by default,
-- so this explicit policy is unnecessary
DROP POLICY IF EXISTS "Service role can insert notifications" ON public.notifications;