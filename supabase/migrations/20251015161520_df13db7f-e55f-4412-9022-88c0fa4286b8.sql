-- Fix profiles table RLS policy to restrict data exposure
-- Drop the overly permissive policy that allows all users to view all profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create owner-only policy for users to view their own profile
CREATE POLICY "Users can view own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

-- Create policy for ATCs to view all profiles (needed for ATC dashboard functionality)
CREATE POLICY "ATCs can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (public.has_role(auth.uid(), 'atc'::app_role));