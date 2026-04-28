const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkEntryLog() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        const [cols] = await connection.query('SHOW COLUMNS FROM entry_log');
        console.log('entry_log Columns:');
        cols.forEach(c => console.log(c.Field));

        const [payCols] = await connection.query('SHOW COLUMNS FROM payment');
        console.log('\npayment Columns:');
        payCols.forEach(c => console.log(c.Field));

        await connection.end();
    } catch (error) {
        console.error('Error:', error);
    }
}

checkEntryLog();
