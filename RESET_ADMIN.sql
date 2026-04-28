USE smart_parking_db;

-- 1. Clear existing admins
TRUNCATE TABLE admin_user;

-- 2. Insert the single requested admin
INSERT INTO admin_user (username, password, name, email, role) 
VALUES ('admin', 'admin123', 'System Administrator', 'admin@smartparking.com', 'SuperAdmin');

-- 3. Verify
SELECT * FROM admin_user;
