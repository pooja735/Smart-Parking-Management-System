const mysql = require('mysql2/promise');
require('dotenv').config();

async function clearLogs() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Connected to DB...');

        // Clear payments first
        const paymentQuery = `
            DELETE FROM Payment 
            WHERE log_id IN (
                SELECT log_id FROM entry_log WHERE slot_id IN (
                    SELECT slot_id FROM parking_slot WHERE mall_name = 'Inorbit Mall'
                )
            )
        `;
        const [paymentResult] = await connection.query(paymentQuery);
        console.log(`Deleted ${paymentResult.affectedRows} payments.`);

        // Clear active logs for Inorbit Mall slots next
        const query = `
            DELETE FROM entry_log 
            WHERE slot_id IN (
                SELECT slot_id FROM parking_slot WHERE mall_name = 'Inorbit Mall'
            )
        `;

        const [result] = await connection.query(query);
        console.log(`Deleted ${result.affectedRows} logs for Inorbit Mall slots.`);

        // Now clear those slots
        const [slotsResult] = await connection.query("DELETE FROM parking_slot WHERE mall_name = 'Inorbit Mall'");
        console.log(`Deleted ${slotsResult.affectedRows} slots for Inorbit Mall.`);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        if (connection) await connection.end();
    }
}

clearLogs();
