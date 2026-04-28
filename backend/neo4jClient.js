const neo4j = require('neo4j-driver');

let driver;
let enabled = false;

function asNumber(value) {
    if (value == null) return null;
    if (typeof value === 'number') return value;
    if (typeof value === 'object' && typeof value.toNumber === 'function') return value.toNumber();
    return Number(value);
}

function isNeo4jConfigured() {
    return Boolean(process.env.NEO4J_URI && process.env.NEO4J_USER && process.env.NEO4J_PASSWORD);
}

function resolveNeo4jUri(uri) {
    const raw = String(uri || '').trim();
    // Local single-instance Neo4j Desktop should use direct Bolt.
    if (/^neo4j:\/\/(localhost|127\.0\.0\.1)/i.test(raw)) {
        return raw.replace(/^neo4j:\/\//i, 'bolt://');
    }
    return raw;
}

async function connectNeo4j() {
    if (!isNeo4jConfigured()) {
        console.warn('ℹ️ Neo4j env not set. Graph features are disabled.');
        enabled = false;
        return { enabled };
    }
    if (driver) return { enabled: true };

    const uri = resolveNeo4jUri(process.env.NEO4J_URI);
    driver = neo4j.driver(uri, neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD));
    await driver.verifyConnectivity();
    enabled = true;
    console.log('✅ Connected to Neo4j successfully');
    return { enabled };
}

function neo4jReady() {
    return enabled && Boolean(driver);
}

function getSession(mode = 'WRITE') {
    if (!driver) throw new Error('Neo4j not connected');
    return driver.session({ defaultAccessMode: mode });
}

async function syncParkingLayout(slots) {
    if (!neo4jReady()) return { synced: 0, skipped: true };
    const session = getSession('WRITE');
    try {
        await session.executeWrite(async (tx) => {
            for (const s of slots) {
                await tx.run(
                    `
                    MERGE (mall:Mall {name: $mall_name})
                    MERGE (floor:Floor {id: $floor_id})
                    SET floor.name = $floor_location
                    MERGE (mall)-[:HAS_FLOOR]->(floor)
                    MERGE (slot:Slot {slot_id: $slot_id})
                    SET slot.slot_number = $slot_number,
                        slot.type_id = $type_id,
                        slot.status = $status
                    MERGE (floor)-[:HAS_SLOT]->(slot)
                    `,
                    {
                        slot_id: Number(s.slot_id),
                        mall_name: s.mall_name || 'Unknown Mall',
                        floor_id: `${s.mall_name || 'Unknown Mall'}::${s.floor_location || 'Unknown Floor'}`,
                        floor_location: s.floor_location || 'Unknown Floor',
                        slot_number: s.slot_number || '',
                        type_id: Number(s.type_id || 0),
                        status: s.status || 'Unknown'
                    }
                );
            }
        });
        return { synced: slots.length };
    } finally {
        await session.close();
    }
}

async function syncVisits(rows) {
    if (!neo4jReady()) return { synced: 0, skipped: true };
    const session = getSession('WRITE');
    try {
        await session.executeWrite(async (tx) => {
            for (const r of rows) {
                const vehicleNumber = String(r.vehicle_number || '').trim();
                if (!vehicleNumber) continue;

                // Resolve the best display name:
                // display_name comes from MySQL COALESCE(user.name, NULLIF(guest_name,'Guest'), 'Walk-in')
                const resolvedDisplayName = r.display_name || 'Walk-in';

                await tx.run(
                    `
                    MERGE (vehicle:Vehicle {number: $vehicle_number})
                    SET vehicle.vehicle_type = coalesce($vehicle_type, vehicle.vehicle_type),
                        vehicle.vehicle_name = coalesce($vehicle_name, vehicle.vehicle_name),
                        vehicle.vehicle_color = coalesce($vehicle_color, vehicle.vehicle_color)

                    MERGE (mall:Mall {name: $mall_name})
                    MERGE (floor:Floor {id: $floor_id})
                    SET floor.name = $floor_location
                    MERGE (mall)-[:HAS_FLOOR]->(floor)
                    MERGE (slot:Slot {slot_id: $slot_id})
                    SET slot.slot_number = $slot_number,
                        slot.type_id = $type_id
                    MERGE (floor)-[:HAS_SLOT]->(slot)

                    MERGE (visit:Visit {log_id: $log_id})
                    SET visit.status = $log_status,
                        visit.entry_time = $entry_time,
                        visit.exit_time = $exit_time,
                        visit.guest_name = $guest_name,
                        visit.display_name = $display_name
                    MERGE (vehicle)-[:VISITED]->(visit)
                    MERGE (visit)-[:AT_SLOT]->(slot)
                    MERGE (visit)-[:AT_MALL]->(mall)
                    `,
                    {
                        log_id: Number(r.log_id),
                        vehicle_number: vehicleNumber,
                        vehicle_type: r.vehicle_type || null,
                        vehicle_name: r.vehicle_name || null,
                        vehicle_color: r.vehicle_color || null,
                        mall_name: r.mall_name || 'Unknown Mall',
                        floor_id: `${r.mall_name || 'Unknown Mall'}::${r.floor_location || 'Unknown Floor'}`,
                        floor_location: r.floor_location || 'Unknown Floor',
                        slot_id: Number(r.slot_id),
                        slot_number: r.slot_number || '',
                        type_id: Number(r.type_id || 0),
                        log_status: r.log_status || 'Unknown',
                        entry_time: r.entry_time ? new Date(r.entry_time).toISOString() : null,
                        exit_time: r.exit_time ? new Date(r.exit_time).toISOString() : null,
                        guest_name: r.guest_name || null,
                        display_name: resolvedDisplayName
                    }
                );

                if (r.user_id) {
                    await tx.run(
                        `
                        MERGE (u:User {user_id: $user_id})
                        SET u.name = coalesce($user_name, u.name)
                        MERGE (vehicle:Vehicle {number: $vehicle_number})
                        MERGE (visit:Visit {log_id: $log_id})
                        MERGE (u)-[:OWNS]->(vehicle)
                        MERGE (u)-[:MADE_VISIT]->(visit)
                        `,
                        {
                            user_id: Number(r.user_id),
                            user_name: r.user_name || null,
                            vehicle_number: vehicleNumber,
                            log_id: Number(r.log_id)
                        }
                    );
                } else if (r.guest_name && r.guest_name.toLowerCase() !== 'guest' && r.guest_name.toLowerCase() !== 'walk-in') {
                    // Walk-in with a real name entered by admin — create a GuestVisitor node
                    await tx.run(
                        `
                        MERGE (g:GuestVisitor {name: $guest_name})
                        MERGE (visit:Visit {log_id: $log_id})
                        MERGE (g)-[:GUEST_VISIT]->(visit)
                        `,
                        {
                            guest_name: resolvedDisplayName,
                            log_id: Number(r.log_id)
                        }
                    );
                }
            }
        });
        return { synced: rows.length };
    } finally {
        await session.close();
    }
}

async function getUserVehiclesAtMall(userId, mallName) {
    if (!neo4jReady()) return [];
    const session = getSession('READ');
    try {
        const result = await session.executeRead((tx) =>
            tx.run(
                `
                MATCH (u:User {user_id: $user_id})-[:OWNS]->(vehicle:Vehicle)-[:VISITED]->(visit:Visit)-[:AT_SLOT]->(s:Slot)<-[:HAS_SLOT]-(f:Floor)<-[:HAS_FLOOR]-(mall:Mall {name: $mall_name})
                RETURN DISTINCT vehicle.number AS vehicle_number
                ORDER BY vehicle_number
                `,
                { user_id: Number(userId), mall_name: mallName }
            )
        );
        return result.records.map((r) => ({ vehicle_number: r.get('vehicle_number') }));
    } finally {
        await session.close();
    }
}

async function getVehicleMalls(vehicleNumber) {
    if (!neo4jReady()) return [];
    const session = getSession('READ');
    try {
        const result = await session.executeRead((tx) =>
            tx.run(
                `
                MATCH (vehicle:Vehicle {number: $vehicle_number})-[:VISITED]->(visit:Visit)-[:AT_SLOT]->(s:Slot)<-[:HAS_SLOT]-(f:Floor)<-[:HAS_FLOOR]-(mall:Mall)
                RETURN mall.name AS mall_name, count(visit) AS visits
                ORDER BY visits DESC, mall_name
                `,
                { vehicle_number: vehicleNumber }
            )
        );
        return result.records.map((r) => ({
            mall_name: r.get('mall_name'),
            visits: asNumber(r.get('visits'))
        }));
    } finally {
        await session.close();
    }
}

async function getMallLayoutTree(mallName) {
    if (!neo4jReady()) return [];
    const session = getSession('READ');
    try {
        const result = await session.executeRead((tx) =>
            tx.run(
                `
                MATCH (mall:Mall {name: $mall_name})-[:HAS_FLOOR]->(floor:Floor)-[:HAS_SLOT]->(slot:Slot)
                RETURN mall.name AS mall_name, floor.name AS floor_name, slot.slot_id AS slot_id, slot.slot_number AS slot_number, slot.status AS status, slot.type_id AS type_id
                ORDER BY floor_name, slot_number
                `,
                { mall_name: mallName }
            )
        );
        return result.records.map((r) => ({
            mall_name: r.get('mall_name'),
            floor_name: r.get('floor_name'),
            slot_id: asNumber(r.get('slot_id')),
            slot_number: r.get('slot_number'),
            status: r.get('status'),
            type_id: asNumber(r.get('type_id'))
        }));
    } finally {
        await session.close();
    }
}

module.exports = {
    connectNeo4j,
    neo4jReady,
    syncParkingLayout,
    syncVisits,
    getUserVehiclesAtMall,
    getVehicleMalls,
    getMallLayoutTree
};

