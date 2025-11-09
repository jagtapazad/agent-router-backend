-- Add DELETE policy for profiles table to allow users to delete their own profile
-- This enables GDPR compliance and user data rights

CREATE POLICY "Users can delete their own profile"
  ON public.profiles
  FOR DELETE
  USING (auth.uid() = id);