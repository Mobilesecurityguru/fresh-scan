-- Add DELETE policy for user_subscriptions table
CREATE POLICY "Users can delete their own subscription"
ON public.user_subscriptions
FOR DELETE
USING (auth.uid() = user_id);

-- Add DELETE policy for daily_usage table
CREATE POLICY "Users can delete their own usage"
ON public.daily_usage
FOR DELETE
USING (auth.uid() = user_id);