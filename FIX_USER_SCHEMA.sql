USE smart_parking_db;

-- 1. Make password_hash NULLABLE to allow users with only 'password'
ALTER TABLE user MODIFY COLUMN password_hash VARCHAR(255) NULL;

-- 2. Ensure gender/dob exist (should be already there from repair script, but double check)
-- No harm if they exist, but ALTER TABLE ADD COLUMN IF NOT EXISTS is safer or handle separately.
-- My inspect showed they exist.

-- 3. Clear users with NULL password (likely broken partial inserts)
DELETE FROM user WHERE password IS NULL AND password_hash IS NULL;
