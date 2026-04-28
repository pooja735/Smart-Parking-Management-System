USE smart_parking_db;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. DELETE ALL ADMINS
DELETE FROM admin_user;

-- Reset Auto Increment
ALTER TABLE admin_user AUTO_INCREMENT = 1; 

-- 2. INSERT REQUESTED ADMIN
-- Using correct ENUM value 'SUPER_ADMIN'
INSERT INTO admin_user (username, password, name, email, role) 
VALUES ('admin', 'admin123', 'System Administrator', 'admin@smartparking.com', 'SUPER_ADMIN');

SET FOREIGN_KEY_CHECKS = 1;

-- 3. VERIFY
SELECT username, password, role FROM admin_user;
