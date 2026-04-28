USE smart_parking_db;

-- 1. DROP EXISTING TABLE (Clean Slate)
DROP TABLE IF EXISTS parking_slot;

-- 2. CREATE NEW TABLE (Matching Application Code)
CREATE TABLE parking_slot (
    slot_id INT PRIMARY KEY AUTO_INCREMENT,
    mall_name VARCHAR(50) NOT NULL,
    floor_location VARCHAR(10) NOT NULL,
    slot_number VARCHAR(10) NOT NULL,
    type_id INT NOT NULL COMMENT '1=Bike, 2=Car',
    status VARCHAR(20) DEFAULT 'Available',
    last_status_update DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- Optional: Add constraints/indexes
    UNIQUE KEY unique_slot (mall_name, floor_location, slot_number)
);

-- 3. SEED DATA (From UPDATE_DB_MALLS logic)
-- 4 Malls: Inorbit, Forum, AMB, Lulu
-- Floors: G (Bike), -1 (Car), -2 (Car)
-- 5 slots per floor

INSERT INTO parking_slot (mall_name, floor_location, slot_number, type_id, status) VALUES
-- INORBIT MALL
('Inorbit Mall', 'G', 'A1', 1, 'Available'), ('Inorbit Mall', 'G', 'A2', 1, 'Available'), ('Inorbit Mall', 'G', 'A3', 1, 'Available'), ('Inorbit Mall', 'G', 'A4', 1, 'Available'), ('Inorbit Mall', 'G', 'A5', 1, 'Available'),
('Inorbit Mall', '-1', 'B1', 2, 'Available'), ('Inorbit Mall', '-1', 'B2', 2, 'Available'), ('Inorbit Mall', '-1', 'B3', 2, 'Available'), ('Inorbit Mall', '-1', 'B4', 2, 'Available'), ('Inorbit Mall', '-1', 'B5', 2, 'Available'),
('Inorbit Mall', '-2', 'C1', 2, 'Available'), ('Inorbit Mall', '-2', 'C2', 2, 'Available'), ('Inorbit Mall', '-2', 'C3', 2, 'Available'), ('Inorbit Mall', '-2', 'C4', 2, 'Available'), ('Inorbit Mall', '-2', 'C5', 2, 'Available'),

-- FORUM MALL
('Forum Mall', 'G', 'A1', 1, 'Available'), ('Forum Mall', 'G', 'A2', 1, 'Available'), ('Forum Mall', 'G', 'A3', 1, 'Available'), ('Forum Mall', 'G', 'A4', 1, 'Available'), ('Forum Mall', 'G', 'A5', 1, 'Available'),
('Forum Mall', '-1', 'B1', 2, 'Available'), ('Forum Mall', '-1', 'B2', 2, 'Available'), ('Forum Mall', '-1', 'B3', 2, 'Available'), ('Forum Mall', '-1', 'B4', 2, 'Available'), ('Forum Mall', '-1', 'B5', 2, 'Available'),
('Forum Mall', '-2', 'C1', 2, 'Available'), ('Forum Mall', '-2', 'C2', 2, 'Available'), ('Forum Mall', '-2', 'C3', 2, 'Available'), ('Forum Mall', '-2', 'C4', 2, 'Available'), ('Forum Mall', '-2', 'C5', 2, 'Available'),

-- AMB MALL
('AMB Mall', 'G', 'A1', 1, 'Available'), ('AMB Mall', 'G', 'A2', 1, 'Available'), ('AMB Mall', 'G', 'A3', 1, 'Available'), ('AMB Mall', 'G', 'A4', 1, 'Available'), ('AMB Mall', 'G', 'A5', 1, 'Available'),
('AMB Mall', '-1', 'B1', 2, 'Available'), ('AMB Mall', '-1', 'B2', 2, 'Available'), ('AMB Mall', '-1', 'B3', 2, 'Available'), ('AMB Mall', '-1', 'B4', 2, 'Available'), ('AMB Mall', '-1', 'B5', 2, 'Available'),
('AMB Mall', '-2', 'C1', 2, 'Available'), ('AMB Mall', '-2', 'C2', 2, 'Available'), ('AMB Mall', '-2', 'C3', 2, 'Available'), ('AMB Mall', '-2', 'C4', 2, 'Available'), ('AMB Mall', '-2', 'C5', 2, 'Available'),

-- LULU MALL
('Lulu Mall', 'G', 'A1', 1, 'Available'), ('Lulu Mall', 'G', 'A2', 1, 'Available'), ('Lulu Mall', 'G', 'A3', 1, 'Available'), ('Lulu Mall', 'G', 'A4', 1, 'Available'), ('Lulu Mall', 'G', 'A5', 1, 'Available'),
('Lulu Mall', '-1', 'B1', 2, 'Available'), ('Lulu Mall', '-1', 'B2', 2, 'Available'), ('Lulu Mall', '-1', 'B3', 2, 'Available'), ('Lulu Mall', '-1', 'B4', 2, 'Available'), ('Lulu Mall', '-1', 'B5', 2, 'Available'),
('Lulu Mall', '-2', 'C1', 2, 'Available'), ('Lulu Mall', '-2', 'C2', 2, 'Available'), ('Lulu Mall', '-2', 'C3', 2, 'Available'), ('Lulu Mall', '-2', 'C4', 2, 'Available'), ('Lulu Mall', '-2', 'C5', 2, 'Available');
