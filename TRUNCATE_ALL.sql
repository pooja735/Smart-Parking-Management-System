USE smart_parking_db;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. TRUNCATE ALL TABLES
TRUNCATE TABLE admin_user;
TRUNCATE TABLE entry_log;
TRUNCATE TABLE parking_area;
TRUNCATE TABLE parking_slot;
TRUNCATE TABLE payment;
TRUNCATE TABLE slot_type;
TRUNCATE TABLE traffic_log;
TRUNCATE TABLE traffic_zone;
TRUNCATE TABLE user;
TRUNCATE TABLE user_vehicle;
TRUNCATE TABLE vehicle; -- Clean legacy table if it exists

SET FOREIGN_KEY_CHECKS = 1;

-- 2. RESTORE ESSENTIAL CONFIGURATION (Authentication & Structure)

-- Restore Default Admin (So you can login)
INSERT INTO admin_user (username, password, name, email, role) 
VALUES ('admin', 'admin123', 'System Administrator', 'admin@smartparking.com', 'SuperAdmin');

-- Restore Slot Types (Required for Slots)
INSERT INTO slot_type (type_id, type_name) VALUES (1, '2-Wheeler'), (2, '4-Wheeler');

-- Restore Malls (Parking Areas) - Optional but good practice if table used
-- INSERT INTO parking_area ... (If you use this table. Currently app uses 'mall_name' string in slots)

-- Restore Parking Slots (So UI is not empty)
-- Re-run the seeding logic
INSERT INTO parking_slot (mall_name, floor_location, slot_number, type_id, status) VALUES
-- INORBIT
('Inorbit Mall', 'G', 'A1', 1, 'Available'), ('Inorbit Mall', 'G', 'A2', 1, 'Available'), ('Inorbit Mall', 'G', 'A3', 1, 'Available'), ('Inorbit Mall', 'G', 'A4', 1, 'Available'), ('Inorbit Mall', 'G', 'A5', 1, 'Available'),
('Inorbit Mall', '-1', 'B1', 2, 'Available'), ('Inorbit Mall', '-1', 'B2', 2, 'Available'), ('Inorbit Mall', '-1', 'B3', 2, 'Available'), ('Inorbit Mall', '-1', 'B4', 2, 'Available'), ('Inorbit Mall', '-1', 'B5', 2, 'Available'),
('Inorbit Mall', '-2', 'C1', 2, 'Available'), ('Inorbit Mall', '-2', 'C2', 2, 'Available'), ('Inorbit Mall', '-2', 'C3', 2, 'Available'), ('Inorbit Mall', '-2', 'C4', 2, 'Available'), ('Inorbit Mall', '-2', 'C5', 2, 'Available'),
-- FORUM
('Forum Mall', 'G', 'A1', 1, 'Available'), ('Forum Mall', 'G', 'A2', 1, 'Available'), ('Forum Mall', 'G', 'A3', 1, 'Available'), ('Forum Mall', 'G', 'A4', 1, 'Available'), ('Forum Mall', 'G', 'A5', 1, 'Available'),
('Forum Mall', '-1', 'B1', 2, 'Available'), ('Forum Mall', '-1', 'B2', 2, 'Available'), ('Forum Mall', '-1', 'B3', 2, 'Available'), ('Forum Mall', '-1', 'B4', 2, 'Available'), ('Forum Mall', '-1', 'B5', 2, 'Available'),
('Forum Mall', '-2', 'C1', 2, 'Available'), ('Forum Mall', '-2', 'C2', 2, 'Available'), ('Forum Mall', '-2', 'C3', 2, 'Available'), ('Forum Mall', '-2', 'C4', 2, 'Available'), ('Forum Mall', '-2', 'C5', 2, 'Available'),
-- AMB
('AMB Mall', 'G', 'A1', 1, 'Available'), ('AMB Mall', 'G', 'A2', 1, 'Available'), ('AMB Mall', 'G', 'A3', 1, 'Available'), ('AMB Mall', 'G', 'A4', 1, 'Available'), ('AMB Mall', 'G', 'A5', 1, 'Available'),
('AMB Mall', '-1', 'B1', 2, 'Available'), ('AMB Mall', '-1', 'B2', 2, 'Available'), ('AMB Mall', '-1', 'B3', 2, 'Available'), ('AMB Mall', '-1', 'B4', 2, 'Available'), ('AMB Mall', '-1', 'B5', 2, 'Available'),
('AMB Mall', '-2', 'C1', 2, 'Available'), ('AMB Mall', '-2', 'C2', 2, 'Available'), ('AMB Mall', '-2', 'C3', 2, 'Available'), ('AMB Mall', '-2', 'C4', 2, 'Available'), ('AMB Mall', '-2', 'C5', 2, 'Available'),
-- LULU
('Lulu Mall', 'G', 'A1', 1, 'Available'), ('Lulu Mall', 'G', 'A2', 1, 'Available'), ('Lulu Mall', 'G', 'A3', 1, 'Available'), ('Lulu Mall', 'G', 'A4', 1, 'Available'), ('Lulu Mall', 'G', 'A5', 1, 'Available'),
('Lulu Mall', '-1', 'B1', 2, 'Available'), ('Lulu Mall', '-1', 'B2', 2, 'Available'), ('Lulu Mall', '-1', 'B3', 2, 'Available'), ('Lulu Mall', '-1', 'B4', 2, 'Available'), ('Lulu Mall', '-1', 'B5', 2, 'Available'),
('Lulu Mall', '-2', 'C1', 2, 'Available'), ('Lulu Mall', '-2', 'C2', 2, 'Available'), ('Lulu Mall', '-2', 'C3', 2, 'Available'), ('Lulu Mall', '-2', 'C4', 2, 'Available'), ('Lulu Mall', '-2', 'C5', 2, 'Available');
