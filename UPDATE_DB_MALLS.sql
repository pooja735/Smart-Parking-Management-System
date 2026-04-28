USE smart_parking_db;
-- 1. Create User Vehicles Table
CREATE TABLE IF NOT EXISTS user_vehicle (
    vehicle_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    vehicle_type VARCHAR(20) NOT NULL COMMENT '2-Wheeler or 4-Wheeler',
    vehicle_name VARCHAR(50),
    vehicle_number VARCHAR(20) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
);

-- 2. Add Mall Name to Parking Slots
ALTER TABLE parking_slot ADD COLUMN mall_name VARCHAR(50) DEFAULT 'Inorbit';

-- 3. Clear existing slots to reset for new structure (Optional but recommended for clean setup)
TRUNCATE TABLE parking_slot;

-- 4. Insert Slots for 4 Malls with Specific Floor Logic
-- Logic: 4-Wheeler -> -1, -2 | 2-Wheeler -> G

DELIMITER //

CREATE PROCEDURE GenerateMallSlots()
BEGIN
    DECLARE mall_idx INT DEFAULT 0;
    DECLARE mall_name_var VARCHAR(50);
    
    WHILE mall_idx < 4 DO
        -- Set Mall Name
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

-- Run Generator
CALL GenerateMallSlots();
DROP PROCEDURE GenerateMallSlots;
