-- Add storage_location column to food_inventory
ALTER TABLE public.food_inventory 
ADD COLUMN storage_location text DEFAULT 'pantry';

-- Add a comment to document the expected values
COMMENT ON COLUMN public.food_inventory.storage_location IS 'Storage location: fridge, freezer, pantry, counter, or custom locations';