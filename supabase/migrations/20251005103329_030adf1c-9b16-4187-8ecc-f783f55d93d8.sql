-- Update app_role enum to include pilot and atc roles
DROP TYPE IF EXISTS public.app_role CASCADE;
CREATE TYPE public.app_role AS ENUM ('admin', 'pilot', 'atc');

-- Recreate user_roles table
DROP TABLE IF EXISTS public.user_roles CASCADE;
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Recreate has_role function
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Users can view own roles"
  ON public.user_roles
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
  ON public.user_roles
  FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- Add role column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role app_role;

-- Create function to get user role from profiles
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = _user_id LIMIT 1
$$;

-- Add NLP extracted fields to communication_log
ALTER TABLE public.communication_log 
  ADD COLUMN IF NOT EXISTS extracted_airspeed integer,
  ADD COLUMN IF NOT EXISTS extracted_action text,
  ADD COLUMN IF NOT EXISTS is_instruction boolean DEFAULT false;

-- Create flight_data_replay table for real flight data
CREATE TABLE IF NOT EXISTS public.flight_data_replay (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  callsign text NOT NULL,
  timestamp timestamp with time zone NOT NULL,
  altitude integer NOT NULL,
  heading integer NOT NULL,
  airspeed integer NOT NULL,
  latitude numeric,
  longitude numeric,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.flight_data_replay ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view flight replay"
  ON public.flight_data_replay FOR SELECT USING (true);

CREATE POLICY "System can insert flight replay"
  ON public.flight_data_replay FOR INSERT WITH CHECK (true);