-- ====================================================
-- REPAIR SCRIPT FOR SMART_PARKING_DB AUTHENTICATION
-- Aligning schema with server.js requirements
-- ====================================================

USE smart_parking_db;

-- 1. FIX ADMIN_USER TABLE
-- Add missing columns if they don't exist
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='admin_user' AND column_name='username');
SET @sql := IF(@col_exists=0, 'ALTER TABLE admin_user ADD COLUMN username VARCHAR(50) UNIQUE AFTER admin_id', 'SELECT "Column username already exists"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='admin_user' AND column_name='password');
SET @sql := IF(@col_exists=0, 'ALTER TABLE admin_user ADD COLUMN password VARCHAR(255) AFTER username', 'SELECT "Column password already exists"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='admin_user' AND column_name='name');
SET @sql := IF(@col_exists=0, 'ALTER TABLE admin_user ADD COLUMN name VARCHAR(100) AFTER password', 'SELECT "Column name already exists"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Backfill admin data if empty
INSERT IGNORE INTO admin_user (username, password, name, email, role) 
VALUES ('admin', 'admin123', 'System Administrator', 'admin@smartparking.com', 'SuperAdmin');


-- 2. FIX USER TABLE
-- Rename columns to match server.js or add aliases/new columns
-- server.js uses: name, contact, email, password, gender, dob

-- 'full_name' -> 'name'
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='user' AND column_name='full_name');
SET @sql := IF(@col_exists>0, 'ALTER TABLE user CHANGE COLUMN full_name name VARCHAR(100)', 'SELECT "Column full_name not found or already changed"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 'phone' -> 'contact'
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='user' AND column_name='phone');
SET @sql := IF(@col_exists>0, 'ALTER TABLE user CHANGE COLUMN phone contact VARCHAR(20)', 'SELECT "Column phone not found or already changed"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Add 'password' (server.js uses plaintext password, DB has password_hash)
-- We will add 'password' column for now to support current server logic. 
-- Long term: Update server to use password_hash.
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='user' AND column_name='password');
SET @sql := IF(@col_exists=0, 'ALTER TABLE user ADD COLUMN password VARCHAR(255) AFTER email', 'SELECT "Column password already exists"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Add 'gender'
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='user' AND column_name='gender');
SET @sql := IF(@col_exists=0, 'ALTER TABLE user ADD COLUMN gender VARCHAR(20) DEFAULT "Other"', 'SELECT "Column gender already exists"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Add 'dob'
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='user' AND column_name='dob');
SET @sql := IF(@col_exists=0, 'ALTER TABLE user ADD COLUMN dob DATE', 'SELECT "Column dob already exists"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Fix potentially missing 'created_at' if called different
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='user' AND column_name='registration_date');
SET @sql := IF(@col_exists>0, 'ALTER TABLE user CHANGE COLUMN registration_date created_at DATETIME DEFAULT CURRENT_TIMESTAMP', 'SELECT "Column registration_date already changed"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Ensure 'email' exists
SET @col_exists := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='smart_parking_db' AND table_name='user' AND column_name='email');
SET @sql := IF(@col_exists=0, 'ALTER TABLE user ADD COLUMN email VARCHAR(100) UNIQUE', 'SELECT "Column email already exists"');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
