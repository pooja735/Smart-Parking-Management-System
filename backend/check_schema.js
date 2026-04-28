(async () => {
    try {
        const mysql = require('mysql2/promise');
        require('dotenv').config();

        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Connected.');
        const [rows] = await connection.query('SHOW CREATE TABLE slot_type');
        console.log(rows[0]['Create Table']);
        await connection.end();

    } catch (error) {
        console.error('Error:', error);
    }
})();
