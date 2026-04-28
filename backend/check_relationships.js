const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkRelationships() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Connected.');

        console.log('\n--- Checking Parking Area ---');
        const [areas] = await connection.query('SELECT area_id, area_name FROM parking_area');
        console.log('Areas:', areas);

        console.log('\n--- Checking Parking Slots (Sample) ---');
        const [slots] = await connection.query('SELECT DISTINCT mall_name, type_id FROM parking_slot');
        console.log('Slot Groups:', slots);

        console.log('\n--- Checking Slot Types ---');
        const [types] = await connection.query('SELECT * FROM slot_type');
        console.log('Types:', types);

        console.log('\n--- Checking Pricing Rules ---');
        const [rules] = await connection.query('SELECT * FROM pricing_rules');
        console.log('Rules:', rules);

        // Suggest FK
        console.log('\n--- Analysis ---');
        const validMallNames = areas.map(a => a.area_name);
        const slotMallNames = [...new Set(slots.map(s => s.mall_name))];
        const invalidMalls = slotMallNames.filter(m => !validMallNames.includes(m));

        if (invalidMalls.length > 0) {
            console.log(`WARNING: Malls found in slots but not in parking_area table: ${invalidMalls.join(', ')}`);
        } else {
            console.log('Confirmed: All malls in parking_slot exist in parking_area.');
        }

        const validTypes = types.map(t => t.slot_type_id);
        const slotTypes = [...new Set(slots.map(s => s.type_id))];
        const invalidTypes = slotTypes.filter(t => !validTypes.includes(t));

        if (invalidTypes.length > 0) {
            console.log(`WARNING: Types found in slots but not in slot_type table: ${invalidTypes.join(', ')}`);
        } else {
            console.log('Confirmed: All type_ids in parking_slot exist in slot_type.');
        }


    } catch (error) {
        console.error('Error:', error);
    } finally {
        if (connection) await connection.end();
    }
}

checkRelationships();
