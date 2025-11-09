-- Create waitlist table to track user signups
CREATE TABLE IF NOT EXISTS public.waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(agent_id, user_id)
);

-- Enable RLS
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;

-- Allow users to view all waitlist entries (for counts)
CREATE POLICY "Anyone can view waitlist entries"
  ON public.waitlist
  FOR SELECT
  USING (true);

-- Allow authenticated users to join waitlists
CREATE POLICY "Authenticated users can join waitlists"
  ON public.waitlist
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow users to remove themselves from waitlists
CREATE POLICY "Users can remove themselves from waitlists"
  ON public.waitlist
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX idx_waitlist_agent_id ON public.waitlist(agent_id);
CREATE INDEX idx_waitlist_user_id ON public.waitlist(user_id);