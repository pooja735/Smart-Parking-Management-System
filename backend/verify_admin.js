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

        const [rows] = await connection.query("SELECT * FROM admin_user WHERE username = 'admin'");
        console.log('Admin user found:', rows);

        if (rows.length === 0) {
            console.log('Inserting default admin...');
            try {
                await connection.query("INSERT INTO admin_user (username, password, name) VALUES ('admin', 'admin123', 'System Administrator')");
                console.log('Inserted.');
            } catch (e) {
                console.log('Insert failed:', e.message);
                // Fallback if columns missing
                console.log('Checking columns...');
                const [cols] = await connection.query('SHOW COLUMNS FROM admin_user');
                console.log(cols.map(c => c.Field));
            }
        }

        await connection.end();
    } catch (error) {
        console.error('Error:', error);
    }
}

checkAdmin();
