const mysql = require('mysql2/promise');
require('dotenv').config();

const API_BASE = 'http://localhost:5000/api';

async function debugFlow() {
    console.log('--- Debugging Vehicle Flow ---');

    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        // 1. Check for any usage
        const [users] = await connection.query('SELECT * FROM user');
        console.log(`Users in DB: ${users.length}`);

        if (users.length === 0) {
            console.log('❌ NO USERS FOUND! User must signup first.');
            return;
        }

        const user = users[users.length - 1]; // Use last user
        console.log(`Using User: ${user.name} (ID: ${user.user_id})`);

        // 2. Add Vehicle via fetch
        const vNum = `TST-${Date.now().toString().slice(-4)}`;
        console.log(`Adding Vehicle: ${vNum}`);

        const addRes = await fetch(`${API_BASE}/user/vehicles`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: user.user_id,
                type: '4-Wheeler',
                name: 'Debug Test Car',
                number: vNum
            })
        });
        const addData = await addRes.json();
        console.log('API Add Result:', addData);

        // 3. Verify in DB
        const [vehs] = await connection.query('SELECT * FROM user_vehicle WHERE user_id = ?', [user.user_id]);
        console.log(`DB Vehicles Count: ${vehs.length}`);
        vehs.forEach(v => console.log(`- ${v.vehicle_number} (Type: ${v.vehicle_type})`));

        if (vehs.find(v => v.vehicle_number === vNum)) {
            console.log('✅ Vehicle successfully added to DB.');
        } else {
            console.log('❌ Vehicle NOT found in DB!');
        }

    } catch (err) {
        console.error('Debug Error:', err);
    } finally {
        if (connection) await connection.end();
    }
}

debugFlow();
