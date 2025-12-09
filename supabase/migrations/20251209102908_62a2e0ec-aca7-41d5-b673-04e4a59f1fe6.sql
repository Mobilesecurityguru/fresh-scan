-- Add price column to food_inventory table
ALTER TABLE public.food_inventory
ADD COLUMN price numeric DEFAULT NULL;

-- Add comment for clarity
COMMENT ON COLUMN public.food_inventory.price IS 'Price paid for the item in dollars';