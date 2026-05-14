-- Allow demo mode to insert flight data
CREATE POLICY "Demo mode can insert flight replay"
ON flight_data_replay FOR INSERT
WITH CHECK (user_id = '00000000-0000-0000-0000-000000000000'::uuid);

-- Allow demo mode to view flight data
CREATE POLICY "Demo mode can view flight replay"
ON flight_data_replay FOR SELECT
USING (user_id = '00000000-0000-0000-0000-000000000000'::uuid);