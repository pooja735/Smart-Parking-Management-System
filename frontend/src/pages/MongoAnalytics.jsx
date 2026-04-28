import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { FaDatabase } from 'react-icons/fa';
import './MongoAnalytics.css';

const API_BASE = 'http://localhost:5000/api';

function MongoAnalytics({ isEmbedded = false }) {
    const [connected, setConnected] = useState(null);
    const [storageMode, setStorageMode] = useState(null);
    const [malls, setMalls] = useState([]);
    const [selectedMall, setSelectedMall] = useState('');

    const [analytics, setAnalytics] = useState([]);
    const [recentEvents, setRecentEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    const queryMall = useMemo(() => {
        return selectedMall ? encodeURIComponent(selectedMall) : '';
    }, [selectedMall]);

    useEffect(() => {
        let intervalId;

        const fetchMalls = async () => {
            try {
                const response = await axios.get(`${API_BASE}/malls`);
                if (response.data.success) setMalls(response.data.data);
            } catch (err) {
                console.error('Error fetching malls:', err);
            }
        };

        const loadMongo = async () => {
            try {
                const pingRes = await axios.get(`${API_BASE}/mongo/ping`);
                if (pingRes.data.success) {
                    setConnected(true);
                    setStorageMode(pingRes.data.data?.storage || 'atlas');
                }
            } catch (err) {
                console.error('Mongo ping failed:', err);
                setConnected(false);
                setStorageMode(null);
            }

            try {
                const analyticsUrl = selectedMall
                    ? `${API_BASE}/mongo/analytics?mall=${queryMall}`
                    : `${API_BASE}/mongo/analytics`;
                const analyticsRes = await axios.get(analyticsUrl);
                if (analyticsRes.data.success) setAnalytics(analyticsRes.data.data);

                const eventsRes = await axios.get(`${API_BASE}/mongo/events/recent?limit=10`);
                if (eventsRes.data.success) setRecentEvents(eventsRes.data.data);
            } catch (err) {
                console.error('Error loading Mongo analytics/events:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchMalls();
        loadMongo();
        intervalId = setInterval(loadMongo, 5000);

        return () => clearInterval(intervalId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedMall, queryMall]);

    if (loading) {
        return (
            <div className={`mongo-analytics ${isEmbedded ? 'embedded' : 'page'}`}>
                <div className="loading-container">
                    <div className="loader"></div>
                    <div className="loading-text">Loading MongoDB analytics...</div>
                </div>
            </div>
        );
    }

    return (
        <div className={`mongo-analytics ${isEmbedded ? 'embedded' : 'page'}`}>
            <div className="mongo-header">
                <div className="mongo-icon">
                    <FaDatabase />
                </div>
                <div>
                    <h2 className="module-title">MongoDB Aggregation Demo</h2>
                    <p className="page-subtitle">
                        Pipeline uses <strong>$match</strong>, <strong>$group</strong>, <strong>$project</strong>.
                    </p>
                    <div className="mongo-connection">
                        Mongo connectivity:{' '}
                        <span className={connected ? 'badge ok' : 'badge bad'}>
                            {connected === null
                                ? 'Checking...'
                                : connected
                                  ? storageMode === 'in-memory'
                                      ? 'Connected (demo — in-memory)'
                                      : 'Connected (Atlas)'
                                  : 'Not connected'}
                        </span>
                    </div>
                </div>
            </div>

            <div className="filter-bar">
                <select
                    className="input"
                    value={selectedMall}
                    onChange={(e) => setSelectedMall(e.target.value)}
                    style={{ maxWidth: '320px' }}
                >
                    <option value="">All Malls</option>
                    {malls.map((m) => (
                        <option key={m} value={m}>
                            {m}
                        </option>
                    ))}
                </select>
                <button
                    className="btn btn-primary"
                    onClick={() => window.location.reload()}
                    title="Quick refresh for the demo"
                >
                    Refresh
                </button>
            </div>

            <div className="table-container fade-in">
                <h3 className="section-title">Floor + Status Counts (Last ~72h)</h3>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Floor</th>
                            <th>Status</th>
                            <th>Count</th>
                        </tr>
                    </thead>
                    <tbody>
                        {analytics.length > 0 ? (
                            analytics.map((row, idx) => (
                                <tr key={`${row.floor_location}-${row.status_after}-${idx}`}>
                                    <td>{row.floor_location}</td>
                                    <td>{row.status_after}</td>
                                    <td>
                                        <strong>{row.count}</strong>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                    No matching Mongo events yet. Try reserving a slot first.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="table-container fade-in" style={{ marginTop: '2rem' }}>
                <h3 className="section-title">Recent Mongo Events</h3>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Type</th>
                            <th>Person</th>
                            <th>Mall</th>
                            <th>Floor</th>
                            <th>Status After</th>
                            <th>Created</th>
                        </tr>
                    </thead>
                    <tbody>
                        {recentEvents.length > 0 ? (
                            recentEvents.map((ev) => (
                                <tr key={ev._id}>
                                    <td>{ev.event_type}</td>
                                    <td>{ev.display_name || ev.guest_name || '-'}</td>
                                    <td>{ev.mall_name}</td>
                                    <td>{ev.floor_location}</td>
                                    <td>{ev.status_after}</td>
                                    <td>{ev.created_at ? new Date(ev.created_at).toLocaleString() : '-'}</td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                    No events found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default MongoAnalytics;

