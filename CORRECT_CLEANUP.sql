USE smart_parking_db;

-- 1. Delete payments for other users
-- (Using ignore in case payment table structure varies slightly, but column check confirmed user_id)
DELETE FROM payment WHERE user_id != 10;

-- 2. Delete entry logs for other users
DELETE FROM entry_log WHERE user_id != 10;

-- 3. Delete vehicles for other users
DELETE FROM user_vehicle WHERE user_id != 10;

-- 4. Delete the users
DELETE FROM user WHERE user_id != 10;

-- 5. Verify
SELECT user_id, name, email FROM user;
