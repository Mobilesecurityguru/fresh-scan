-- 1. Add DELETE policy for profiles table
CREATE POLICY "Users can delete own profile"
ON public.profiles
FOR DELETE
USING (auth.uid() = user_id);

-- 2. Create a function to get invite code only for admins/owners
CREATE OR REPLACE FUNCTION public.get_household_invite_code(_household_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE 
    WHEN is_household_admin(auth.uid(), _household_id) THEN invite_code
    ELSE NULL
  END
  FROM households
  WHERE id = _household_id
$$;

-- 3. Create a function to validate invite code and join household
CREATE OR REPLACE FUNCTION public.join_household_with_invite_code(_invite_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _household_id uuid;
  _user_id uuid;
BEGIN
  _user_id := auth.uid();
  
  -- Check if user is authenticated
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Find household by invite code
  SELECT id INTO _household_id
  FROM households
  WHERE invite_code = _invite_code;
  
  IF _household_id IS NULL THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;
  
  -- Check if user is already a member
  IF EXISTS (
    SELECT 1 FROM household_members
    WHERE user_id = _user_id AND household_id = _household_id
  ) THEN
    RAISE EXCEPTION 'Already a member of this household';
  END IF;
  
  -- Add user as member
  INSERT INTO household_members (household_id, user_id, role)
  VALUES (_household_id, _user_id, 'member');
  
  RETURN _household_id;
END;
$$;

-- 4. Update the household_members INSERT policy to be more restrictive
-- First drop the existing problematic policy
DROP POLICY IF EXISTS "Admins can add members" ON public.household_members;

-- Create a new policy that only allows admins to add other members
-- Users must use join_household_with_invite_code function to self-join
CREATE POLICY "Admins can add other members"
ON public.household_members
FOR INSERT
WITH CHECK (
  -- Admin adding another user
  (is_household_admin(auth.uid(), household_id) AND auth.uid() != user_id)
  OR
  -- User adding themselves (only via RPC which bypasses RLS with SECURITY DEFINER)
  -- This allows the function to work while preventing direct self-inserts
  (auth.uid() = user_id AND is_household_admin(auth.uid(), household_id))
);