-- Fix 1: Make alerts.user_id NOT NULL and add trigger
-- Clean up existing NULL user_id alerts (they're orphaned)
DELETE FROM alerts WHERE user_id IS NULL;

-- Make user_id NOT NULL
ALTER TABLE alerts ALTER COLUMN user_id SET NOT NULL;

-- Add trigger to auto-populate user_id for alerts
CREATE OR REPLACE FUNCTION set_alert_user_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    NEW.user_id = auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS alert_set_user_id ON alerts;
CREATE TRIGGER alert_set_user_id
  BEFORE INSERT ON alerts
  FOR EACH ROW EXECUTE FUNCTION set_alert_user_id();

-- Add index for performance (skip if exists)
DROP INDEX IF EXISTS idx_alerts_user_id;
CREATE INDEX idx_alerts_user_id ON alerts(user_id);

-- Fix 2: Add user_id to flight_data_replay and implement proper RLS
-- Add user_id column
ALTER TABLE flight_data_replay 
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- Backfill existing data by matching callsign to profiles
UPDATE flight_data_replay fdr
SET user_id = p.id
FROM profiles p
WHERE fdr.callsign = p.callsign AND fdr.user_id IS NULL;

-- Delete any orphaned records without a matching user
DELETE FROM flight_data_replay WHERE user_id IS NULL;

-- Make user_id NOT NULL
ALTER TABLE flight_data_replay ALTER COLUMN user_id SET NOT NULL;

-- Drop overly permissive policies
DROP POLICY IF EXISTS "Authenticated users can view flight replay" ON flight_data_replay;
DROP POLICY IF EXISTS "System can insert flight replay" ON flight_data_replay;

-- Create user-specific RLS policies
DROP POLICY IF EXISTS "Users view own flight replay" ON flight_data_replay;
CREATE POLICY "Users view own flight replay"
  ON flight_data_replay FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "ATCs view all flight replay" ON flight_data_replay;
CREATE POLICY "ATCs view all flight replay"
  ON flight_data_replay FOR SELECT
  USING (has_role(auth.uid(), 'atc'::app_role));

DROP POLICY IF EXISTS "Users insert own flight replay" ON flight_data_replay;
CREATE POLICY "Users insert own flight replay"
  ON flight_data_replay FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Add trigger to auto-populate user_id for flight_data_replay
CREATE OR REPLACE FUNCTION set_flight_replay_user_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    NEW.user_id = auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS flight_replay_set_user_id ON flight_data_replay;
CREATE TRIGGER flight_replay_set_user_id
  BEFORE INSERT ON flight_data_replay
  FOR EACH ROW EXECUTE FUNCTION set_flight_replay_user_id();

-- Add index for performance
DROP INDEX IF EXISTS idx_flight_data_replay_user_id;
CREATE INDEX idx_flight_data_replay_user_id ON flight_data_replay(user_id);