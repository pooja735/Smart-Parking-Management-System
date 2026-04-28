const mysql = require('mysql2/promise');
require('dotenv').config();

const potentialDBs = ['smart_parking_db', 'smart_parking_system', 'smartparkingdb'];

async function inspectDatabases() {
    for (const dbName of potentialDBs) {
        console.log(`\n--- Inspecting Database: ${dbName} ---`);
        try {
            const connection = await mysql.createConnection({
                host: process.env.DB_HOST,
                port: process.env.DB_PORT,
                user: process.env.DB_USER,
                password: process.env.DB_PASSWORD,
                database: dbName
            });

            // List Tables
            const [tables] = await connection.query('SHOW TABLES');
            if (tables.length === 0) {
                console.log(`  (Empty Database - No Tables)`);
            } else {
                console.log(`  Tables found: ${tables.length}`);
                tables.forEach(t => console.log(`  - ${Object.values(t)[0]}`));

                // Check key table counts if possible
                try {
                    const [userCount] = await connection.query('SELECT COUNT(*) as count FROM user');
                    console.log(`  User Count: ${userCount[0].count}`);
                } catch (e) { console.log('  (User table missing or error)'); }

                try {
                    const [slotCount] = await connection.query('SELECT COUNT(*) as count FROM parking_slot');
                    console.log(`  Slot Count: ${slotCount[0].count}`);
                } catch (e) { console.log('  (Parking Slot table missing or error)'); }
            }

            await connection.end();
        } catch (error) {
            console.log(`  ❌ Failed to connect or inspect: ${error.message}`);
        }
    }
}

inspectDatabases();
