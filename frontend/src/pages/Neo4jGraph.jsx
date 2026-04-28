import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaDatabase, FaProjectDiagram, FaSyncAlt, FaSearch } from 'react-icons/fa';
import './MongoAnalytics.css';

const API_BASE = 'http://localhost:5000/api';

function Neo4jGraph({ isEmbedded = false }) {
    const [malls, setMalls] = useState([]);
    const [userId, setUserId] = useState('4');
    const [mallForUserQuery, setMallForUserQuery] = useState('Inorbit Mall');
    const [vehicleNumber, setVehicleNumber] = useState('AP02YU1234');
    const [mallForLayout, setMallForLayout] = useState('Inorbit Mall');
    const [userVehicles, setUserVehicles] = useState([]);
    const [vehicleMalls, setVehicleMalls] = useState([]);
    const [layout, setLayout] = useState(null);
    const [loading, setLoading] = useState(false);
    const [syncing, setSyncing] = useState(false);

    const hasLayout = useMemo(() => layout && layout.floors && Object.keys(layout.floors).length > 0, [layout]);

    useEffect(() => {
        const init = async () => {
            try {
                const res = await axios.get(`${API_BASE}/malls`);
                if (res.data?.success) {
                    const mallList = res.data.data || [];
                    setMalls(mallList);
                    if (mallList.length > 0) {
                        setMallForUserQuery((prev) => prev || mallList[0]);
                        setMallForLayout((prev) => prev || mallList[0]);
                    }
                }
            } catch (error) {
                toast.error('Failed to load malls for Neo4j queries');
            }
        };
        init();
    }, []);

    const syncLayout = async () => {
        const res = await axios.post(`${API_BASE}/neo4j/sync/layout`);
        if (!res.data?.success) throw new Error(res.data?.message || 'Layout sync failed');
        return res.data;
    };

    const syncVisits = async () => {
        const res = await axios.post(`${API_BASE}/neo4j/sync/visits`);
        if (!res.data?.success) throw new Error(res.data?.message || 'Visits sync failed');
        return res.data;
    };

    const handleSyncAll = async () => {
        setSyncing(true);
        try {
            const [a, b] = await Promise.all([syncLayout(), syncVisits()]);
            toast.success(`Neo4j synced. Layout: ${a.synced || 0}, Visits: ${b.synced || 0}`);
        } catch (error) {
            toast.error(error.response?.data?.message || error.message || 'Neo4j sync failed');
        } finally {
            setSyncing(false);
        }
    };

    const runUserMallVehicles = async () => {
        if (!userId || !mallForUserQuery) {
            toast.warning('Enter user ID and mall');
            return;
        }
        setLoading(true);
        try {
            const url = `${API_BASE}/neo4j/user/${encodeURIComponent(userId)}/mall/${encodeURIComponent(mallForUserQuery)}/vehicles`;
            const res = await axios.get(url);
            setUserVehicles(res.data?.data || []);
            toast.success('User -> mall vehicles query done');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed user mall vehicles query');
        } finally {
            setLoading(false);
        }
    };

    const runVehicleMalls = async () => {
        if (!vehicleNumber) {
            toast.warning('Enter vehicle number');
            return;
        }
        setLoading(true);
        try {
            const url = `${API_BASE}/neo4j/vehicle/${encodeURIComponent(vehicleNumber)}/malls`;
            const res = await axios.get(url);
            setVehicleMalls(res.data?.data || []);
            toast.success('Vehicle -> malls query done');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed vehicle malls query');
        } finally {
            setLoading(false);
        }
    };

    const runLayoutTree = async () => {
        if (!mallForLayout) {
            toast.warning('Select mall for layout');
            return;
        }
        setLoading(true);
        try {
            const url = `${API_BASE}/neo4j/layout/${encodeURIComponent(mallForLayout)}`;
            const res = await axios.get(url);
            setLayout(res.data?.data || null);
            toast.success('Mall -> floor -> slot tree loaded');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed layout tree query');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`mongo-analytics ${isEmbedded ? 'embedded' : 'page'}`}>
            <div className="mongo-header">
                <div className="mongo-icon">
                    <FaProjectDiagram />
                </div>
                <div>
                    <h2 className="module-title">Neo4j Graph Use Cases</h2>
                    <p className="page-subtitle">
                        Users -> Vehicles -> Visits -> Slots -> Malls and Mall -> Floor -> Slot tree.
                    </p>
                </div>
            </div>

            <div className="filter-bar" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={handleSyncAll} disabled={syncing}>
                    <FaSyncAlt /> {syncing ? 'Syncing Neo4j...' : 'Sync Layout + Visits'}
                </button>
            </div>

            <div className="table-container fade-in" style={{ marginTop: '1rem' }}>
                <h3 className="section-title">Use Case 1A: Vehicles parked by user at mall</h3>
                <div className="filter-bar" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                    <input
                        className="input"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder="User ID"
                        style={{ maxWidth: '140px' }}
                    />
                    <select
                        className="input"
                        value={mallForUserQuery}
                        onChange={(e) => setMallForUserQuery(e.target.value)}
                        style={{ maxWidth: '260px' }}
                    >
                        {malls.map((m) => (
                            <option key={m} value={m}>
                                {m}
                            </option>
                        ))}
                    </select>
                    <button className="btn btn-success" onClick={runUserMallVehicles} disabled={loading}>
                        <FaSearch /> Run Query
                    </button>
                </div>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Vehicle Number</th>
                        </tr>
                    </thead>
                    <tbody>
                        {userVehicles.length > 0 ? (
                            userVehicles.map((v, idx) => (
                                <tr key={`${v.vehicle_number}-${idx}`}>
                                    <td>{v.vehicle_number}</td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No vehicles found yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="table-container fade-in" style={{ marginTop: '1rem' }}>
                <h3 className="section-title">Use Case 1B: Malls where vehicle appears</h3>
                <div className="filter-bar" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                    <input
                        className="input"
                        value={vehicleNumber}
                        onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                        placeholder="Vehicle Number"
                        style={{ maxWidth: '220px' }}
                    />
                    <button className="btn btn-success" onClick={runVehicleMalls} disabled={loading}>
                        <FaSearch /> Run Query
                    </button>
                </div>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Mall</th>
                            <th>Visits</th>
                        </tr>
                    </thead>
                    <tbody>
                        {vehicleMalls.length > 0 ? (
                            vehicleMalls.map((m, idx) => (
                                <tr key={`${m.mall_name}-${idx}`}>
                                    <td>{m.mall_name}</td>
                                    <td>{m.visits}</td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="2" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                    No mall data found for this vehicle.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="table-container fade-in" style={{ marginTop: '1rem' }}>
                <h3 className="section-title">Use Case 2: Mall -> Floor -> Slot tree</h3>
                <div className="filter-bar" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                    <select
                        className="input"
                        value={mallForLayout}
                        onChange={(e) => setMallForLayout(e.target.value)}
                        style={{ maxWidth: '260px' }}
                    >
                        {malls.map((m) => (
                            <option key={m} value={m}>
                                {m}
                            </option>
                        ))}
                    </select>
                    <button className="btn btn-success" onClick={runLayoutTree} disabled={loading}>
                        <FaDatabase /> Load Layout Tree
                    </button>
                </div>

                {!hasLayout ? (
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>No layout loaded yet.</p>
                ) : (
                    Object.entries(layout.floors).map(([floor, slots]) => (
                        <div key={floor} style={{ marginTop: '0.8rem' }}>
                            <h4 style={{ margin: '0.25rem 0' }}>Floor: {floor}</h4>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                {slots.map((s) => (
                                    <span key={s.slot_id} className="badge badge-reserved">
                                        {s.slot_number} ({s.status})
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default Neo4jGraph;

