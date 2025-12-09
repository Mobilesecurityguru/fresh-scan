-- Add nutrition columns to saved_meals
ALTER TABLE public.saved_meals
ADD COLUMN calories INTEGER DEFAULT NULL,
ADD COLUMN protein NUMERIC DEFAULT NULL,
ADD COLUMN carbs NUMERIC DEFAULT NULL,
ADD COLUMN fat NUMERIC DEFAULT NULL;

-- Allow users to update their saved meals (needed for adding nutrition)
CREATE POLICY "Users can update their own saved meals"
ON public.saved_meals FOR UPDATE
USING (auth.uid() = user_id);