-- Fix 1: Add user_id to alerts table and update RLS policies
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
CREATE INDEX IF NOT EXISTS idx_alerts_user_id ON alerts(user_id);

-- Drop old permissive policies
DROP POLICY IF EXISTS "Authenticated users can view alerts" ON alerts;
DROP POLICY IF EXISTS "Authenticated users can acknowledge alerts" ON alerts;
DROP POLICY IF EXISTS "System can create alerts" ON alerts;

-- Create user-specific policies
CREATE POLICY "Users view own alerts"
  ON alerts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "ATCs view all alerts"
  ON alerts FOR SELECT
  USING (has_role(auth.uid(), 'atc'::app_role));

CREATE POLICY "Users acknowledge own alerts"
  ON alerts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (acknowledged = true);

CREATE POLICY "System can create alerts"
  ON alerts FOR INSERT
  WITH CHECK (true);

-- Fix 2: Update communication_log to enforce user isolation
-- Delete any records with NULL user_id since we can't associate them
DELETE FROM communication_log WHERE user_id IS NULL;

-- Make user_id NOT NULL
ALTER TABLE communication_log ALTER COLUMN user_id SET NOT NULL;

-- Add trigger to auto-populate user_id
CREATE OR REPLACE FUNCTION set_communication_user_id()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    NEW.user_id = auth.uid();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS set_user_id_on_communication_insert ON communication_log;
CREATE TRIGGER set_user_id_on_communication_insert
  BEFORE INSERT ON communication_log
  FOR EACH ROW
  EXECUTE FUNCTION set_communication_user_id();

-- Drop old permissive policies
DROP POLICY IF EXISTS "Authenticated users can view communications" ON communication_log;
DROP POLICY IF EXISTS "Authenticated users can insert communications" ON communication_log;

-- Create user-specific policies
CREATE POLICY "Users view own communications"
  ON communication_log FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "ATCs view all communications"
  ON communication_log FOR SELECT
  USING (has_role(auth.uid(), 'atc'::app_role));

CREATE POLICY "Users insert own communications"
  ON communication_log FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Fix 3: Remove role column from profiles table (dual role storage issue)
ALTER TABLE profiles DROP COLUMN IF EXISTS role;