const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkAdmin() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        const [cols] = await connection.query("SHOW COLUMNS FROM admin_user LIKE 'role'");
        console.log('Role Column:', cols[0]);

        await connection.end();
    } catch (error) {
        console.error('Error:', error);
    }
}

checkAdmin();
