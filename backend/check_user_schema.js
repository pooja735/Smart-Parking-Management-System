const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkUserTable() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log(`Connected to ${process.env.DB_NAME}`);

        const [cols] = await connection.query('SHOW COLUMNS FROM user');
        console.log('User Table Columns:');
        cols.forEach(c => console.log(`- ${c.Field} (${c.Type})`));

        await connection.end();
    } catch (error) {
        console.error('Error:', error);
    }
}

checkUserTable();
