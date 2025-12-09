-- Create food inventory table
CREATE TABLE public.food_inventory (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  quantity INTEGER DEFAULT 1,
  unit TEXT DEFAULT 'item',
  purchase_date DATE DEFAULT CURRENT_DATE,
  expiration_date DATE NOT NULL,
  image_url TEXT,
  notes TEXT,
  is_consumed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.food_inventory ENABLE ROW LEVEL SECURITY;

-- RLS policies for food_inventory
CREATE POLICY "Users can view their own food items"
ON public.food_inventory
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own food items"
ON public.food_inventory
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own food items"
ON public.food_inventory
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own food items"
ON public.food_inventory
FOR DELETE
USING (auth.uid() = user_id);

-- Service role can read all items (for edge function)
CREATE POLICY "Service role can read all food items"
ON public.food_inventory
FOR SELECT
USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_food_inventory_updated_at
BEFORE UPDATE ON public.food_inventory
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Index for expiration queries
CREATE INDEX idx_food_inventory_expiration ON public.food_inventory(user_id, expiration_date) WHERE is_consumed = false;