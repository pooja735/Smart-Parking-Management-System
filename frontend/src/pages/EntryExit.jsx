import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaArrowLeft, FaSearch, FaStopwatch, FaMotorcycle, FaCar, FaSignOutAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './EntryExit.css';

const API_BASE = 'http://localhost:5000/api';

function EntryExit({ isEmbedded = false }) {
    const [dashboardData, setDashboardData] = useState([]);
    const [searchEntry, setSearchEntry] = useState('');
    const [entryResult, setEntryResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchDashboard();
        const interval = setInterval(fetchDashboard, 5000); // Real-time updates
        return () => clearInterval(interval);
    }, []);

    const fetchDashboard = async () => {
        try {
            const res = await axios.get(`${API_BASE}/admin/dashboard`);
            if (res.data.success) {
                setDashboardData(res.data.data);
            }
        } catch (error) {
            console.error('Fetch error:', error);
        }
    };

    const handleSearchEntry = async (e) => {
        e.preventDefault();
        setLoading(true);
        setEntryResult(null);

        try {
            // Check local dashboard data for "Reserved" matching vehicle
            const found = dashboardData.find(d =>
                d.vehicle_number === searchEntry.toUpperCase() && d.status === 'Reserved'
            );

            if (found) {
                setEntryResult(found);
                toast.info('Reservation found. Please confirm entry.');
            } else {
                toast.error('No active reservation found for this vehicle.');
            }
        } catch (error) {
            console.error(error);
            toast.error('Error searching for reservation');
        } finally {
            setLoading(false);
        }
    };

    const confirmEntry = async () => {
        if (!entryResult) return;
        setLoading(true);
        try {
            const res = await axios.post(`${API_BASE}/entry`, {
                vehicleNumber: entryResult.vehicle_number
            });
            if (res.data.success) {
                toast.success('✅ Entry Logged! Slot is now Occupied.');
                setEntryResult(null); // Clear view
                setSearchEntry('');
                fetchDashboard();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Entry Failed');
        } finally {
            setLoading(false);
        }
    };

    const handleExit = async (row) => {
        const label = row?.vehicle_number || 'this vehicle';
        if (!window.confirm(`Confirm exit for ${label}?`)) return;

        try {
            const res = await axios.post(`${API_BASE}/exit`, {
                vehicleNumber: row?.vehicle_number,
                logId: row?.log_id,
                slotId: row?.slot_id
            });
            if (res.data.success) {
                toast.success(`✅ Exit Complete! Duration: ${res.data.duration}. Total Amount: ₹${res.data.amount}`, {
                    autoClose: 8000
                });
                fetchDashboard();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Exit Failed');
        }
    };

    const handleClearExpired = async () => {
        if (!window.confirm('Clear all expired slots?')) return;
        try {
            const res = await axios.post(`${API_BASE}/admin/clear-expired`);
            toast.success(res.data?.message || 'Expired slots cleared');
            fetchDashboard();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to clear expired slots');
        }
    };

    const handleForceExitAllOccupied = async () => {
        if (!window.confirm('Force-exit all occupied vehicles now?')) return;
        try {
            const res = await axios.post(`${API_BASE}/admin/force-exit-occupied`);
            if (res.data?.failedCount > 0) {
                toast.warning(res.data?.message || 'Some occupied entries could not be exited');
            } else {
                toast.success(res.data?.message || 'All occupied entries exited successfully');
            }
            fetchDashboard();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to force-exit occupied entries');
        }
    };

    return (
        <div className="entry-exit page">
            <div className="container">
                {!isEmbedded && (
                    <div className="page-header">
                        <Link to="/admin" className="btn btn-secondary">
                            <FaArrowLeft /> Back
                        </Link>
                        <h1 className="page-title">Live Parking Operations</h1>
                    </div>
                )}

                {/* 1. Vehicle Entry Section */}
                <div className="operation-card glass-card fade-in">
                    <h2><FaSearch /> Vehicle Entry</h2>
                    <div className="search-box">
                        <form onSubmit={handleSearchEntry} className="search-form">
                            <input
                                type="text"
                                placeholder="Enter User Vehicle Number"
                                value={searchEntry}
                                onChange={e => setSearchEntry(e.target.value.toUpperCase())}
                                className="input large-input"
                            />
                            <button type="submit" className="btn btn-primary">Find Reservation</button>
                        </form>
                    </div>

                    {/* Display ONLY booked slot if found */}
                    {entryResult && (
                        <div className="result-card fade-in">
                            <div className="vehicle-info">
                                <h3>
                                    {entryResult.display_user_name ||
                                        (entryResult.user_name ? `${entryResult.user_name} (User)` : 'Walk-in (Guest)')}
                                </h3>
                                <div className="tags">
                                    <span className="tag vehicle">{entryResult.vehicle_number}</span>
                                    <span className="tag slot">{entryResult.floor_location}-{entryResult.slot_number}</span>
                                    <span className="tag type">{entryResult.type_id === 1 ? 'Bike' : 'Car'}</span>
                                </div>
                                <p><strong>Scheduled:</strong> {new Date(entryResult.reserved_from).toLocaleTimeString()}</p>
                            </div>
                            <button onClick={confirmEntry} className="btn btn-success btn-lg btn-block">
                                ✅ Confirm Entry (Mark Occupied)
                            </button>
                        </div>
                    )}


                </div>

                {/* Pricing Reference Card for Admin */}
                <div className="pricing-ref glass-card fade-in" style={{ marginBottom: '1.5rem', background: 'rgba(255,255,255,0.05)' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '0.8rem' }}><FaStopwatch /> Active Tariff Rates</h3>
                    <div className="rates-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <div className="rate-card" style={{ padding: '0.8rem', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '0.3rem' }}>🚗 4-Wheeler</div>
                            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>0-1 Hour: ₹50</div>
                            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Extra: +₹10 / hr</div>
                        </div>
                        <div className="rate-card" style={{ padding: '0.8rem', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '0.3rem' }}>🏍️ 2-Wheeler</div>
                            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Flat Rate: ₹30</div>
                        </div>
                    </div>
                </div>

                {/* 2. Admin Dashboard View (Table) */}
                <div className="dashboard-table-section glass-card fade-in">
                    <div className="flex-between mb-2">
                        <h2><FaStopwatch /> Live Occupancy Board</h2>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-warning btn-sm" onClick={handleClearExpired}>
                                Clear Expired
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={handleForceExitAllOccupied}>
                                Force Exit Occupied
                            </button>
                        </div>
                    </div>
                    <div className="table-responsive">
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th>User Name</th>
                                    <th>Vehicle & Type</th>
                                    <th>Mall</th>
                                    <th>Slot</th>
                                    <th>Time Slot / Duration</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dashboardData.length === 0 ? (
                                    <tr><td colSpan="7" className="text-center">No active vehicles.</td></tr>
                                ) : (
                                    dashboardData.map((row, idx) => {
                                        const now = new Date();
                                        const startTime = new Date(row.reserved_from);
                                        const endTime = new Date(row.reserved_to);
                                        const isWithinTime = now >= startTime && now <= endTime;

                                        return (
                                            <tr key={idx} className={`row-${row.status.toLowerCase()}`}>
                                                <td>{row.display_user_name || (row.user_name ? `${row.user_name} (User)` : 'Walk-in (Guest)')}</td>
                                                <td>
                                                    <div className="flex-column">
                                                        <span className="font-bold">{row.vehicle_number}</span>
                                                        <span className="text-muted small">
                                                            {row.type_id === 1 ? <><FaMotorcycle /> 2-Wheeler</> : <><FaCar /> 4-Wheeler</>}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td>{row.mall_name}</td>
                                                <td>{row.floor_location}-{row.slot_number}</td>
                                                <td>
                                                    {row.status === 'Occupied' ? (
                                                        <span className="text-success">
                                                            Entered: {new Date(row.entry_time).toLocaleTimeString()}
                                                        </span>
                                                    ) : (
                                                        <span className={isWithinTime ? 'text-primary' : 'text-danger'}>
                                                            {startTime.toLocaleTimeString()} - {endTime.toLocaleTimeString()}
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className={`badge badge-${row.status.toLowerCase()}`}>
                                                        {row.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    {row.status === 'Occupied' ? (
                                                        <button
                                                            className="btn btn-danger btn-sm"
                                                            onClick={() => handleExit(row)}
                                                        >
                                                            <FaSignOutAlt /> Exit
                                                        </button>
                                                    ) : row.status === 'Reserved' && isWithinTime ? (
                                                        <button
                                                            className="btn btn-success btn-sm"
                                                            onClick={async () => {
                                                                try {
                                                                    const res = await axios.post(`${API_BASE}/entry`, {
                                                                        vehicleNumber: row.vehicle_number
                                                                    });
                                                                    if (res.data.success) {
                                                                        toast.success('✅ Entry Logged! Slot is now Occupied.');
                                                                        fetchDashboard();
                                                                    }
                                                                } catch (error) {
                                                                    toast.error(error.response?.data?.message || 'Entry Failed');
                                                                }
                                                            }}
                                                        >
                                                            Mark Occupied
                                                        </button>
                                                    ) : row.status === 'Expired' ? (
                                                        <span className="text-danger font-bold">EXPIRED</span>
                                                    ) : (
                                                        <span className="text-muted">Waiting...</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default EntryExit;
