USE smart_parking_db;

-- 1. DELETE TRANSACTIONAL DATA
-- Delete all Payments
DELETE FROM payment;

-- Delete all Entry Logs
DELETE FROM entry_log;

-- Delete all User Vehicles
DELETE FROM user_vehicle;

-- 2. DELETE ALL USERS (Including ID 10)
DELETE FROM user;

-- 3. RESET SYSTEM STATE
-- Reset all parking slots to 'Available' (Since no users/logs exist)
UPDATE parking_slot SET status='Available';

-- Note: We are NOT deleting 'admin_user' (to prevent lockout) 
-- and NOT deleting 'parking_slot' (to keep the mall structure).
