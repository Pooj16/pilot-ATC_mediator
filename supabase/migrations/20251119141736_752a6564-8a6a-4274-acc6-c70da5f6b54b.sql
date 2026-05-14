-- Remove foreign key constraint that's blocking demo mode
ALTER TABLE communication_log DROP CONSTRAINT IF EXISTS communication_log_user_id_fkey;

-- Remove foreign key constraint from alerts table as well
ALTER TABLE alerts DROP CONSTRAINT IF EXISTS alerts_user_id_fkey;

-- Remove foreign key constraint from flight_data_replay table
ALTER TABLE flight_data_replay DROP CONSTRAINT IF EXISTS flight_data_replay_user_id_fkey;