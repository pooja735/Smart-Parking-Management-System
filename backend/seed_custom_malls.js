
const mysql = require('mysql2/promise');
require('dotenv').config({ path: __dirname + '/.env' });

async function seedMalls() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        console.log('Connected to database at ', process.env.DB_HOST, process.env.DB_NAME);

        // 1. CLEAR EXISTING DATA
        // We will clear existing slots for these malls to ensure clean slate
        console.log('Clearing existing parking_slot, parking_area, and slot_type data...');
        // Disable FK checks to allow truncation
        await connection.query('SET FOREIGN_KEY_CHECKS = 0');
        await connection.query('TRUNCATE TABLE parking_slot');
        await connection.query('TRUNCATE TABLE parking_area');
        await connection.query('TRUNCATE TABLE slot_type');
        await connection.query('SET FOREIGN_KEY_CHECKS = 1');

        // 2. SEED SLOT TYPES
        console.log('Seeding slot_type table...');
        await connection.query(`
            INSERT INTO slot_type (slot_type_id, type_name, rate_per_hour, description) VALUES
            (1, '2-Wheeler', 30.00, 'Motorcycles and Scooters'),
            (2, '4-Wheeler', 50.00, 'Cars and SUVs')
        `);

        // 3. DEFINE MALL CONFIGURATIONS
        const malls = [
            {
                name: 'Lulu Mall',
                floors: [
                    { level: 'G', type: 1, count: 50 },  // 2-Wheeler
                    { level: '-1', type: 2, count: 50 }, // 4-Wheeler
                    { level: '-2', type: 2, count: 50 }, // 4-Wheeler
                    { level: '-3', type: 2, count: 50 }  // 4-Wheeler
                ]
            },
            {
                name: 'AMR Planet',
                floors: [
                    { level: 'G', type: 1, count: 50 },  // 2-Wheeler
                    { level: '-1', type: 2, count: 50 }  // 4-Wheeler
                ]
            },

            {
                name: 'Inorbit Mall',
                floors: [
                    { level: 'G', type: 1, count: 60 },  // 2-Wheeler (60 slots)
                    { level: '-1', type: 2, count: 60 }, // 4-Wheeler (60 slots)
                    { level: '-2', type: 2, count: 50 }, // 4-Wheeler
                    { level: '-3', type: 2, count: 50 }, // 4-Wheeler
                    { level: '1', type: 2, count: 20 }   // 4-Wheeler (1st Floor)
                ]
            },
            {
                name: 'Forum Mall',
                floors: [
                    { level: 'G', type: 1, count: 50 },  // 2-Wheeler
                    { level: '-1', type: 2, count: 50 }, // 4-Wheeler
                    { level: '-2', type: 2, count: 60 }  // 4-Wheeler (60 slots)
                ]
            }
        ];

        // 4. GENERATE AND INSERT SLOTS & AREAS
        console.log('Generating slots...');

        for (const mall of malls) {
            let totalMallSlots = 0;
            let mallSlots = [];

            // First pass: Calculate total slots and prepare data for this mall
            for (const floor of mall.floors) {
                totalMallSlots += floor.count;
                for (let i = 1; i <= floor.count; i++) {
                    const rowChar = String.fromCharCode(65 + Math.floor((i - 1) / 8)); // A, B, C... 8 slots per row
                    const colNum = ((i - 1) % 8) + 1; // 1 to 8
                    const slotNumber = `${floor.level}-${rowChar}${colNum}`;
                    mallSlots.push([
                        mall.name,
                        floor.level,
                        slotNumber,
                        floor.type,
                        'Available'
                    ]);
                }
            }

            // Insert into parking_area with correct total_slots (satisfying constraint > 0)
            await connection.query(
                `INSERT INTO parking_area (area_name, location, total_floors, total_slots, is_operational) 
                 VALUES (?, ?, ?, ?, ?)`,
                [mall.name, `${mall.name} Complex`, mall.floors.length, totalMallSlots, true]
            );

            // Batch insert slots
            const BATCH_SIZE = 1000;
            for (let i = 0; i < mallSlots.length; i += BATCH_SIZE) {
                const batch = mallSlots.slice(i, i + BATCH_SIZE);
                if (batch.length > 0) {
                    const query = 'INSERT INTO parking_slot (mall_name, floor_location, slot_number, type_id, status) VALUES ?';
                    await connection.query(query, [batch]);
                }
            }

            console.log(`Processed ${mall.name}: ${totalMallSlots} slots`);
        }

        console.log('✅ Database seeded successfully!');

    } catch (error) {
        console.error('❌ Error seeding database:', error);
    } finally {
        if (connection) await connection.end();
    }
}

seedMalls();
