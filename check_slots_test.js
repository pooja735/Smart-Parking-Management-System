const mysql = require('mysql2');
require('dotenv').config({ path: __dirname + '/backend/.env' });

const connection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

connection.query('SELECT mall_name, floor_location, slot_number FROM parking_slot ORDER BY slot_id DESC LIMIT 40', (err, results) => {
    if (err) console.error(err);
    else console.log(results);
    connection.end();
});
