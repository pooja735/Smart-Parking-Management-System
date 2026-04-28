const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkDatabases() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD
        });

        const [rows] = await connection.query('SHOW DATABASES');
        console.log('Available Databases:');
        rows.forEach(row => console.log(`- ${row.Database}`));

        console.log(`\nConfigured DB_NAME in .env: ${process.env.DB_NAME}`);

        await connection.end();
    } catch (error) {
        console.error('Error connecting:', error);
    }
}

checkDatabases();
