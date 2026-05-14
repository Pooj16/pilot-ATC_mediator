-- Allow viewing alerts in demo mode
CREATE POLICY "Demo mode can view alerts"
ON alerts FOR SELECT
USING (user_id = '00000000-0000-0000-0000-000000000000'::uuid);