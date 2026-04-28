const { MongoClient } = require('mongodb');

let mongoClient;
let mongoDb;

/** When Atlas cannot be reached (firewall / TLS), demo APIs still work; data clears on restart. */
let useMemoryFallback = false;
let memoryEvents = [];

/** Serialize connect / disconnect / reconnect so parallel API requests cannot stomp the same client. */
let mongoLifecycleChain = Promise.resolve();

function runSerializedMongo(fn) {
    const p = mongoLifecycleChain.then(() => fn(), () => fn());
    mongoLifecycleChain = p.catch(() => {});
    return p;
}

/** Ensure Atlas-friendly query params (avoid URL parsing — passwords may contain reserved chars). */
function normalizeMongoUri(uri) {
    if (!uri) return uri;
    let out = uri.trim();
    const sep = out.includes('?') ? '&' : '?';
    if (!/retryWrites=/.test(out)) out += `${sep}retryWrites=true`;
    if (!/[?&]w=/.test(out)) out += '&w=majority';
    return out;
}

function isTlsHandshakeFailure(err) {
    let e = err;
    const chunks = [];
    for (let i = 0; i < 8 && e; i++) {
        if (e.message) chunks.push(e.message);
        e = e.cause;
    }
    const s = chunks.join(' ');
    return /SSL|TLS|tlsv1 alert|ERR_SSL|certificate|internal error/i.test(s);
}

/** Wrong client / pool after another request reconnected underneath us. Must retry, not throw. */
function isStaleMongoClientError(err) {
    const name = String(err?.name || '');
    const msg = String(err?.message || '');
    return /TopologyClosed|PoolClosed|topology was destroyed|closed connection pool/i.test(name + msg);
}

/**
 * True TLS / network drops worth forcing a new socket. Omit MongoServerSelectionError — Atlas often
 * hits brief selection timeouts; reconnecting on every one caused parallel routes to stomp the client.
 */
function isMongoPoolOrTlsError(err) {
    if (isStaleMongoClientError(err)) return false;
    const msg = String(err?.message || '');
    return (
        isTlsHandshakeFailure(err) ||
        /PoolCleared|pool was cleared|ResetPool|MongoNetworkError/i.test(msg)
    );
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function disconnectMongoSafe() {
    const c = mongoClient;
    mongoClient = undefined;
    mongoDb = undefined;
    if (!c) return;
    try {
        await c.close();
    } catch {
        /* Already closed, or close raced with in-flight ops — ignore */
    }
}

function mongoClientOptions(useRelaxedTls, useIpv4, serverSelectionTimeoutMS = 22000) {
    // family: 4 + autoSelectFamily false avoids flaky Happy Eyeballs / IPv6 paths to Atlas (Node 18+).
    const socketOpts = useIpv4 ? { family: 4, autoSelectFamily: false } : {};
    return {
        serverSelectionTimeoutMS,
        ...socketOpts,
        ...(useRelaxedTls
            ? { tlsAllowInvalidCertificates: true, tlsAllowInvalidHostnames: true }
            : {})
    };
}

/**
 * Connect with retries. Closes the client on failure so we don't leak sockets.
 */
async function connectWithRetries(resolvedUri, dbName, clientOptions, attempts = 4) {
    let lastErr;
    for (let i = 0; i < attempts; i++) {
        let c;
        try {
            c = new MongoClient(resolvedUri, clientOptions);
            await c.connect();
            const database = c.db(dbName);
            await database.command({ ping: 1 });
            return { client: c, database };
        } catch (err) {
            lastErr = err;
            if (c) {
                try {
                    await c.close();
                } catch (_) {
                    /* ignore */
                }
            }
            if (i < attempts - 1) await sleep(1500 * (i + 1));
        }
    }
    throw lastErr;
}

function isMongoAuthFailure(err) {
    if (err && (err.code === 18 || err.codeName === 'AuthenticationFailed')) return true;
    const msg = String(err?.message || '');
    return /authentication failed|bad auth|bad password|SCRAM authentication failed/i.test(msg);
}

/** Use in-memory demo for anything except wrong credentials (so review APIs still work on blocked Wi‑Fi). */
function shouldOfferMemoryFallback(err) {
    if (isMongoAuthFailure(err)) return false;
    if (isTlsHandshakeFailure(err)) return true;
    const blob = `${err?.name || ''} ${err?.message || ''}`;
    return /MongoNetworkError|MongoServerSelectionError|PoolCleared|ResetPool|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|getaddrinfo|timed out|TopologyDescription/i.test(
        blob
    );
}

function enableMongoMemoryFallback() {
    if (useMemoryFallback) return;
    useMemoryFallback = true;
    memoryEvents = [];
    console.warn(
        'ℹ️ MongoDB demo mode: using in-memory storage for /api/mongo/* (data clears on restart).'
    );
}

function getMongoStatus() {
    const dbName = process.env.MONGODB_DB || 'smart_parking_mongo';
    return {
        connected: Boolean(mongoDb) || useMemoryFallback,
        dbName: mongoDb?.databaseName || (useMemoryFallback ? dbName : null),
        storage: useMemoryFallback ? 'in-memory' : 'atlas'
    };
}

function shouldUseRelaxedTls() {
    const tlsInsecureEnv =
        process.env.MONGODB_TLS_INSECURE === 'true' || process.env.MONGODB_TLS_INSECURE === '1';
    const tlsStrictEnv =
        process.env.MONGODB_TLS_INSECURE === 'false' || process.env.MONGODB_TLS_INSECURE === '0';

    // Atlas + Windows often hits ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR on some replica sockets; relaxed TLS fixes it.
    const windowsDefaultRelaxed = process.platform === 'win32' && !tlsStrictEnv;

    const useRelaxed = tlsInsecureEnv || windowsDefaultRelaxed;
    return { useRelaxed };
}

/** Prefer IPv4 for mongodb+srv on Windows unless explicitly turned off (helps some Atlas paths). */
function shouldUseIpv4(uri) {
    const on = process.env.MONGODB_USE_IPV4 === 'true' || process.env.MONGODB_USE_IPV4 === '1';
    const off = process.env.MONGODB_USE_IPV4 === 'false' || process.env.MONGODB_USE_IPV4 === '0';
    if (off) return false;
    if (on) return true;
    return process.platform === 'win32' && /^mongodb\+srv:\/\//i.test(uri || '');
}

function logMongoConnectionDiagnostics(err) {
    if (!isTlsHandshakeFailure(err)) return;
    console.error(`
MongoDB TLS failed before the driver could finish the handshake (e.g. "tlsv1 alert internal error").
That is usually NOT a wrong password — the TLS session is being cut off.

Typical causes:
  • School/office firewall or "HTTPS inspection" blocking MongoDB (outbound TCP 27017 to *.mongodb.net).
  • Atlas Network Access: your public IP must be allowed (try "Add Current IP", or 0.0.0.0/0 only for short local demos).

Quick test: connect from phone hotspot instead of campus Wi‑Fi. If it works there, the LAN is blocking Atlas.

See: https://www.mongodb.com/docs/atlas/troubleshoot-connection/
`);
}

/**
 * Opens a new client and assigns mongoClient / mongoDb. Caller must run inside runSerializedMongo.
 */
async function openMongoClientFromEnv({
    forceRelaxedTls = false,
    logBanner = true,
    attempts = 4,
    serverSelectionTimeoutMS = 22000
} = {}) {
    const uri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB || 'smart_parking_mongo';

    if (!uri) {
        console.warn('⚠️ MONGODB_URI is not set. Skipping MongoDB connection.');
        return getMongoStatus();
    }

    const resolvedUri = normalizeMongoUri(uri);
    const { useRelaxed } = shouldUseRelaxedTls();
    const useIpv4 = shouldUseIpv4(resolvedUri);
    const tlsStrictEnv =
        process.env.MONGODB_TLS_INSECURE === 'false' || process.env.MONGODB_TLS_INSECURE === '0';

    const relaxed = forceRelaxedTls || useRelaxed;
    let pair;

    try {
        if (relaxed) {
            pair = await connectWithRetries(
                resolvedUri,
                dbName,
                mongoClientOptions(true, useIpv4, serverSelectionTimeoutMS),
                attempts
            );
            if (logBanner && process.platform === 'win32' && !tlsStrictEnv && useRelaxed) {
                console.log('ℹ️ MongoDB using relaxed TLS (recommended on Windows for Atlas).');
            }
        } else {
            try {
                pair = await connectWithRetries(
                    resolvedUri,
                    dbName,
                    mongoClientOptions(false, useIpv4, serverSelectionTimeoutMS),
                    attempts
                );
            } catch (firstErr) {
                if (!tlsStrictEnv && isTlsHandshakeFailure(firstErr)) {
                    console.warn(
                        '⚠️ MongoDB TLS failed; retrying with tlsAllowInvalidCertificates (set MONGODB_TLS_INSECURE=false on Windows only if you insist on strict TLS).'
                    );
                    pair = await connectWithRetries(
                        resolvedUri,
                        dbName,
                        mongoClientOptions(true, useIpv4, serverSelectionTimeoutMS),
                        attempts
                    );
                } else {
                    throw firstErr;
                }
            }
        }

        mongoClient = pair.client;
        mongoDb = pair.database;
        if (logBanner && useIpv4) {
            console.log(
                'ℹ️ MongoDB using IPv4 for sockets (Windows + mongodb+srv default; set MONGODB_USE_IPV4=false to disable).'
            );
        }
        if (logBanner) {
            console.log(`✅ Connected to MongoDB (db: ${mongoDb.databaseName})`);
        }

        return getMongoStatus();
    } catch (err) {
        throw err;
    }
}

async function connectMongo() {
    const denyMem =
        process.env.MONGODB_MEMORY_FALLBACK === 'false' || process.env.MONGODB_MEMORY_FALLBACK === '0';

    const uri = process.env.MONGODB_URI;
    if (!uri) {
        if (!denyMem && !useMemoryFallback) {
            console.warn('ℹ️ MONGODB_URI not set — using in-memory Mongo demo APIs for Review 2.');
            enableMongoMemoryFallback();
        } else {
            console.warn('⚠️ MONGODB_URI is not set. Skipping MongoDB connection.');
        }
        return getMongoStatus();
    }
    if (useMemoryFallback) return getMongoStatus();

    return runSerializedMongo(async () => {
        if (mongoDb || useMemoryFallback) return getMongoStatus();
        try {
            // Fail fast on startup so the server is usable for review even if Atlas is blocked.
            return await openMongoClientFromEnv({
                logBanner: true,
                attempts: 2,
                serverSelectionTimeoutMS: 7000
            });
        } catch (err) {
            if (isMongoAuthFailure(err)) {
                console.error('❌ MongoDB authentication failed — check database user & password in Atlas (.env MONGODB_URI).');
                throw err;
            }
            if (!denyMem) {
                console.warn(
                    'ℹ️ MongoDB not available (network/TLS/timeout). Using in-memory demo for /api/mongo/* — data clears on restart. Try hotspot for real Atlas.'
                );
                enableMongoMemoryFallback();
                return getMongoStatus();
            }
            logMongoConnectionDiagnostics(err);
            throw err;
        }
    });
}

/** After TLS/pool errors, drop client and reconnect once with relaxed TLS (serialized). */
function mongoMemorySwitchError() {
    const e = new Error('mongo:switched-to-memory');
    e.__mongoMemorySwitch = true;
    return e;
}

async function reconnectMongoRelaxed() {
    if (useMemoryFallback) return;
    return runSerializedMongo(async () => {
        await disconnectMongoSafe();
        const denyMem =
            process.env.MONGODB_MEMORY_FALLBACK === 'false' || process.env.MONGODB_MEMORY_FALLBACK === '0';
        try {
            await openMongoClientFromEnv({
                forceRelaxedTls: true,
                logBanner: false,
                attempts: 3,
                serverSelectionTimeoutMS: 12000
            });
            console.log('✅ MongoDB reconnected (relaxed TLS)');
        } catch (err) {
            if (isMongoAuthFailure(err)) {
                logMongoConnectionDiagnostics(err);
                throw err;
            }
            if (!denyMem) {
                console.warn('ℹ️ Mongo reconnect failed — switching to in-memory demo.');
                enableMongoMemoryFallback();
                return;
            }
            logMongoConnectionDiagnostics(err);
            throw err;
        }
    });
}

async function runWithMongoRecover(operation) {
    try {
        return await operation();
    } catch (err) {
        if (isStaleMongoClientError(err)) {
            console.warn('⚠️ Mongo connection went stale (another reconnect may have run); fixing once...');
            try {
                await reconnectMongoRelaxed();
            } catch (reErr) {
                console.error('Mongo reconnect failed:', reErr.message || reErr);
                throw err;
            }
            if (useMemoryFallback) throw mongoMemorySwitchError();
            return await operation();
        }
        if (!isMongoPoolOrTlsError(err)) throw err;
        console.warn('⚠️ Mongo operation failed (TLS/pool). Reconnecting and retrying once...');
        try {
            await reconnectMongoRelaxed();
        } catch (reErr) {
            console.error('Mongo reconnect failed:', reErr.message || reErr);
            throw err;
        }
        if (useMemoryFallback) throw mongoMemorySwitchError();
        return await operation();
    }
}

async function insertParkingEvent(doc) {
    if (!useMemoryFallback && !mongoDb) await connectMongo();
    if (useMemoryFallback) {
        const payload = {
            _id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            created_at: new Date(),
            ...doc
        };
        memoryEvents.push(payload);
        return { inserted: true, storage: 'in-memory' };
    }
    if (!mongoDb) {
        return { skipped: true, reason: 'mongo_not_connected' };
    }

    const payload = {
        created_at: new Date(),
        ...doc
    };

    try {
        return await runWithMongoRecover(async () => {
            await mongoDb.collection('parking_events').insertOne(payload);
            return { inserted: true };
        });
    } catch (e) {
        if (e && e.__mongoMemorySwitch) {
            const memPayload = {
                _id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                ...payload
            };
            memoryEvents.push(memPayload);
            return { inserted: true, storage: 'in-memory' };
        }
        throw e;
    }
}

async function pingMongo() {
    if (!useMemoryFallback && !mongoDb) await connectMongo();
    if (useMemoryFallback) {
        return {
            ...getMongoStatus(),
            eventsCount: memoryEvents.length
        };
    }
    if (!mongoDb) {
        throw new Error('MongoDB not connected');
    }

    try {
        return await runWithMongoRecover(async () => {
            const eventsCount = await mongoDb.collection('parking_events').estimatedDocumentCount();
            return {
                ...getMongoStatus(),
                eventsCount
            };
        });
    } catch (e) {
        if (e && e.__mongoMemorySwitch) {
            return {
                ...getMongoStatus(),
                eventsCount: memoryEvents.length
            };
        }
        throw e;
    }
}

async function getRecentEvents(limit = 10) {
    if (!useMemoryFallback && !mongoDb) await connectMongo();

    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10));

    if (useMemoryFallback) {
        return [...memoryEvents]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, safeLimit);
    }

    try {
        return await runWithMongoRecover(async () => {
            const docs = await mongoDb
                .collection('parking_events')
                .find({})
                .sort({ created_at: -1 })
                .limit(safeLimit)
                .toArray();

            return docs;
        });
    } catch (e) {
        if (e && e.__mongoMemorySwitch) {
            return [...memoryEvents]
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, safeLimit);
        }
        throw e;
    }
}

// Demonstrates MongoDB aggregation pipeline stages:
// - $match: filtering
// - $group: grouping with counts
// - $project: shaping output
async function getFloorStatusAnalytics({ mall, sinceHours = 72 } = {}) {
    if (!useMemoryFallback && !mongoDb) await connectMongo();

    const safeSinceHours = Math.max(1, Number(sinceHours) || 72);
    const sinceDate = new Date(Date.now() - safeSinceHours * 3600 * 1000);

    const matchDoc = (d) => {
        const t = d.created_at instanceof Date ? d.created_at : new Date(d.created_at);
        if (t < sinceDate) return false;
        if (!['Reserved', 'Occupied'].includes(d.status_after)) return false;
        if (mall && d.mall_name !== mall) return false;
        return true;
    };

    if (useMemoryFallback) {
        const tallies = new Map();
        for (const d of memoryEvents) {
            if (!matchDoc(d)) continue;
            const key = `${d.floor_location}\x00${d.status_after}`;
            tallies.set(key, (tallies.get(key) || 0) + 1);
        }
        return Array.from(tallies.entries())
            .map(([key, count]) => {
                const [floor_location, status_after] = key.split('\x00');
                return { floor_location, status_after, count };
            })
            .sort(
                (a, b) =>
                    String(a.floor_location || '').localeCompare(String(b.floor_location || '')) ||
                    String(a.status_after || '').localeCompare(String(b.status_after || ''))
            );
    }

    const match = {
        created_at: { $gte: sinceDate },
        status_after: { $in: ['Reserved', 'Occupied'] }
    };

    if (mall) match.mall_name = mall;

    const pipeline = [
        { $match: match },
        {
            $group: {
                _id: { floor_location: '$floor_location', status_after: '$status_after' },
                count: { $sum: 1 }
            }
        },
        {
            $project: {
                _id: 0,
                floor_location: '$_id.floor_location',
                status_after: '$_id.status_after',
                count: 1
            }
        },
        { $sort: { floor_location: 1, status_after: 1 } }
    ];

    try {
        return await runWithMongoRecover(async () => {
            const rows = await mongoDb.collection('parking_events').aggregate(pipeline).toArray();
            return rows;
        });
    } catch (e) {
        if (e && e.__mongoMemorySwitch) {
            const tallies = new Map();
            for (const d of memoryEvents) {
                if (!matchDoc(d)) continue;
                const key = `${d.floor_location}\x00${d.status_after}`;
                tallies.set(key, (tallies.get(key) || 0) + 1);
            }
            return Array.from(tallies.entries())
                .map(([key, count]) => {
                    const [floor_location, status_after] = key.split('\x00');
                    return { floor_location, status_after, count };
                })
                .sort(
                    (a, b) =>
                        String(a.floor_location || '').localeCompare(String(b.floor_location || '')) ||
                        String(a.status_after || '').localeCompare(String(b.status_after || ''))
                );
        }
        throw e;
    }
}

module.exports = {
    connectMongo,
    insertParkingEvent,
    pingMongo,
    getRecentEvents,
    getFloorStatusAnalytics
};
