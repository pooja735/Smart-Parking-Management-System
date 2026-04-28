const mysql = require('mysql2/promise');
require('dotenv').config();

async function debugUserSchema() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log(`Connected to ${process.env.DB_NAME}`);

        console.log('\n--- User Table Columns & Constraints ---');
        const [cols] = await connection.query('DESCRIBE user');
        cols.forEach(c => console.log(`${c.Field}: Type=${c.Type}, Null=${c.Null}, Key=${c.Key}, Default=${c.Default}, Extra=${c.Extra}`));

        console.log('\n--- Attempting Test Insert ---');
        const testUser = {
            name: 'Test Signup 1',
            email: `test_signup_${Date.now()}@example.com`,
            contact: '9998887776',
            password: 'password123',
            gender: 'Female',
            dob: '1995-05-20'
        };

        try {
            const [res] = await connection.query(
                `INSERT INTO user (name, contact, email, password, gender, dob, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, NOW())`,
                [testUser.name, testUser.contact, testUser.email, testUser.password, testUser.gender, testUser.dob]
            );
            console.log('✅ Test Insert SUCCESS! ID:', res.insertId);

            // Cleanup
            await connection.query('DELETE FROM user WHERE user_id = ?', [res.insertId]);
        } catch (insertErr) {
            console.log('❌ Test Insert FAILED:', insertErr.message);
            console.log('SQL State:', insertErr.sqlState);
            console.log('Code:', insertErr.code);
        }

        await connection.end();
    } catch (error) {
        console.error('Connection Error:', error);
    }
}

debugUserSchema();
