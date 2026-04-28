const mysql = require('mysql2/promise');
require('dotenv').config();

const malls = [
    {
        name: 'Forum Nexus',
        floors: ['G', '-1'],
        numSlots: 30
    },
    {
        name: 'GVK One',
        floors: ['G'],
        numSlots: 40
    },
    {
        name: 'City Center',
        floors: ['G', '-1', '-2'],
        numSlots: 25
    },
    {
        name: 'Inorbit Mall',
        floors: ['G', '-1', '-2'],
        numSlots: 35
    }
];

async function seedMalls() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || 'password',
            database: process.env.DB_NAME || 'smart_parking'
        });

        console.log('Connected to database.');

        // Helper to clear existing data for a mall to avoid FK errors
        const clearMallData = async (mallName) => {
            console.log(`Clearing data for ${mallName}...`);
            // 1. Delete Payments linked to logs for this mall
            await connection.query(`
                DELETE FROM Payment 
                WHERE log_id IN (
                    SELECT log_id FROM entry_log WHERE slot_id IN (
                        SELECT slot_id FROM parking_slot WHERE mall_name = ?
                    )
                )
            `, [mallName]);

            // 2. Delete Logs linked to slots for this mall
            await connection.query(`
                DELETE FROM entry_log 
                WHERE slot_id IN (
                    SELECT slot_id FROM parking_slot WHERE mall_name = ?
                )
            `, [mallName]);

            // 3. Delete Slots
            await connection.query('DELETE FROM parking_slot WHERE mall_name = ?', [mallName]);
        };

        const generateSlots = (mallConfig) => {
            let values = [];
            const { name: mallName, floors, numSlots } = mallConfig;

            floors.forEach(floor => {
                // Logic: G = Bikes (Type 1), Others (-1, -2) = Cars (Type 2)
                // However, user might want a mix, but request was:
                // "keep only g floors for bikes and -1 and -2 for cars"

                const isBikeFloor = floor === 'G';
                const typeId = isBikeFloor ? 1 : 2;
                const slotPrefix = typeId === 1 ? 'B' : 'C';

                for (let s = 1; s <= numSlots; s++) {
                    const slotNumber = `${floor}-${slotPrefix}${s}`;
                    values.push(`(${typeId}, '${slotNumber}', '${floor}', '${mallName}', 'Available', NOW())`);
                }
            });
            return values;
        };

        for (const mall of malls) {
            await clearMallData(mall.name);

            console.log(`Seeding ${mall.name} (Floors: ${mall.floors.join(', ')})...`);
            const values = generateSlots(mall);

            if (values.length > 0) {
                const query = `INSERT INTO parking_slot (type_id, slot_number, floor_location, mall_name, status, last_status_update) VALUES ${values.join(',')}`;
                await connection.query(query);
            }
        }

        console.log('✅ Successfully seeded malls with G/-1/-2 structure!');

    } catch (error) {
        console.error('❌ Error seeding malls:', error);
    } finally {
        if (connection) await connection.end();
    }
}

seedMalls();
