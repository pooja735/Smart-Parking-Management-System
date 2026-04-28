const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixSchema() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        console.log('Connected.');

        console.log('Applying Foreign Key constraints...');

        // 1. Link parking_slot.type_id -> slot_type.slot_type_id
        try {
            await connection.query(`
                ALTER TABLE parking_slot
                ADD CONSTRAINT fk_slot_type
                FOREIGN KEY (type_id) REFERENCES slot_type(slot_type_id)
                ON DELETE CASCADE;
            `);
            console.log('✅ Added FK: parking_slot(type_id) -> slot_type(slot_type_id)');
        } catch (e) { console.log('⚠️ Could not add slot type FK (might exist):', e.message); }

        // 2. Link pricing_rules.vehicle_type_id -> slot_type.slot_type_id
        try {
            await connection.query(`
                ALTER TABLE pricing_rules
                ADD CONSTRAINT fk_pricing_type
                FOREIGN KEY (vehicle_type_id) REFERENCES slot_type(slot_type_id)
                ON DELETE CASCADE;
            `);
            console.log('✅ Added FK: pricing_rules(vehicle_type_id) -> slot_type(slot_type_id)');
        } catch (e) { console.log('⚠️ Could not add pricing type FK:', e.message); }

        // 3. Link parking_slot to parking_area
        // Since we only have 'mall_name' (string), we should theoretically add 'area_id' first.
        // But to make the diagram look good NOW without rewriting the whole backend logic:
        // We will index mall_name in parking_slot and add a FK to parking_area.area_name.
        // Note: Linking via string is not best practice (ID is better), but works for diagrams.
        try {
            await connection.query(`
                ALTER TABLE parking_slot
                MODIFY COLUMN mall_name VARCHAR(100);
            `);
            await connection.query(`
                ALTER TABLE parking_area
                MODIFY COLUMN area_name VARCHAR(100);
            `);

            await connection.query(`
                ALTER TABLE parking_area 
                ADD INDEX idx_area_name (area_name);
            `);

            await connection.query(`
                ALTER TABLE parking_slot
                ADD CONSTRAINT fk_slot_area
                FOREIGN KEY (mall_name) REFERENCES parking_area(area_name)
                ON DELETE CASCADE;
            `);
            console.log('✅ Added FK: parking_slot(mall_name) -> parking_area(area_name)');
        } catch (e) { console.log('⚠️ Could not add area FK:', e.message); }


    } catch (error) {
        console.error('Error:', error);
    } finally {
        if (connection) await connection.end();
    }
}

fixSchema();
