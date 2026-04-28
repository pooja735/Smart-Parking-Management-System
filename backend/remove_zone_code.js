const mysql = require('mysql2/promise');
require('dotenv').config();

async function removeZoneCode() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Connected to database.');

        try {
            console.log('Removing zone_code from traffic_zone...');
            await connection.query('ALTER TABLE traffic_zone DROP COLUMN zone_code');
            console.log('✅ Removed zone_code from traffic_zone.');
        } catch (error) {
            console.log(`⚠️ Could not remove zone_code: ${error.message}`);
        }

    } catch (error) {
        console.error('Database connection error:', error);
    } finally {
        if (connection) await connection.end();
    }
}

removeZoneCode();
