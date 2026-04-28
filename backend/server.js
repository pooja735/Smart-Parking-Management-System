const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();
const {
    connectMongo,
    insertParkingEvent,
    pingMongo,
    getFloorStatusAnalytics,
    getRecentEvents
} = require('./mongoClient');
const {
    connectNeo4j,
    neo4jReady,
    syncParkingLayout,
    syncVisits,
    getUserVehiclesAtMall,
    getVehicleMalls,
    getMallLayoutTree
} = require('./neo4jClient');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Database connection pool
let db;

async function connectDB() {
    try {
        db = await mysql.createPool({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        // Test connection
        await db.query('SELECT 1');
        console.log('✅ Connected to MySQL database successfully');
    } catch (error) {
        console.error('❌ Database connection error:', error);
        process.exit(1);
    }
}

connectDB();
connectMongo().catch((err) =>
    console.error('❌ Mongo connection error:', err?.message || err, '(set MONGODB_MEMORY_FALLBACK=false to disable in-memory demo)')
);
connectNeo4j().catch((err) => console.error('❌ Neo4j connection error:', err?.message || err));

// ==================== PARKING SLOTS API ====================

// ==================== MALLS API ====================

// Get all unique malls
app.get('/api/malls', async (req, res) => {
    try {
        const [result] = await db.query('SELECT DISTINCT mall_name FROM parking_slot ORDER BY mall_name');
        res.json({ success: true, data: result.map(row => row.mall_name) });
    } catch (error) {
        console.error('Error fetching malls:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch malls' });
    }
});

// ==================== PARKING SLOTS API ====================

// Get slots (filter by mall if provided)
app.get('/api/slots', async (req, res) => {
    try {
        const { mall } = req.query;
        let query = 'SELECT * FROM parking_slot';
        let params = [];

        if (mall) {
            query += ' WHERE mall_name = ?';
            params.push(mall);
        }

        query += ' ORDER BY floor_location, slot_number';
        const [result] = await db.query(query, params);
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Error fetching slots:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch parking slots' });
    }
});

// Get single slot details
app.get('/api/slots/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.query('SELECT * FROM parking_slot WHERE slot_id = ?', [id]);
        if (result.length === 0) {
            return res.status(404).json({ success: false, message: 'Slot not found' });
        }
        res.json({ success: true, data: result[0] });
    } catch (error) {
        console.error('Error fetching slot:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch slot' });
    }
});

// Reserve a parking slot (User)
app.post('/api/reserve', async (req, res) => {
    try {
        const { slotId, userId, vehicleNumber, reservedFrom } = req.body;

        // Check availability
        const [slotCheck] = await db.query(
            'SELECT slot_id, status, mall_name, floor_location, slot_number, type_id FROM parking_slot WHERE slot_id = ?',
            [slotId]
        );
        if (slotCheck.length === 0) return res.status(404).json({ success: false, message: 'Slot not found' });
        if (slotCheck[0].status !== 'Available') {
            const statusMsg = {
                Reserved: 'This slot was just reserved by someone else. Please pick another slot.',
                Occupied: 'This slot is currently occupied. Please pick another slot.',
                Maintenance: 'This slot is under maintenance.',
                Expired: 'This slot has an expired reservation. Please wait a moment and try again.'
            };
            return res.status(400).json({ success: false, message: statusMsg[slotCheck[0].status] || 'Slot is not available' });
        }

        // Prevent double-booking: check if this vehicle already has an active reservation or is currently parked
        if (vehicleNumber) {
            const [existingReservation] = await db.query(
                `SELECT slot_id, status, mall_name, slot_number FROM parking_slot 
                 WHERE reservation_vehicle_number = ? AND status IN ('Reserved', 'Occupied')`,
                [vehicleNumber.toUpperCase().trim()]
            );
            if (existingReservation.length > 0) {
                const ex = existingReservation[0];
                return res.status(400).json({
                    success: false,
                    message: `Vehicle ${vehicleNumber} already has an active ${ex.status.toLowerCase()} at Slot ${ex.slot_number} in ${ex.mall_name}. Please cancel or complete that visit first.`
                });
            }
        }

        // Calculate Window
        const fromTime = reservedFrom ? new Date(reservedFrom) : new Date();
        const toTime = new Date(fromTime.getTime() + 15 * 60000); // 15 mins validity

        await db.query(
            `UPDATE parking_slot 
             SET status = 'Reserved', 
                 reserved_from = ?, 
                 reserved_to = ?,
                 reserved_by_user_id = ?,
                 reservation_vehicle_number = ?,
                 last_status_update = NOW()
             WHERE slot_id = ?`,
            [fromTime, toTime, userId || null, vehicleNumber, slotId]
        );

        // Write event to MongoDB so pipeline analytics can update after frontend actions.
        // If Mongo is temporarily unavailable, we don't want to block the MySQL reservation.
        try {
            await insertParkingEvent({
                event_type: 'reserve',
                slot_id: slotId,
                mall_name: slotCheck[0].mall_name,
                floor_location: slotCheck[0].floor_location,
                slot_number: slotCheck[0].slot_number,
                type_id: slotCheck[0].type_id,
                vehicle_number: vehicleNumber,
                user_id: userId || null,
                status_before: slotCheck[0].status,
                status_after: 'Reserved',
                reserved_from: fromTime,
                reserved_to: toTime
            });
        } catch (mongoErr) {
            console.error('Mongo insert failed (reserve):', mongoErr);
        }

        res.json({ success: true, message: 'Reserved successfully', reservedUntil: toTime });
    } catch (error) {
        console.error('Error reserving:', error);
        res.status(500).json({ success: false, message: 'Reservation failed' });
    }
});

// Cancel a reservation (User)
app.delete('/api/user/cancel-reservation/:slotId', async (req, res) => {
    try {
        const { slotId } = req.params;
        const { userId } = req.body;

        // Fetch the slot and verify it belongs to this user and is still Reserved
        const [rows] = await db.query(
            `SELECT slot_id, status, mall_name, floor_location, slot_number, reserved_by_user_id, reservation_vehicle_number
             FROM parking_slot WHERE slot_id = ?`,
            [slotId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Slot not found' });
        }

        const slot = rows[0];

        if (slot.status === 'Occupied') {
            return res.status(400).json({
                success: false,
                message: 'Cannot cancel — your vehicle has already entered the parking. Please exit normally.'
            });
        }

        if (slot.status !== 'Reserved') {
            return res.status(400).json({
                success: false,
                message: `This slot is currently "${slot.status}" and cannot be cancelled.`
            });
        }

        if (userId && slot.reserved_by_user_id && String(slot.reserved_by_user_id) !== String(userId)) {
            return res.status(403).json({
                success: false,
                message: 'You can only cancel your own reservations.'
            });
        }

        // Free the slot back to Available
        await db.query(
            `UPDATE parking_slot
             SET status = 'Available',
                 reserved_from = NULL,
                 reserved_to = NULL,
                 reserved_by_user_id = NULL,
                 reservation_vehicle_number = NULL,
                 last_status_update = NOW()
             WHERE slot_id = ?`,
            [slotId]
        );

        try {
            await insertParkingEvent({
                event_type: 'cancel_reservation',
                slot_id: slotId,
                mall_name: slot.mall_name,
                floor_location: slot.floor_location,
                slot_number: slot.slot_number,
                vehicle_number: slot.reservation_vehicle_number,
                user_id: userId || null,
                status_before: 'Reserved',
                status_after: 'Available'
            });
        } catch (mongoErr) {
            console.error('Mongo insert failed (cancel reservation):', mongoErr);
        }

        res.json({ success: true, message: `Reservation for slot ${slot.slot_number} at ${slot.mall_name} has been cancelled.` });
    } catch (error) {
        console.error('Error cancelling reservation:', error);
        res.status(500).json({ success: false, message: 'Failed to cancel reservation' });
    }
});

// ==================== ADMIN OPERATIONS ====================

// Dashboard Data (Table View)
app.get('/api/admin/dashboard', async (req, res) => {
    try {
        // Fetches all active statuses (Reserved, Occupied, Expired)
        const [result] = await db.query(
            `SELECT 
                u.name as user_name,
                el.user_id as entry_user_id,
                el.guest_name as guest_name,
                el.log_id as log_id,
                COALESCE(el.vehicle_number, ps.reservation_vehicle_number) as vehicle_number,
                ps.slot_id as slot_id,
                ps.slot_number,
                ps.floor_location,
                ps.mall_name,
                ps.status,
                el.entry_time,
                ps.reserved_from,
                ps.reserved_to,
                ps.type_id
             FROM parking_slot ps
             LEFT JOIN entry_log el ON ps.slot_id = el.slot_id AND el.status = 'Active'
             LEFT JOIN user u ON (el.user_id = u.user_id OR ps.reserved_by_user_id = u.user_id)
             WHERE ps.status IN ('Reserved', 'Occupied', 'Expired')
             ORDER BY ps.status DESC, ps.reserved_from ASC`
        );

        const data = result.map((row) => {
            let display_user_name;
            if (row.entry_user_id != null) {
                display_user_name = `${row.user_name || 'User'} (User)`;
            } else if (row.entry_time != null) {
                const g = (row.guest_name || '').trim();
                if (g && g.toLowerCase() !== 'guest') {
                    display_user_name = `${g} (Guest)`;
                } else {
                    display_user_name = 'Walk-in (Guest)';
                }
            } else if (row.user_name) {
                display_user_name = `${row.user_name} (User)`;
            } else {
                display_user_name = 'Walk-in (Guest)';
            }
            return { ...row, display_user_name };
        });

        res.json({ success: true, data });
    } catch (error) {
        console.error('Error fetching dashboard:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch dashboard' });
    }
});

// Admin Vehicle Search
app.get('/api/admin/search-vehicle', async (req, res) => {
    try {
        const { vehicleNumber } = req.query;
        if (!vehicleNumber) {
            return res.status(400).json({ success: false, message: 'Vehicle number required' });
        }

        const [rows] = await db.query(
            `SELECT 
                el.log_id,
                el.vehicle_number,
                el.entry_time,
                el.exit_time,
                el.status as log_status,
                u.name as user_name,
                el.guest_name,
                ps.slot_number,
                ps.floor_location,
                ps.mall_name,
                ps.type_id
             FROM entry_log el
             LEFT JOIN parking_slot ps ON el.slot_id = ps.slot_id
             LEFT JOIN user u ON el.user_id = u.user_id
             WHERE el.vehicle_number LIKE ?
             ORDER BY el.entry_time DESC`,
            [`%${vehicleNumber}%`]
        );

        const data = rows.map(row => {
            let display_name = 'Unknown';
            if (row.user_name) {
                display_name = `${row.user_name} (User)`;
            } else if (row.guest_name && row.guest_name.toLowerCase() !== 'guest') {
                display_name = `${row.guest_name} (Guest)`;
            } else {
                display_name = '(Guest)';
            }
            return { ...row, display_name };
        });

        res.json({ success: true, data });
    } catch (error) {
        console.error('Error searching vehicle:', error);
        res.status(500).json({ success: false, message: 'Search failed' });
    }
});

// Admin Clear Expired Slots
app.post('/api/admin/clear-expired', async (req, res) => {
    try {
        await db.query(
            `UPDATE parking_slot 
             SET status = 'Available', 
                 reserved_from = NULL, 
                 reserved_to = NULL,
                 reserved_by_user_id = NULL,
                 reservation_vehicle_number = NULL,
                 last_status_update = NOW()
             WHERE status = 'Expired'`
        );
        res.json({ success: true, message: 'Expired slots cleared' });
    } catch (error) {
        console.error('Error clearing expired slots:', error);
        res.status(500).json({ success: false, message: 'Failed to clear slots' });
    }
});

// Admin Entry (Auto-find slot)
app.post('/api/entry', async (req, res) => {
    try {
        const { vehicleNumber } = req.body;

        // Find Reserved Slot for this Vehicle
        const [slot] = await db.query(
            `SELECT slot_id, reserved_by_user_id, type_id FROM parking_slot 
             WHERE reservation_vehicle_number = ? AND status = 'Reserved'`,
            [vehicleNumber]
        );

        if (slot.length === 0) {
            return res.status(404).json({ success: false, message: 'No reservation found for this vehicle' });
        }

        const slotId = slot[0].slot_id;
        const userId = slot[0].reserved_by_user_id;
        const slotTypeId = slot[0].type_id;
        const entryTime = new Date();

        // Match admin/manual rows: store the account holder's name in guest_name for reports.
        let guestName = null;
        if (userId) {
            const [userRows] = await db.query('SELECT name FROM user WHERE user_id = ?', [userId]);
            if (userRows.length > 0) guestName = userRows[0].name;
        }
        // Keep guestName as NULL if no real name found — COALESCE in queries will handle display.

        // Same format as admin manual entry: pull type/color from user_vehicle when registered.
        let vehicleDetails;
        const [uvRows] = await db.query(
            `SELECT vehicle_type, vehicle_color FROM user_vehicle 
             WHERE UPPER(TRIM(vehicle_number)) = UPPER(TRIM(?)) LIMIT 1`,
            [vehicleNumber]
        );
        if (uvRows.length > 0) {
            const vt = uvRows[0].vehicle_type || 'Unknown';
            const vc =
                uvRows[0].vehicle_color != null && String(uvRows[0].vehicle_color).trim() !== ''
                    ? uvRows[0].vehicle_color
                    : 'N/A';
            vehicleDetails = `Type: ${vt}, Color: ${vc}`;
        } else {
            const inferred = Number(slotTypeId) === 1 ? '2-Wheeler' : '4-Wheeler';
            vehicleDetails = `Type: ${inferred}, Color: N/A`;
        }

        // Create Entry Log
        await db.query(
            `INSERT INTO entry_log (vehicle_number, slot_id, user_id, entry_time, status, guest_name, vehicle_details) 
             VALUES (?, ?, ?, ?, 'Active', ?, ?)`,
            [vehicleNumber, slotId, userId, entryTime, guestName, vehicleDetails]
        );

        // Update Slot to Occupied
        await db.query(
            `UPDATE parking_slot 
             SET status = 'Occupied', last_status_update = NOW()
             WHERE slot_id = ?`,
            [slotId]
        );

        // Mongo event for aggregation demo
        const [slotDetails] = await db.query(
            'SELECT mall_name, floor_location, slot_number, type_id, status FROM parking_slot WHERE slot_id = ?',
            [slotId]
        );

        try {
            await insertParkingEvent({
                event_type: 'entry',
                slot_id: slotId,
                mall_name: slotDetails?.[0]?.mall_name || null,
                floor_location: slotDetails?.[0]?.floor_location || null,
                slot_number: slotDetails?.[0]?.slot_number || null,
                type_id: slotDetails?.[0]?.type_id || null,
                vehicle_number: vehicleNumber,
                user_id: slot[0].reserved_by_user_id || null,
                guest_name: guestName || null,
                display_name: guestName ? `${guestName} (User)` : 'Walk-in',
                status_before: 'Reserved',
                status_after: 'Occupied',
                entry_time: entryTime
            });
        } catch (mongoErr) {
            console.error('Mongo insert failed (entry):', mongoErr);
        }

        res.json({ success: true, message: 'Vehicle Entry Logged', entryTime });
    } catch (error) {
        console.error('Error entry:', error);
        res.status(500).json({ success: false, message: 'Entry failed' });
    }
});

// Admin Exit (Specific Pricing)
app.post('/api/exit', async (req, res) => {
    try {
        const { vehicleNumber, logId, slotId } = req.body;

        // Find Active Log
        let log = [];
        if (logId) {
            const [rows] = await db.query(`SELECT * FROM entry_log WHERE log_id = ? AND status = 'Active'`, [
                logId
            ]);
            log = rows;
        } else if (vehicleNumber) {
            const [rows] = await db.query(
                `SELECT * FROM entry_log WHERE vehicle_number = ? AND status = 'Active'`,
                [vehicleNumber]
            );
            log = rows;
        }
        if (log.length === 0 && slotId) {
            const [rows] = await db.query(`SELECT * FROM entry_log WHERE slot_id = ? AND status = 'Active'`, [
                slotId
            ]);
            log = rows;
        }

        if (log.length === 0)
            return res.status(404).json({
                success: false,
                message:
                    'Active entry not found for this vehicle. If the vehicle number was edited, please refresh and exit using the Occupancy Board Exit button.'
            });

        const entryTime = new Date(log[0].entry_time);
        const exitTime = new Date();
        const durationMs = exitTime - entryTime;
        const hours = Math.ceil(durationMs / (1000 * 60 * 60));

        // Get Vehicle Type (from Slot)
        const [slot] = await db.query(
            'SELECT type_id, slot_number, floor_location, mall_name, status FROM parking_slot WHERE slot_id = ?',
            [log[0].slot_id]
        );

        // Get Pricing Rules
        const [rules] = await db.query('SELECT * FROM pricing_rules WHERE vehicle_type_id = ?', [slot[0].type_id]);

        // Default Logic if no rule found (Safety) - Fallback based on type_id
        let basePrice = 0, firstHourPrice = 0, extraPrice = 0, extraBlockHours = 1;

        if (rules.length > 0) {
            firstHourPrice = parseFloat(rules[0].base_price);
            extraPrice = parseFloat(rules[0].extra_price);
            extraBlockHours = parseFloat(rules[0].extra_duration_hours);
        } else {
            // Fallback hardcoded if table missing
            if (slot[0].type_id === 1) { // Bike
                firstHourPrice = 10; extraPrice = 10; extraBlockHours = 3;
            } else { // Car
                firstHourPrice = 30; extraPrice = 10; extraBlockHours = 1;
            }
        }

        // Pricing Calculation
        let amount = 0;
        if (hours <= 1) {
            amount = firstHourPrice;
        } else {
            const extraHours = hours - 1;
            const extraBlocks = Math.ceil(extraHours / extraBlockHours);
            amount = firstHourPrice + (extraBlocks * extraPrice);
        }

        // Close Log
        await db.query(`UPDATE entry_log SET exit_time = ?, status = 'Completed', total_amount = ? WHERE log_id = ?`, [exitTime, amount, log[0].log_id]);

        // Free Slot
        await db.query(`UPDATE parking_slot SET status = 'Available', reservation_vehicle_number = NULL, reserved_by_user_id = NULL, reserved_from = NULL, reserved_to = NULL WHERE slot_id = ?`, [log[0].slot_id]);

        // Record Payment (Crucial for Revenue Tracking)
        await db.query(`INSERT INTO Payment (log_id, amount, payment_time) VALUES (?, ?, ?)`, [log[0].log_id, amount, exitTime]);

        // Mongo event for aggregation demo
        try {
            await insertParkingEvent({
                event_type: 'exit',
                slot_id: log[0].slot_id,
                mall_name: slot[0].mall_name,
                floor_location: slot[0].floor_location,
                slot_number: slot[0].slot_number,
                type_id: slot[0].type_id,
                vehicle_number: log[0].vehicle_number,
                log_id: log[0].log_id,
                status_before: slot[0].status,
                status_after: 'Available',
                entry_time: entryTime,
                exit_time: exitTime,
                total_amount: amount
            });
        } catch (mongoErr) {
            console.error('Mongo insert failed (exit):', mongoErr);
        }

        res.json({
            success: true,
            message: 'Exit completed',
            duration: hours + ' hr',
            amount,
            logId: log[0].log_id
        });
    } catch (error) {
        console.error('Error exit:', error);
        res.status(500).json({ success: false, message: 'Exit failed' });
    }
});

// Emergency admin action: force-exit all occupied active logs (useful when vehicle number edits caused mismatches).
app.post('/api/admin/force-exit-occupied', async (req, res) => {
    try {
        const [activeRows] = await db.query(
            `SELECT 
                el.log_id,
                el.slot_id,
                el.vehicle_number,
                el.entry_time,
                ps.type_id,
                ps.slot_number,
                ps.floor_location,
                ps.mall_name,
                ps.status
             FROM entry_log el
             INNER JOIN parking_slot ps ON ps.slot_id = el.slot_id
             WHERE el.status = 'Active' AND ps.status = 'Occupied'`
        );
        const [orphanSlots] = await db.query(
            `SELECT 
                ps.slot_id,
                ps.mall_name,
                ps.floor_location,
                ps.slot_number
             FROM parking_slot ps
             LEFT JOIN entry_log el ON el.slot_id = ps.slot_id AND el.status = 'Active'
             WHERE ps.status = 'Occupied' AND el.log_id IS NULL`
        );

        if (activeRows.length === 0 && orphanSlots.length === 0) {
            return res.json({
                success: true,
                exitedCount: 0,
                clearedOrphanCount: 0,
                failedCount: 0,
                message: 'No occupied entries found'
            });
        }

        let exitedCount = 0;
        let clearedOrphanCount = 0;
        let failedCount = 0;

        for (const row of activeRows) {
            try {
                const entryTime = new Date(row.entry_time);
                const exitTime = new Date();
                const durationMs = exitTime - entryTime;
                const hours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));

                const [rules] = await db.query('SELECT * FROM pricing_rules WHERE vehicle_type_id = ?', [row.type_id]);

                let firstHourPrice = 0;
                let extraPrice = 0;
                let extraBlockHours = 1;

                if (rules.length > 0) {
                    firstHourPrice = parseFloat(rules[0].base_price);
                    extraPrice = parseFloat(rules[0].extra_price);
                    extraBlockHours = parseFloat(rules[0].extra_duration_hours);
                } else if (row.type_id === 1) {
                    firstHourPrice = 10;
                    extraPrice = 10;
                    extraBlockHours = 3;
                } else {
                    firstHourPrice = 30;
                    extraPrice = 10;
                    extraBlockHours = 1;
                }

                const amount =
                    hours <= 1
                        ? firstHourPrice
                        : firstHourPrice + Math.ceil((hours - 1) / extraBlockHours) * extraPrice;

                await db.query(`UPDATE entry_log SET exit_time = ?, status = 'Completed', total_amount = ? WHERE log_id = ?`, [
                    exitTime,
                    amount,
                    row.log_id
                ]);

                await db.query(
                    `UPDATE parking_slot 
                     SET status = 'Available', reservation_vehicle_number = NULL, reserved_by_user_id = NULL, reserved_from = NULL, reserved_to = NULL 
                     WHERE slot_id = ?`,
                    [row.slot_id]
                );

                await db.query(`INSERT INTO Payment (log_id, amount, payment_time) VALUES (?, ?, ?)`, [
                    row.log_id,
                    amount,
                    exitTime
                ]);

                try {
                    await insertParkingEvent({
                        event_type: 'exit',
                        slot_id: row.slot_id,
                        mall_name: row.mall_name,
                        floor_location: row.floor_location,
                        slot_number: row.slot_number,
                        type_id: row.type_id,
                        vehicle_number: row.vehicle_number,
                        log_id: row.log_id,
                        status_before: row.status,
                        status_after: 'Available',
                        entry_time: entryTime,
                        exit_time: exitTime,
                        total_amount: amount
                    });
                } catch (mongoErr) {
                    console.error('Mongo insert failed (force-exit):', mongoErr);
                }

                exitedCount += 1;
            } catch (rowErr) {
                failedCount += 1;
                console.error('Force-exit failed for log:', row.log_id, rowErr);
            }
        }

        // Also clear occupied slots that have no active entry log (orphan rows).
        for (const slot of orphanSlots) {
            try {
                await db.query(
                    `UPDATE parking_slot 
                     SET status = 'Available', reservation_vehicle_number = NULL, reserved_by_user_id = NULL, reserved_from = NULL, reserved_to = NULL 
                     WHERE slot_id = ?`,
                    [slot.slot_id]
                );
                clearedOrphanCount += 1;
            } catch (slotErr) {
                failedCount += 1;
                console.error('Force-clear orphan occupied slot failed:', slot.slot_id, slotErr);
            }
        }

        return res.json({
            success: true,
            exitedCount,
            clearedOrphanCount,
            failedCount,
            message:
                failedCount > 0
                    ? `Exited ${exitedCount} entries, cleared ${clearedOrphanCount} orphan occupied slots. ${failedCount} failed.`
                    : `Exited ${exitedCount} entries and cleared ${clearedOrphanCount} orphan occupied slots.`
        });
    } catch (error) {
        console.error('Error force-exiting occupied entries:', error);
        res.status(500).json({ success: false, message: 'Failed to force-exit occupied entries' });
    }
});

// ==================== ADMIN SLOT MANAGEMENT ====================

// Create new slot
// Create new slot
app.post('/api/admin/slots', async (req, res) => {
    try {
        console.log('Received slot creation request:', req.body);
        const { typeId, slotNumber, floorLocation, mallName, status } = req.body;
        const mallTrim = String(mallName || 'Inorbit Mall').trim();
        const initialStatus = status || 'Available';

        const slotNum = String(slotNumber || '').trim();
        const floor = String(floorLocation || '').trim();
        if (!slotNum || !floor) {
            return res.status(400).json({ success: false, message: 'Slot number and floor are required' });
        }

        // Same logical slot = same mall + floor + slot label (case/whitespace insensitive)
        const [duplicate] = await db.query(
            `SELECT slot_id FROM parking_slot 
             WHERE LOWER(TRIM(COALESCE(mall_name, ''))) = LOWER(TRIM(?))
               AND LOWER(TRIM(COALESCE(floor_location, ''))) = LOWER(TRIM(?))
               AND LOWER(TRIM(COALESCE(slot_number, ''))) = LOWER(TRIM(?))`,
            [mallTrim, floor, slotNum]
        );
        if (duplicate.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Slot "${slotNum}" already exists on floor ${floor} at ${mallTrim}. Choose another number or floor.`
            });
        }

        // Match existing mall row case-insensitively so FK uses the canonical name in DB
        const [mallCheck] = await db.query(
            `SELECT area_name FROM parking_area 
             WHERE LOWER(TRIM(COALESCE(area_name, ''))) = LOWER(TRIM(?))`,
            [mallTrim]
        );

        let mallForSlot = mallTrim;
        if (mallCheck.length === 0) {
            await db.query(
                `INSERT INTO parking_area (area_name, location, total_floors, total_slots, is_operational) 
                 VALUES (?, 'Unknown Location', 5, 100, 1)`,
                [mallTrim]
            );
        } else {
            mallForSlot = mallCheck[0].area_name;
        }

        await db.query(
            `INSERT INTO parking_slot (type_id, slot_number, floor_location, mall_name, status) 
       VALUES (?, ?, ?, ?, ?)`,
            [typeId, slotNum, floor, mallForSlot, initialStatus]
        );

        res.json({ success: true, message: 'Slot created successfully' });
    } catch (error) {
        console.error('Error creating slot:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Slot number already exists for this mall and floor' });
        }
        res.status(500).json({ success: false, message: 'Failed to create slot: ' + error.message });
    }
});

// Update slot
app.put('/api/admin/slots/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { typeId, slotNumber, floorLocation, mallName, status } = req.body;

        const [currentRow] = await db.query('SELECT status FROM parking_slot WHERE slot_id = ?', [id]);
        if (currentRow.length === 0) {
            return res.status(404).json({ success: false, message: 'Slot not found' });
        }
        const currentStatus = currentRow[0].status;
        if (currentStatus === 'Occupied' || currentStatus === 'Reserved') {
            return res.status(400).json({
                success: false,
                message:
                    `Cannot edit this slot while it is "${currentStatus}". ` +
                    'Log the vehicle exit (or let the reservation expire) so the slot becomes Available, then edit.'
            });
        }

        const slotNum = String(slotNumber || '').trim();
        const floor = String(floorLocation || '').trim();
        const mallInput = String(mallName || 'Inorbit Mall').trim();
        if (!slotNum || !floor) {
            return res.status(400).json({ success: false, message: 'Slot number and floor are required' });
        }

        const [dupUpdate] = await db.query(
            `SELECT slot_id FROM parking_slot 
             WHERE LOWER(TRIM(COALESCE(mall_name, ''))) = LOWER(TRIM(?))
               AND LOWER(TRIM(COALESCE(floor_location, ''))) = LOWER(TRIM(?))
               AND LOWER(TRIM(COALESCE(slot_number, ''))) = LOWER(TRIM(?))
               AND slot_id <> ?`,
            [mallInput, floor, slotNum, id]
        );
        if (dupUpdate.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Slot "${slotNum}" already exists on floor ${floor} at ${mallInput}.`
            });
        }

        const [mallRow] = await db.query(
            `SELECT area_name FROM parking_area 
             WHERE LOWER(TRIM(COALESCE(area_name, ''))) = LOWER(TRIM(?))`,
            [mallInput]
        );
        let mallForSlot = mallInput;
        if (mallRow.length > 0) {
            mallForSlot = mallRow[0].area_name;
        } else {
            await db.query(
                `INSERT INTO parking_area (area_name, location, total_floors, total_slots, is_operational) 
                 VALUES (?, 'Unknown Location', 5, 100, 1)`,
                [mallInput]
            );
        }

        await db.query(
            `UPDATE parking_slot 
       SET type_id = ?, slot_number = ?, floor_location = ?, mall_name = ?, status = ?
       WHERE slot_id = ?`,
            [typeId, slotNum, floor, mallForSlot, status, id]
        );

        res.json({ success: true, message: 'Slot updated successfully' });
    } catch (error) {
        console.error('Error updating slot:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Slot number already exists for this mall and floor' });
        }
        res.status(500).json({ success: false, message: 'Failed to update slot' });
    }
});

// Delete slot
app.delete('/api/admin/slots/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await db.query('SELECT status FROM parking_slot WHERE slot_id = ?', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Slot not found' });
        }

        const st = rows[0].status;
        if (st === 'Occupied' || st === 'Reserved') {
            return res.status(400).json({
                success: false,
                message: `Cannot delete this slot: status is "${st}". Free or expire the slot first (only Available, Maintenance, or Expired can be removed).`
            });
        }

        await db.query('DELETE FROM parking_slot WHERE slot_id = ?', [id]);

        res.json({ success: true, message: 'Slot deleted successfully' });
    } catch (error) {
        console.error('Error deleting slot:', error);
        res.status(500).json({ success: false, message: 'Failed to delete slot' });
    }
});

// ==================== TRAFFIC & ANALYTICS ====================

// Get traffic zones
// Get traffic zones (Dynamic Calculation)
// Get traffic zones (Grouped by Mall & Floor)
app.get('/api/traffic', async (req, res) => {
    try {
        const { mall } = req.query;
        let query = `
            SELECT 
                mall_name,
                floor_location,
                COUNT(*) as total_slots,
                SUM(CASE WHEN status = 'Occupied' THEN 1 ELSE 0 END) as occupied_count
            FROM parking_slot
        `;

        let params = [];
        if (mall) {
            query += ` WHERE mall_name = ?`;
            params.push(mall);
        }

        query += ` GROUP BY mall_name, floor_location ORDER BY mall_name, floor_location DESC`;

        const [rows] = await db.query(query, params);

        // Transform into traffic zone format
        const trafficData = rows.map((row, index) => {
            const density = Math.round((row.occupied_count / row.total_slots) * 100);
            return {
                zone_id: index + 1,
                zone_name: `${row.mall_name} - Floor ${row.floor_location}`,
                location: `${row.mall_name} - Lvl ${row.floor_location}`,
                density_level: density,
                total_slots: row.total_slots,
                occupied_slots: row.occupied_count,
                mall_name: row.mall_name
            };
        });

        res.json({ success: true, data: trafficData });
    } catch (error) {
        console.error('Error fetching traffic data:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch traffic data' });
    }
});

// Get statistics
// Get statistics
app.get('/api/stats', async (req, res) => {
    try {
        const [totalSlots] = await db.query('SELECT COUNT(*) as count FROM parking_slot');
        const [availableSlots] = await db.query('SELECT COUNT(*) as count FROM parking_slot WHERE status = "Available"');
        const [occupiedSlots] = await db.query('SELECT COUNT(*) as count FROM parking_slot WHERE status = "Occupied"');
        const [reservedSlots] = await db.query('SELECT COUNT(*) as count FROM parking_slot WHERE status = "Reserved"');
        const [maintenanceSlots] = await db.query('SELECT COUNT(*) as count FROM parking_slot WHERE status = "Maintenance"');
        const [todayRevenue] = await db.query(
            `SELECT COALESCE(SUM(p.amount), 0) as revenue 
             FROM Payment p
             JOIN entry_log el ON p.log_id = el.log_id
             WHERE DATE(p.payment_time) = CURDATE()
             AND el.slot_id IS NOT NULL`
        );
        res.json({
            success: true,
            data: {
                total: totalSlots[0].count,
                available: availableSlots[0].count,
                occupied: occupiedSlots[0].count,
                reserved: reservedSlots[0].count,
                maintenance: maintenanceSlots[0].count,
                todayRevenue: todayRevenue[0].revenue
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch statistics' });
    }
});

// Get Revenue Breakdown
app.get('/api/revenue/breakdown', async (req, res) => {
    try {
        // Group by Mall, Vehicle Type (derived from slot type), Date
        const [rows] = await db.query(`
            SELECT 
                ps.mall_name,
                DATE(p.payment_time) as revenue_date,
                CASE WHEN ps.type_id = 1 THEN 'Bike' ELSE 'Car' END as vehicle_type,
                SUM(p.amount) as total_amount
            FROM Payment p
            JOIN entry_log el ON p.log_id = el.log_id
            JOIN parking_slot ps ON el.slot_id = ps.slot_id
            GROUP BY ps.mall_name, DATE(p.payment_time), ps.type_id
            ORDER BY revenue_date DESC
        `);

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching revenue breakdown:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch revenue breakdown' });
    }
});

// Get recent activity logs
app.get('/api/logs/recent', async (req, res) => {
    try {
        const [result] = await db.query(
            `SELECT e.*, p.slot_number, p.floor_location 
       FROM entry_log e
       JOIN parking_slot p ON e.slot_id = p.slot_id
       ORDER BY e.entry_time DESC
       LIMIT 10`
        );
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Error fetching recent logs:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch logs' });
    }
});

// Get Monthly Revenue Breakdown (By Mall & Vehicle Type)
app.get('/api/revenue/monthly', async (req, res) => {
    try {
        // We aggregate data for the CURRENT MONTH
        const [rows] = await db.query(`
            SELECT 
                ps.mall_name,
                CASE WHEN ps.type_id = 1 THEN 'Bike' ELSE 'Car' END as vehicle_type,
                SUM(p.amount) as total_amount
            FROM Payment p
            JOIN entry_log el ON p.log_id = el.log_id
            JOIN parking_slot ps ON el.slot_id = ps.slot_id
            WHERE MONTH(p.payment_time) = MONTH(CURRENT_DATE())
            AND YEAR(p.payment_time) = YEAR(CURRENT_DATE())
            AND el.slot_id IS NOT NULL
            GROUP BY ps.mall_name, ps.type_id
            ORDER BY ps.mall_name, vehicle_type
        `);

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching monthly revenue:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch monthly revenue' });
    }
});

// ==================== ADMIN AUTHENTICATION ====================

app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const [result] = await db.query(
            'SELECT * FROM admin_user WHERE username = ? AND password = ?',
            [username, password]
        );

        if (result.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        res.json({
            success: true,
            message: 'Login successful',
            admin: {
                id: result[0].admin_id,
                username: result[0].username,
                name: result[0].name
            }
        });
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
});

// ==================== USER AUTHENTICATION ====================

// User Signup
app.post('/api/user/signup', async (req, res) => {
    try {
        const { name, contact, email, password } = req.body;

        // Check if user already exists
        const [existing] = await db.query('SELECT * FROM user WHERE email = ?', [email]);

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Email already registered' });
        }

        // Insert new user
        const [result] = await db.query(
            `INSERT INTO user (name, contact, email, password, gender, dob, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
            [name, contact, email, password, req.body.gender || 'Other', req.body.dob || null]
        );

        res.json({
            success: true,
            message: 'Account created successfully!',
            user: {
                id: result.insertId,
                name,
                email
            }
        });
    } catch (error) {
        console.error('Error during signup:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Email or Contact number already registered' });
        }
        res.status(500).json({ success: false, message: 'Signup failed. Please check your inputs.' });
    }
});

// User Booking History
app.get('/api/user/history/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // 1. Fetch Active Bookings (Status: Reserved or Occupied)
        // We join with entry_log to get entry_time if it exists (for Occupied status)
        const [activeResult] = await db.query(
            `SELECT 
                ps.slot_id, ps.slot_number, ps.floor_location, ps.mall_name, 
                ps.status as slot_status, ps.reserved_from, ps.reserved_to, ps.reservation_vehicle_number,
                el.entry_time, el.log_id
             FROM parking_slot ps
             LEFT JOIN entry_log el ON ps.slot_id = el.slot_id AND el.status = 'Active'
             WHERE ps.reserved_by_user_id = ?
             ORDER BY ps.reserved_from DESC`,
            [userId]
        );

        // 2. Fetch Past History (Completed Logs)
        const [historyResult] = await db.query(
            `SELECT e.*, p.slot_number, p.floor_location, p.mall_name, py.amount
             FROM entry_log e
             JOIN parking_slot p ON e.slot_id = p.slot_id
             LEFT JOIN Payment py ON e.log_id = py.log_id
             WHERE e.user_id = ? AND e.status = 'Completed'
             ORDER BY e.entry_time DESC`,
            [userId]
        );

        res.json({
            success: true,
            data: {
                active: activeResult,
                history: historyResult
            }
        });
    } catch (error) {
        console.error('Error fetching user history:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch history' });
    }
});

// User Login
app.post('/api/user/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const [result] = await db.query(
            'SELECT * FROM user WHERE email = ? AND password = ?',
            [email, password]
        );

        if (result.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        res.json({
            success: true,
            message: 'Login successful',
            user: {
                id: result[0].user_id,
                name: result[0].name,
                email: result[0].email,
                contact: result[0].contact,
                gender: result[0].gender,
                dob: result[0].dob
            }
        });
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
});


// Update User Profile
app.put('/api/user/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, contact, gender, dob } = req.body;

        await db.query(
            `UPDATE user 
             SET name = ?, contact = ?, gender = ?, dob = ?
             WHERE user_id = ?`,
            [name, contact, gender, dob, id]
        );

        const [userData] = await db.query('SELECT * FROM user WHERE user_id = ?', [id]);

        if (userData.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: {
                id: userData[0].user_id,
                name: userData[0].name,
                email: userData[0].email,
                contact: userData[0].contact,
                gender: userData[0].gender,
                dob: userData[0].dob
            }
        });
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ success: false, message: 'Profile update failed' });
    }
});

// Delete User Account
app.delete('/api/user/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Release any reserved slots by this user
        await db.query(
            `UPDATE parking_slot 
             SET status = 'Available', 
                 reserved_from = NULL, 
                 reserved_to = NULL,
                 reserved_by_user_id = NULL,
                 reservation_vehicle_number = NULL,
                 last_status_update = NOW()
             WHERE reserved_by_user_id = ?`,
            [id]
        );

        // 2. Delete User Vehicles FIRST as they depend on the user but don't hold global history
        await db.query('DELETE FROM user_vehicle WHERE user_id = ?', [id]);

        // 3. Keep Entry Logs and Payments intact for history, just detach the user
        await db.query('UPDATE entry_log SET user_id = NULL WHERE user_id = ?', [id]);

        // 5. Delete User
        const [result] = await db.query('DELETE FROM user WHERE user_id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.json({ success: true, message: 'Account deleted permanently' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ success: false, message: 'Failed to delete account' });
    }
});

// ==================== USER VEHICLES API ====================


// Add a new vehicle
// Add a new vehicle
app.post('/api/user/vehicles', async (req, res) => {
    try {
        const { userId, type, name, number, color } = req.body;

        // Check if vehicle number already exists for ANY user
        const [existing] = await db.query('SELECT * FROM user_vehicle WHERE vehicle_number = ?', [number]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Vehicle number already registered by another user' });
        }

        await db.query(
            `INSERT INTO user_vehicle (user_id, vehicle_type, vehicle_name, vehicle_number, vehicle_color, created_at) 
             VALUES (?, ?, ?, ?, ?, NOW())`,
            [userId, type, name, number, color || null]
        );

        res.json({ success: true, message: 'Vehicle added successfully' });
    } catch (error) {
        console.error('Error adding vehicle:', error);
        res.status(500).json({ success: false, message: 'Failed to add vehicle' });
    }
});

// Update vehicle
app.put('/api/user/vehicles/:id', async (req, res) => {
    return res.status(400).json({
        success: false,
        message:
            'Editing vehicle details is disabled. Please delete this vehicle and add it again with the correct details.'
    });
});

// Delete vehicle
app.delete('/api/user/vehicles/:id', async (req, res) => {
    try {
        const { id } = req.params;

        await db.query('DELETE FROM user_vehicle WHERE vehicle_id = ?', [id]);

        res.json({ success: true, message: 'Vehicle deleted successfully' });
    } catch (error) {
        console.error('Error deleting vehicle:', error);
        res.status(500).json({ success: false, message: 'Failed to delete vehicle' });
    }
});

// Get user vehicles
app.get('/api/user/vehicles/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const [result] = await db.query(
            'SELECT * FROM user_vehicle WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Error fetching user vehicles:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch vehicles' });
    }
});

// ==================== PRICING API ====================

app.get('/api/pricing', async (req, res) => {
    try {
        const [rules] = await db.query('SELECT * FROM pricing_rules ORDER BY vehicle_type_id');

        let rates = {};

        if (rules.length > 0) {
            // Find Bike (1) and Car (2)
            const bike = rules.find(r => r.vehicle_type_id === 1);
            const car = rules.find(r => r.vehicle_type_id === 2);

            rates = {
                twoWheeler: {
                    base: bike ? parseFloat(bike.base_price) : 10,
                    extra: bike ? parseFloat(bike.extra_price) : 10,
                    duration: bike ? parseFloat(bike.extra_duration_hours) : 3,
                    description: bike ? bike.description : "1st Hr: ₹10, then +₹10 per 3 hrs"
                },
                fourWheeler: {
                    base: car ? parseFloat(car.base_price) : 30,
                    extra: car ? parseFloat(car.extra_price) : 10,
                    duration: car ? parseFloat(car.extra_duration_hours) : 1,
                    description: car ? car.description : "1st Hr: ₹30, then +₹10/hr"
                }
            };
        } else {
            // Fallback
            rates = {
                twoWheeler: {
                    base: 10,
                    extra: 10,
                    duration: 3,
                    description: "1st Hr: ₹10, then +₹10 per 3 hrs (Fallback)"
                },
                fourWheeler: {
                    base: 30,
                    extra: 10,
                    duration: 1,
                    description: "1st Hr: ₹30, then +₹10/hr (Fallback)"
                }
            };
        }

        res.json({
            success: true,
            rates
        });
    } catch (error) {
        console.error('Error fetching pricing:', error);
        res.status(500).json({ success: false, message: 'Pricing unavailable' });
    }
});

// ==================== AUTO-EXPIRY CHECK ====================

// ==================== MANUAL ENTRY API ====================

app.post('/api/admin/entry', async (req, res) => {
    try {
        const { slotId, vehicleNumber, vehicleType, guestName, vehicleColor } = req.body;

        if (!slotId || !vehicleNumber) {
            return res.status(400).json({ success: false, message: 'Slot ID and Vehicle Number are required' });
        }

        // Check if slot is available
        const [slot] = await db.query('SELECT status, mall_name, floor_location, slot_number, type_id FROM parking_slot WHERE slot_id = ?', [slotId]);
        if (slot.length === 0 || slot[0].status !== 'Available') {
            return res.status(400).json({ success: false, message: 'Slot is not available' });
        }

        // Check if vehicle is already parked (active entry log)
        const [activeLog] = await db.query(
            "SELECT * FROM entry_log WHERE vehicle_number = ? AND status = 'Active'",
            [vehicleNumber]
        );
        if (activeLog.length > 0) {
            return res.status(400).json({ success: false, message: 'Vehicle is already parked elsewhere' });
        }

        // Insert into entry_log (Manual/Guest Entry)
        // Storing type/color in vehicle_details as JSON-like or simple string
        const details = `Type: ${vehicleType}, Color: ${vehicleColor || 'N/A'}`;

        await db.query(
            `INSERT INTO entry_log (slot_id, vehicle_number, entry_time, status, guest_name, vehicle_details) 
             VALUES (?, ?, NOW(), 'Active', ?, ?)`,
            [slotId, vehicleNumber, guestName ? guestName.trim() : null, details]
        );

        // Update Slot Status
        await db.query(
            `UPDATE parking_slot 
             SET status = 'Occupied', 
                 reserved_from = NOW(), 
                 reservation_vehicle_number = ?,
                 last_status_update = NOW()
             WHERE slot_id = ?`,
            [vehicleNumber, slotId]
        );

        try {
            const trimmedGuestName = guestName ? guestName.trim() : null;
            await insertParkingEvent({
                event_type: 'admin_entry',
                slot_id: slotId,
                mall_name: slot[0].mall_name,
                floor_location: slot[0].floor_location,
                slot_number: slot[0].slot_number,
                type_id: slot[0].type_id,
                vehicle_number: vehicleNumber,
                status_before: slot[0].status,
                status_after: 'Occupied',
                guest_name: trimmedGuestName || null,
                display_name: trimmedGuestName ? `${trimmedGuestName} (Guest)` : 'Walk-in (Guest)'
            });
        } catch (mongoErr) {
            console.error('Mongo insert failed (admin_entry):', mongoErr);
        }

        res.json({ success: true, message: 'Manual entry logged successfully' });

    } catch (error) {
        console.error('Error in manual entry:', error);
        res.status(500).json({ success: false, message: 'Failed to process manual entry' });
    }
});

// ==================== MONGODB DEMO (Review 2) ====================

// Verify MongoDB connectivity
app.get('/api/mongo/ping', async (req, res) => {
    try {
        const data = await pingMongo();
        res.json({ success: true, data });
    } catch (error) {
        console.error('Error pinging Mongo:', error);
        res.status(500).json({ success: false, message: 'Mongo ping failed' });
    }
});

// Aggregation pipeline demo:
// $match -> $group -> $project
app.get('/api/mongo/analytics', async (req, res) => {
    try {
        const { mall, sinceHours } = req.query;
        const data = await getFloorStatusAnalytics({ mall, sinceHours });
        res.json({ success: true, data });
    } catch (error) {
        console.error('Error fetching Mongo analytics:', error);
        res.status(500).json({ success: false, message: 'Mongo analytics failed' });
    }
});

app.get('/api/mongo/events/recent', async (req, res) => {
    try {
        const { limit } = req.query;
        const events = await getRecentEvents(limit);
        res.json({ success: true, data: events });
    } catch (error) {
        console.error('Error fetching recent Mongo events:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch Mongo events' });
    }
});

// ==================== NEO4J GRAPH APIs ====================

// Sync Mall -> Floor -> Slot tree from MySQL parking_slot.
app.post('/api/neo4j/sync/layout', async (req, res) => {
    try {
        if (!neo4jReady()) {
            return res.status(400).json({
                success: false,
                message: 'Neo4j is not connected. Set NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD and restart backend.'
            });
        }
        const [slots] = await db.query(
            `SELECT slot_id, mall_name, floor_location, slot_number, type_id, status 
             FROM parking_slot`
        );
        const out = await syncParkingLayout(slots);
        res.json({ success: true, message: 'Neo4j layout synced', ...out });
    } catch (error) {
        console.error('Neo4j layout sync failed:', error);
        res.status(500).json({ success: false, message: 'Neo4j layout sync failed' });
    }
});

// Sync visits graph from entry_log (+ vehicle/user metadata).
app.post('/api/neo4j/sync/visits', async (req, res) => {
    try {
        if (!neo4jReady()) {
            return res.status(400).json({
                success: false,
                message: 'Neo4j is not connected. Set NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD and restart backend.'
            });
        }
        const [rows] = await db.query(
            `SELECT 
                el.log_id,
                el.user_id,
                u.name AS user_name,
                el.guest_name,
                COALESCE(
                    u.name,
                    NULLIF(NULLIF(TRIM(el.guest_name), 'Guest'), 'Walk-in'),
                    'Walk-in'
                ) AS display_name,
                el.slot_id,
                el.vehicle_number,
                el.entry_time,
                el.exit_time,
                el.status AS log_status,
                ps.mall_name,
                ps.floor_location,
                ps.slot_number,
                ps.type_id,
                uv.vehicle_type,
                uv.vehicle_name,
                uv.vehicle_color
             FROM entry_log el
             LEFT JOIN user u ON u.user_id = el.user_id
             LEFT JOIN parking_slot ps ON ps.slot_id = el.slot_id
             LEFT JOIN user_vehicle uv ON UPPER(TRIM(uv.vehicle_number)) = UPPER(TRIM(el.vehicle_number))
             WHERE el.vehicle_number IS NOT NULL`
        );
        const out = await syncVisits(rows);
        res.json({ success: true, message: 'Neo4j visits synced', ...out });
    } catch (error) {
        console.error('Neo4j visit sync failed:', error);
        res.status(500).json({ success: false, message: 'Neo4j visit sync failed' });
    }
});

// Use case 1A: all vehicles a user parked at a mall.
app.get('/api/neo4j/user/:userId/mall/:mallName/vehicles', async (req, res) => {
    try {
        if (!neo4jReady()) {
            return res.status(400).json({ success: false, message: 'Neo4j is not connected' });
        }
        const data = await getUserVehiclesAtMall(req.params.userId, decodeURIComponent(req.params.mallName));
        res.json({ success: true, data });
    } catch (error) {
        console.error('Neo4j query failed (user mall vehicles):', error);
        res.status(500).json({ success: false, message: 'Neo4j query failed' });
    }
});

// Use case 1B: malls where a vehicle appears.
app.get('/api/neo4j/vehicle/:vehicleNumber/malls', async (req, res) => {
    try {
        if (!neo4jReady()) {
            return res.status(400).json({ success: false, message: 'Neo4j is not connected' });
        }
        const data = await getVehicleMalls(req.params.vehicleNumber);
        res.json({ success: true, data });
    } catch (error) {
        console.error('Neo4j query failed (vehicle malls):', error);
        res.status(500).json({ success: false, message: 'Neo4j query failed' });
    }
});

// Use case 2: mall -> floors -> slots tree.
app.get('/api/neo4j/layout/:mallName', async (req, res) => {
    try {
        if (!neo4jReady()) {
            return res.status(400).json({ success: false, message: 'Neo4j is not connected' });
        }
        const rows = await getMallLayoutTree(decodeURIComponent(req.params.mallName));
        const floors = {};
        for (const row of rows) {
            if (!floors[row.floor_name]) floors[row.floor_name] = [];
            floors[row.floor_name].push({
                slot_id: row.slot_id,
                slot_number: row.slot_number,
                status: row.status,
                type_id: row.type_id
            });
        }
        res.json({
            success: true,
            data: {
                mall: decodeURIComponent(req.params.mallName),
                floors
            }
        });
    } catch (error) {
        console.error('Neo4j query failed (layout tree):', error);
        res.status(500).json({ success: false, message: 'Neo4j query failed' });
    }
});

// Auto-expire reservations every 30 seconds:
// If a user reserved a slot but did not arrive within 15 minutes, free it back to Available
// so other users can book it immediately. No admin action required.
setInterval(async () => {
    try {
        const [result] = await db.query(
            `UPDATE parking_slot 
             SET status = 'Available',
                 reserved_from = NULL,
                 reserved_to = NULL,
                 reserved_by_user_id = NULL,
                 reservation_vehicle_number = NULL,
                 last_status_update = NOW()
             WHERE status = 'Reserved' 
             AND reserved_to < NOW()`
        );
        if (result.affectedRows > 0) {
            console.log('Auto-expired ' + result.affectedRows + ' reservation(s) back to Available');
        }
    } catch (error) {
        console.error('Error auto-expiring reservations:', error);
    }
}, 30000);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Server is running', timestamp: new Date() });
});

// Start server with automatic port fallback if the requested port is in use
const MAX_PORT_RETRIES = 5;

function startServer(port, retriesLeft) {
    // Ensure port is always a number to prevent string concatenation bug (e.g. '5000' + 1 = '50001')
    const numPort = Number(port);
    const server = app.listen(numPort, () => {
        console.log(`🚀 Server is running on http://localhost:${numPort}`);
        console.log(`📊 API endpoints available at http://localhost:${numPort}/api`);
    });

    server.on('error', (err) => {
        if (err && err.code === 'EADDRINUSE' && retriesLeft > 0) {
            console.warn(`Port ${numPort} is already in use. Trying port ${numPort + 1}...`);
            setTimeout(() => startServer(numPort + 1, retriesLeft - 1), 300);
        } else {
            console.error('Server failed to start:', err);
            process.exit(1);
        }
    });
}

startServer(PORT, MAX_PORT_RETRIES);
