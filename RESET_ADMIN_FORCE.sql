USE smart_parking_db;

-- Disable FK checks to allow cleanup
SET FOREIGN_KEY_CHECKS = 0;

-- 1. DELETE ALL ADMINS
DELETE FROM admin_user;

-- Reset Auto Increment
ALTER TABLE admin_user AUTO_INCREMENT = 1; 

-- 2. INSERT REQUESTED ADMIN
INSERT INTO admin_user (username, password, name, email, role) 
VALUES ('admin', 'admin123', 'System Administrator', 'admin@smartparking.com', 'SuperAdmin');

-- Re-enable FK checks
SET FOREIGN_KEY_CHECKS = 1;

-- 3. VERIFY
SELECT username, password FROM admin_user;
