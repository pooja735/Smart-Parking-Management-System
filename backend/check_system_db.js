const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkSystemDB() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: 'smart_parking_system'
        });

        console.log('Connected to smart_parking_system');

        console.log('\n--- Admin User Table ---');
        try {
            const [adminCols] = await connection.query('SHOW COLUMNS FROM admin_user');
            console.log('Columns:', adminCols.map(c => c.Field).join(', '));
        } catch (e) {
            console.log('❌ Error with admin_user table:', e.message);
        }

        console.log('\n--- User Table ---');
        try {
            const [userCols] = await connection.query('SHOW COLUMNS FROM user');
            console.log('Columns:', userCols.map(c => c.Field).join(', '));
        } catch (e) {
            console.log('❌ Error with user table:', e.message);
        }

        await connection.end();
    } catch (error) {
        console.error('Database Connection Failed:', error);
    }
}

checkSystemDB();
