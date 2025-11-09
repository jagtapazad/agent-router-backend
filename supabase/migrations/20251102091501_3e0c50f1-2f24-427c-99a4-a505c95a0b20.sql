-- Add INSERT policy to profiles table as a safety net
-- This allows users to create their own profile if the trigger fails
CREATE POLICY "Users can insert their own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);