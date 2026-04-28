const mysql = require('mysql2/promise');
require('dotenv').config();

async function debugAuth() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME // Should be smart_parking_db now
        });

        console.log(`Connected to ${process.env.DB_NAME}`);

        // 1. Check Admin User Table
        console.log('\n--- Admin User Table ---');
        try {
            const [adminCols] = await connection.query('SHOW COLUMNS FROM admin_user');
            console.log('Columns:', adminCols.map(c => c.Field).join(', '));

            const [admins] = await connection.query('SELECT * FROM admin_user');
            if (admins.length === 0) {
                console.log('❌ No admin users found!');
                // Create default admin
                console.log('Creating default admin...');
                await connection.query(`
                    INSERT INTO admin_user (username, password, name) 
                    VALUES ('admin', 'admin123', 'System Administrator')
                `);
                console.log('✅ Default admin created: admin / admin123');
            } else {
                console.log('✅ Admin users found:');
                admins.forEach(a => console.log(`- User: ${a.username}, Pass: ${a.password}`));
            }
        } catch (e) {
            console.log('❌ Error with admin_user table:', e.message);
        }

        // 2. Check User Table
        console.log('\n--- User Table ---');
        try {
            const [userCols] = await connection.query('SHOW COLUMNS FROM user');
            console.log('Columns:', userCols.map(c => c.Field).join(', '));

            const [users] = await connection.query('SELECT * FROM user LIMIT 5');
            console.log(`Users found: ${users.length}`);
            users.forEach(u => console.log(`- ${u.email} / ${u.password}`));
        } catch (e) {
            console.log('❌ Error with user table:', e.message);
        }

        await connection.end();
    } catch (error) {
        console.error('Database Connection Failed:', error);
    }
}

debugAuth();
