-- Create shopping list table
CREATE TABLE public.shopping_list (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  quantity TEXT,
  is_purchased BOOLEAN NOT NULL DEFAULT false,
  source_meal TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.shopping_list ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own shopping list"
ON public.shopping_list FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own shopping items"
ON public.shopping_list FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own shopping items"
ON public.shopping_list FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own shopping items"
ON public.shopping_list FOR DELETE
USING (auth.uid() = user_id);