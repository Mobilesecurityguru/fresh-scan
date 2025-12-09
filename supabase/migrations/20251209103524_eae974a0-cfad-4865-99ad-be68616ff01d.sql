-- Create household role enum
CREATE TYPE public.household_role AS ENUM ('owner', 'admin', 'member');

-- Create households table
CREATE TABLE public.households (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE DEFAULT substr(md5(random()::text), 1, 8),
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create household members table
CREATE TABLE public.household_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role household_role NOT NULL DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (household_id, user_id)
);

-- Add household_id to food_inventory (nullable for personal items)
ALTER TABLE public.food_inventory
ADD COLUMN household_id UUID REFERENCES public.households(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;

-- Security definer function to check household membership
CREATE OR REPLACE FUNCTION public.is_household_member(_user_id UUID, _household_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members
    WHERE user_id = _user_id
      AND household_id = _household_id
  )
$$;

-- Security definer function to check household admin/owner
CREATE OR REPLACE FUNCTION public.is_household_admin(_user_id UUID, _household_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members
    WHERE user_id = _user_id
      AND household_id = _household_id
      AND role IN ('owner', 'admin')
  )
$$;

-- Get user's household ID
CREATE OR REPLACE FUNCTION public.get_user_household_id(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT household_id
  FROM public.household_members
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- RLS Policies for households
CREATE POLICY "Users can view their households"
ON public.households
FOR SELECT
USING (public.is_household_member(auth.uid(), id));

CREATE POLICY "Users can create households"
ON public.households
FOR INSERT
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Admins can update households"
ON public.households
FOR UPDATE
USING (public.is_household_admin(auth.uid(), id));

CREATE POLICY "Owners can delete households"
ON public.households
FOR DELETE
USING (created_by = auth.uid());

-- RLS Policies for household_members
CREATE POLICY "Users can view members of their households"
ON public.household_members
FOR SELECT
USING (public.is_household_member(auth.uid(), household_id));

CREATE POLICY "Admins can add members"
ON public.household_members
FOR INSERT
WITH CHECK (
  public.is_household_admin(auth.uid(), household_id)
  OR (auth.uid() = user_id AND EXISTS (
    SELECT 1 FROM households WHERE id = household_id
  ))
);

CREATE POLICY "Admins can update members"
ON public.household_members
FOR UPDATE
USING (public.is_household_admin(auth.uid(), household_id));

CREATE POLICY "Admins can remove members"
ON public.household_members
FOR DELETE
USING (
  public.is_household_admin(auth.uid(), household_id)
  OR auth.uid() = user_id
);

-- Update food_inventory RLS to include household access
CREATE POLICY "Users can view household food items"
ON public.food_inventory
FOR SELECT
USING (
  auth.uid() = user_id
  OR public.is_household_member(auth.uid(), household_id)
);

CREATE POLICY "Users can insert household food items"
ON public.food_inventory
FOR INSERT
WITH CHECK (
  auth.uid() = user_id
  AND (
    household_id IS NULL
    OR public.is_household_member(auth.uid(), household_id)
  )
);

CREATE POLICY "Users can update household food items"
ON public.food_inventory
FOR UPDATE
USING (
  auth.uid() = user_id
  OR public.is_household_member(auth.uid(), household_id)
);

CREATE POLICY "Users can delete household food items"
ON public.food_inventory
FOR DELETE
USING (
  auth.uid() = user_id
  OR public.is_household_member(auth.uid(), household_id)
);

-- Trigger to auto-add creator as owner
CREATE OR REPLACE FUNCTION public.handle_new_household()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.household_members (household_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'owner');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_household_created
  AFTER INSERT ON public.households
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_household();

-- Update timestamp trigger
CREATE TRIGGER update_households_updated_at
  BEFORE UPDATE ON public.households
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();