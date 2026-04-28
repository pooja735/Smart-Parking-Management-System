const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixSchemaArea() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        console.log('Connected.');

        console.log('Applying Foreign Key constraints Area...');

        // 3. Link parking_slot to parking_area
        try {
            // ensure area_name is unique or indexable
            await connection.query(`ALTER TABLE parking_area ADD UNIQUE INDEX idx_area_name (area_name)`);
        } catch (e) { console.log('Index exists..'); }

        try {
            await connection.query(`
                ALTER TABLE parking_slot
                ADD CONSTRAINT fk_slot_area
                FOREIGN KEY (mall_name) REFERENCES parking_area(area_name)
                ON UPDATE CASCADE ON DELETE CASCADE;
            `);
            console.log('✅ Added FK: parking_slot(mall_name) -> parking_area(area_name)');
        } catch (e) { console.log('⚠️ Could not add area FK:', e.message); }


    } catch (error) {
        console.error('Error:', error);
    } finally {
        if (connection) await connection.end();
    }
}

fixSchemaArea();
