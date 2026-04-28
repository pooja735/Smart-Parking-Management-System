require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });
    const [r] = await conn.query(
        "UPDATE parking_slot SET status='Available', reserved_from=NULL, reserved_to=NULL, reserved_by_user_id=NULL, reservation_vehicle_number=NULL, last_status_update=NOW() WHERE status='Expired' OR (status='Reserved' AND reserved_to < NOW())"
    );
    console.log('Cleared stuck Expired/overdue Reserved slots:', r.affectedRows);
    await conn.end();
})();
