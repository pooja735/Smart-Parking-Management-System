
const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateSchema() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        console.log('Connected to database...');

        // 1. Remove latitude and longitude from parking_area
        console.log('Removing latitude and longitude from parking_area...');
        try {
            await connection.query('ALTER TABLE parking_area DROP COLUMN latitude, DROP COLUMN longitude');
            console.log('✅ Columns dropped successfully.');
        } catch (err) {
            console.log('⚠️  Could not drop columns (maybe they do not exist):', err.message);
        }

        // 2. Drop vehicle table
        console.log('Dropping vehicle table...');
        try {
            await connection.query('DROP TABLE IF EXISTS vehicle');
            console.log('✅ Table vehicle dropped successfully.');
        } catch (err) {
            console.log('⚠️  Could not drop table vehicle:', err.message);
        }

    } catch (error) {
        console.error('❌ Error updating schema:', error);
    } finally {
        if (connection) await connection.end();
    }
}

updateSchema();
