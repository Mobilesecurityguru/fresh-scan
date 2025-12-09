-- Create table for saved meal suggestions
CREATE TABLE public.saved_meals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  ingredients TEXT[] NOT NULL DEFAULT '{}',
  cook_time TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.saved_meals ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own saved meals"
ON public.saved_meals FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own saved meals"
ON public.saved_meals FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved meals"
ON public.saved_meals FOR DELETE
USING (auth.uid() = user_id);