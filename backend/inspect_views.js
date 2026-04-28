const mysql = require('mysql2/promise');
require('dotenv').config();

const views = [
    'vw_active_sessions',
    'vw_available_slots',
    'vw_daily_revenue',
    'vw_occupancy_status',
    'vw_traffic_dashboard'
];

async function inspectViews() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Connected to DB.');

        for (const viewName of views) {
            console.log(`\n--- Inspecting VIEW: ${viewName} ---`);
            try {
                const [result] = await connection.query(`SHOW CREATE VIEW ${viewName}`);
                // result[0]['Create View'] contains the SQL definition
                console.log(result[0]['Create View']);
            } catch (error) {
                console.error(`❌ Error reading view ${viewName}:`, error.message);
            }
        }

    } catch (error) {
        console.error('Database connection error:', error);
    } finally {
        if (connection) await connection.end();
    }
}

inspectViews();
