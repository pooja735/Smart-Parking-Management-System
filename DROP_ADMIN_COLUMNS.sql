USE smart_parking_db;

-- Alter admin_user table to drop requested columns
ALTER TABLE admin_user
  DROP COLUMN password_hash,
  DROP COLUMN created_date,
  DROP COLUMN last_login;

-- Verify remaining columns
DESCRIBE admin_user;
