const mysql = require('mysql2/promise');
require('dotenv').config();

async function debugAdminSchema() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        const [cols] = await connection.query('SHOW COLUMNS FROM admin_user');
        console.log('Admin Table Columns:');
        cols.forEach(c => console.log(`${c.Field} (${c.Type}) Null=${c.Null}`));

        await connection.end();
    } catch (error) {
        console.error('Error:', error);
    }
}

debugAdminSchema();
