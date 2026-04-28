-- Create Pricing Rules Table if not exists
CREATE TABLE IF NOT EXISTS pricing_rules (
    rule_id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_type_id INT NOT NULL, -- 1 = Bike, 2 = Car
    base_hours DECIMAL(5,2) DEFAULT 1.00,
    base_price DECIMAL(10,2) NOT NULL,
    extra_price DECIMAL(10,2) NOT NULL,
    extra_duration_hours DECIMAL(5,2) DEFAULT 1.00,
    description VARCHAR(255),
    UNIQUE KEY unique_vehicle_type (vehicle_type_id)
);

-- Clear old rules if any (safeguard)
TRUNCATE TABLE pricing_rules;

-- Insert New Rules
-- 1 = Bike (2-Wheeler): 1st hour 10 rs, extra 10 rs for 3 hours
INSERT INTO pricing_rules (vehicle_type_id, base_hours, base_price, extra_price, extra_duration_hours, description)
VALUES (1, 1.00, 10.00, 10.00, 3.00, "1st Hr: ₹10, then +₹10 per 3 hrs");

-- 2 = Car (4-Wheeler): 1st hour 30 rs, extra 10 rs per hour
INSERT INTO pricing_rules (vehicle_type_id, base_hours, base_price, extra_price, extra_duration_hours, description)
VALUES (2, 1.00, 30.00, 10.00, 1.00, "1st Hr: ₹30, then +₹10/hr");
