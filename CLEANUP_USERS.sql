USE smart_parking_db;

-- Attempt to delete users other than ID 10
-- We use ignore to skip errors, but standard DELETE is better if we want to know failures.
-- However, to ensure cleanup of child records if CASCADE is missing, we might need to delete from them too.

-- 1. Delete dependent data for other users (just in case CASCADE is not on entry_log/payment)
DELETE FROM payment WHERE log_id IN (SELECT log_id FROM entry_log WHERE user_id != 10);
DELETE FROM entry_log WHERE user_id != 10;
DELETE FROM user_vehicle WHERE user_id != 10;

-- 2. Delete the users
DELETE FROM user WHERE user_id != 10;

-- 3. Verification
SELECT * FROM user;
