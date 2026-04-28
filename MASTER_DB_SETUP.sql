-- ====================================================
-- SMART PARKING SYSTEM - MASTER DATABASE REPAIR SCRIPT v5
-- ====================================================

CREATE DATABASE IF NOT EXISTS smart_parking;
USE smart_parking;

SET FOREIGN_KEY_CHECKS = 0;

-- Drop tables to ensure clean slate for new schema
DROP TABLE IF EXISTS Payment;
DROP TABLE IF EXISTS payments; 
DROP TABLE IF EXISTS entry_log;
DROP TABLE IF EXISTS parking_slot;
DROP TABLE IF EXISTS user_vehicle;
DROP TABLE IF EXISTS admin_user;
-- We KEEP 'user' to save your login
-- DROP TABLE IF EXISTS user;

-- 1. Create Admin User Table
CREATE TABLE IF NOT EXISTS admin_user (
    admin_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100)
);

INSERT INTO admin_user (username, password, name) VALUES ('admin', 'admin123', 'System Administrator')
ON DUPLICATE KEY UPDATE name=name;

-- 2. Create User Table
CREATE TABLE IF NOT EXISTS user (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    contact VARCHAR(20),
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create User Vehicles Table
CREATE TABLE IF NOT EXISTS user_vehicle (
    vehicle_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    vehicle_type VARCHAR(20) NOT NULL COMMENT '2-Wheeler or 4-Wheeler',
    vehicle_name VARCHAR(50),
    vehicle_number VARCHAR(20) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
);

-- 4. RECREATE Parking Slots Table (WITH RESERVATION COLUMNS)
CREATE TABLE parking_slot (
    slot_id INT PRIMARY KEY AUTO_INCREMENT,
    mall_name VARCHAR(50) DEFAULT 'Inorbit Mall',
    floor_location VARCHAR(10) NOT NULL,
    slot_number VARCHAR(10) NOT NULL,
    type_id INT DEFAULT 2 COMMENT '1=2Wheeler, 2=4Wheeler',
    status VARCHAR(20) DEFAULT 'Available',
    reserved_from DATETIME DEFAULT NULL,
    reserved_to DATETIME DEFAULT NULL,
    reserved_by_user_id INT DEFAULT NULL,
    reservation_vehicle_number VARCHAR(20) DEFAULT NULL,
    last_status_update DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_slot (mall_name, floor_location, slot_number)
);

-- 5. RECREATE Entry Log Table 
CREATE TABLE entry_log (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    slot_id INT,
    vehicle_number VARCHAR(20),
    entry_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    exit_time DATETIME,
    status VARCHAR(20) DEFAULT 'Active',
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    FOREIGN KEY (slot_id) REFERENCES parking_slot(slot_id)
);

-- 6. RECREATE Payment Table 
CREATE TABLE Payment (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    log_id INT,
    amount DECIMAL(10,2),
    payment_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR(50) DEFAULT 'Cash',
    FOREIGN KEY (log_id) REFERENCES entry_log(log_id)
);

SET FOREIGN_KEY_CHECKS = 1;

-- 7. Generate Slots Logic
DELIMITER //

DROP PROCEDURE IF EXISTS GenerateMallSlots //

CREATE PROCEDURE GenerateMallSlots()
BEGIN
    DECLARE mall_idx INT DEFAULT 0;
    DECLARE mall_name_var VARCHAR(50);
    
    WHILE mall_idx < 4 DO
        IF mall_idx = 0 THEN SET mall_name_var = 'Inorbit Mall';
        ELSEIF mall_idx = 1 THEN SET mall_name_var = 'Forum Mall';
        ELSEIF mall_idx = 2 THEN SET mall_name_var = 'AMB Mall';
        ELSE SET mall_name_var = 'Lulu Mall';
        END IF;

        -- 1. Ground Floor (G) - 2-Wheelers (Type 1)
        INSERT INTO parking_slot (mall_name, floor_location, slot_number, type_id, status)
        VALUES 
        (mall_name_var, 'G', 'A1', 1, 'Available'),
        (mall_name_var, 'G', 'A2', 1, 'Available'),
        (mall_name_var, 'G', 'A3', 1, 'Available'),
        (mall_name_var, 'G', 'A4', 1, 'Available'),
        (mall_name_var, 'G', 'A5', 1, 'Available');

        -- 2. Floor -1 - 4-Wheelers (Type 2)
        INSERT INTO parking_slot (mall_name, floor_location, slot_number, type_id, status)
        VALUES 
        (mall_name_var, '-1', 'B1', 2, 'Available'),
        (mall_name_var, '-1', 'B2', 2, 'Available'),
        (mall_name_var, '-1', 'B3', 2, 'Available'),
        (mall_name_var, '-1', 'B4', 2, 'Available'),
        (mall_name_var, '-1', 'B5', 2, 'Available');

        -- 3. Floor -2 - 4-Wheelers (Type 2)
        INSERT INTO parking_slot (mall_name, floor_location, slot_number, type_id, status)
        VALUES 
        (mall_name_var, '-2', 'C1', 2, 'Available'),
        (mall_name_var, '-2', 'C2', 2, 'Available'),
        (mall_name_var, '-2', 'C3', 2, 'Available'),
        (mall_name_var, '-2', 'C4', 2, 'Available'),
        (mall_name_var, '-2', 'C5', 2, 'Available');

        SET mall_idx = mall_idx + 1;
    END WHILE;
END //

DELIMITER ;

CALL GenerateMallSlots();
DROP PROCEDURE GenerateMallSlots;

SELECT "✅ DATABASE READY FOR ADVANCED FEATURES!" AS Status;
SHOW TABLES ;
SELECT * FROM admin_user;admin_useradmin_useradmin