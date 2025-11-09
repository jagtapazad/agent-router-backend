-- Create waitlist_emails table
CREATE TABLE IF NOT EXISTS public.waitlist_emails (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.waitlist_emails ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert their email (public waitlist)
CREATE POLICY "Anyone can join waitlist"
ON public.waitlist_emails
FOR INSERT
WITH CHECK (true);

-- Create index for email lookups
CREATE INDEX idx_waitlist_emails_email ON public.waitlist_emails(email);

-- Create index for created_at for sorting
CREATE INDEX idx_waitlist_emails_created_at ON public.waitlist_emails(created_at DESC);