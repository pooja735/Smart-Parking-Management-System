const mysql = require('mysql2/promise');
require('dotenv').config();

async function removeColumns() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Connected to database.');

        // 1. Remove 'name' from admin_user
        try {
            console.log('Removing name column from admin_user...');
            await connection.query('ALTER TABLE admin_user DROP COLUMN name');
            console.log('✅ Removed name from admin_user.');
        } catch (error) {
            console.log(`⚠️ Could not remove name from admin_user: ${error.message}`);
        }

        // 2. Remove 'average_speed' and 'congestion_percentage' from traffic_log
        try {
            console.log('Removing columns from traffic_log...');
            await connection.query('ALTER TABLE traffic_log DROP COLUMN average_speed, DROP COLUMN congestion_percentage');
            console.log('✅ Removed average_speed and congestion_percentage from traffic_log.');
        } catch (error) {
            console.log(`⚠️ Could not remove columns from traffic_log: ${error.message}`);
        }

    } catch (error) {
        console.error('Database connection error:', error);
    } finally {
        if (connection) await connection.end();
    }
}

removeColumns();
