const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkRecentSlots() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Connected to DB.');
        const [rows] = await connection.query('SELECT slot_id, mall_name, slot_number, type_id, status FROM parking_slot ORDER BY slot_id DESC LIMIT 10');
        console.log('Recent 10 slots:');
        console.table(rows);
        await connection.end();

    } catch (error) {
        console.error('Error:', error);
    }
}

checkRecentSlots();
