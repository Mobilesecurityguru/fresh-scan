-- Add nutritional columns to food_inventory
ALTER TABLE public.food_inventory
ADD COLUMN calories INTEGER,
ADD COLUMN protein DECIMAL(6,2),
ADD COLUMN carbs DECIMAL(6,2),
ADD COLUMN fat DECIMAL(6,2),
ADD COLUMN fiber DECIMAL(6,2),
ADD COLUMN serving_size TEXT;

-- Create nutrition_logs table for tracking daily intake
CREATE TABLE public.nutrition_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  food_item_id UUID REFERENCES public.food_inventory(id) ON DELETE SET NULL,
  food_name TEXT NOT NULL,
  servings DECIMAL(4,2) NOT NULL DEFAULT 1,
  calories INTEGER NOT NULL DEFAULT 0,
  protein DECIMAL(6,2) NOT NULL DEFAULT 0,
  carbs DECIMAL(6,2) NOT NULL DEFAULT 0,
  fat DECIMAL(6,2) NOT NULL DEFAULT 0,
  logged_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.nutrition_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own nutrition logs"
ON public.nutrition_logs FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own nutrition logs"
ON public.nutrition_logs FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own nutrition logs"
ON public.nutrition_logs FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own nutrition logs"
ON public.nutrition_logs FOR DELETE
USING (auth.uid() = user_id);

-- Create daily goals table
CREATE TABLE public.nutrition_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  daily_calories INTEGER NOT NULL DEFAULT 2000,
  daily_protein DECIMAL(6,2) NOT NULL DEFAULT 50,
  daily_carbs DECIMAL(6,2) NOT NULL DEFAULT 250,
  daily_fat DECIMAL(6,2) NOT NULL DEFAULT 65,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.nutrition_goals ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own nutrition goals"
ON public.nutrition_goals FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own nutrition goals"
ON public.nutrition_goals FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own nutrition goals"
ON public.nutrition_goals FOR UPDATE
USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_nutrition_goals_updated_at
BEFORE UPDATE ON public.nutrition_goals
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();