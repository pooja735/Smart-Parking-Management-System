USE smart_parking_db;

-- 1. DELETE TRANSACTIONAL DATA
DELETE FROM payment;
DELETE FROM entry_log;
DELETE FROM user_vehicle;

-- 2. DELETE ALL USERS (Including ID 10)
DELETE FROM user;

-- 3. VERIFY
SELECT COUNT(*) as remaining_users FROM user;
