USE smart_parking_db;

CREATE TABLE IF NOT EXISTS user_vehicle (
    vehicle_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    vehicle_type VARCHAR(20) NOT NULL COMMENT '2-Wheeler or 4-Wheeler',
    vehicle_name VARCHAR(50),
    vehicle_number VARCHAR(20) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
);

-- Check if vehicle_number already exists and make it unique if desired?
-- server.js checks for uniqueness manually.
