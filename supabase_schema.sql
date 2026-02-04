-- Run this query in your Supabase SQL Editor

CREATE TABLE IF NOT EXISTS public.motion_quiz_questions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    question_text TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.motion_quiz_questions ENABLE ROW LEVEL SECURITY;

-- Create Policy to allow read access for everyone
CREATE POLICY "Allow public read access"
ON public.motion_quiz_questions
FOR SELECT
USING (true);

-- Create Policy to allow insert/update/delete for everyone (Since we are using simple PIN auth on client side for now, we open this up. 
-- Ideally, you should use Supabase Auth, but per requirements, we are keeping it simple.)
-- WARNING: This allows anyone with the Anon Key to modify the table. 
-- Since this is a demo/educational app with PIN protection on the frontend, we'll allow it for the Anon Key for now.
CREATE POLICY "Allow anon insert/update/delete"
ON public.motion_quiz_questions
FOR ALL
USING (true)
WITH CHECK (true);
