-- Add DELETE policy for notification_preferences
CREATE POLICY "Users can delete their own preferences"
ON public.notification_preferences
FOR DELETE
USING (auth.uid() = user_id);

-- Add DELETE policy for nutrition_goals
CREATE POLICY "Users can delete their own nutrition goals"
ON public.nutrition_goals
FOR DELETE
USING (auth.uid() = user_id);