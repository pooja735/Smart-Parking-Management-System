const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkVehicleSchema() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log(`Connected to ${process.env.DB_NAME}`);

        const [cols] = await connection.query('SHOW COLUMNS FROM user_vehicle');
        console.log('user_vehicle Table Columns:');
        cols.forEach(c => console.log(`- ${c.Field} (${c.Type}) Null=${c.Null}`));

        await connection.end();
    } catch (error) {
        console.error('Error:', error);
    }
}

checkVehicleSchema();
