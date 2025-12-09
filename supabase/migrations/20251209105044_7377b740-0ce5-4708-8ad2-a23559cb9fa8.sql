-- Create barcode history table to store previously scanned items
CREATE TABLE public.barcode_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  barcode TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  unit TEXT DEFAULT 'item',
  default_quantity INTEGER DEFAULT 1,
  default_expiry_days INTEGER DEFAULT 7,
  price NUMERIC,
  storage_location TEXT DEFAULT 'pantry',
  scan_count INTEGER DEFAULT 1,
  last_scanned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, barcode)
);

-- Enable RLS
ALTER TABLE public.barcode_history ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own barcode history"
  ON public.barcode_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own barcode history"
  ON public.barcode_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own barcode history"
  ON public.barcode_history FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own barcode history"
  ON public.barcode_history FOR DELETE
  USING (auth.uid() = user_id);

-- Create index for fast barcode lookups
CREATE INDEX idx_barcode_history_barcode ON public.barcode_history(user_id, barcode);

-- Add trigger for updated_at
CREATE TRIGGER update_barcode_history_updated_at
  BEFORE UPDATE ON public.barcode_history
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();