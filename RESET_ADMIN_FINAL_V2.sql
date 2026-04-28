USE smart_parking_db;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. CLEANUP
DELETE FROM admin_user;
ALTER TABLE admin_user AUTO_INCREMENT = 1;

-- 2. INSERT WITH ALL COLUMNS SATISFIED
INSERT INTO admin_user (
    username, 
    password, 
    admin_name, 
    name, 
    email, 
    phone, 
    password_hash, 
    role, 
    created_date
) VALUES (
    'admin', 
    'admin123', 
    'System Administrator', 
    'System Administrator', 
    'admin@smartparking.com', 
    '9999999999', 
    'DUMMY_HASH', -- Placeholder to satisfy NOT NULL
    'SUPER_ADMIN', 
    NOW()
);

SET FOREIGN_KEY_CHECKS = 1;

-- 3. VERIFY
SELECT admin_id, username, password FROM admin_user;
