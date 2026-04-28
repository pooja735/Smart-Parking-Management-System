
import { useState, useEffect } from 'react';
import axios from 'axios';
import { FaHistory, FaCalendarCheck, FaCar, FaMapMarkerAlt, FaFileInvoice, FaTimesCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './ParkingHistory.css';

const API_BASE = 'http://localhost:5000/api';

function ParkingHistory({ userId }) {
    const [history, setHistory] = useState({ active: [], completed: [] });
    const [view, setView] = useState('active');
    const [loading, setLoading] = useState(true);
    const [cancellingSlot, setCancellingSlot] = useState(null);

    useEffect(() => {
        if (userId) fetchHistory();
    }, [userId]);

    const fetchHistory = async () => {
        try {
            const response = await axios.get(`${API_BASE}/user/history/${userId}`);
            if (response.data.success) {
                const data = response.data.data;
                const active = data.active || [];
                const completed = data.history || [];
                setHistory({ active, completed });
                if (active.length > 0) setView('active');
                else if (completed.length > 0) setView('completed');
            }
        } catch (error) {
            console.error('Error fetching history:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelReservation = async (item) => {
        if (!window.confirm(`Cancel reservation for Slot ${item.slot_number} at ${item.mall_name}?\nThe slot will be freed immediately.`)) return;

        setCancellingSlot(item.slot_id);
        try {
            const res = await axios.delete(`${API_BASE}/user/cancel-reservation/${item.slot_id}`, {
                data: { userId }
            });
            if (res.data.success) {
                toast.success(res.data.message || 'Reservation cancelled successfully.');
                fetchHistory();
            } else {
                toast.error(res.data.message || 'Failed to cancel.');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to cancel reservation.');
        } finally {
            setCancellingSlot(null);
        }
    };

    const formatDate = (d) => {
        if (!d) return '-';
        return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const formatTime = (d) => {
        if (!d) return '-';
        return new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusBadge = (status) => {
        const map = {
            Completed: 'success',
            Active: 'warning',
            Reserved: 'info',
            Cancelled: 'error'
        };
        const cls = map[status] || 'neutral';
        const label = status === 'Active' ? 'Occupied' : status;
        return <span className={`status-badge ${cls}`}>{label}</span>;
    };

    if (loading) {
        return (
            <div className="history-loading">
                <div className="loader"></div>
                <p>Loading your parking history...</p>
            </div>
        );
    }

    const { active, completed } = history;

    return (
        <div className="parking-history fade-in">
            <div className="history-header">
                <h2><FaHistory /> Parking History</h2>
                <p>Track your active reservations and past sessions</p>
            </div>

            <div className="history-tabs">
                <button className={`tab-btn ${view === 'active' ? 'active' : ''}`} onClick={() => setView('active')}>
                    <FaCalendarCheck /> Active / Reserved
                    {active.length > 0 && <span className="badge-count">{active.length}</span>}
                </button>
                <button className={`tab-btn ${view === 'completed' ? 'active' : ''}`} onClick={() => setView('completed')}>
                    <FaHistory /> Past History
                    {completed.length > 0 && <span className="badge-count">{completed.length}</span>}
                </button>
            </div>

            <div className="history-content">
                {view === 'active' && (
                    <div className="active-list fade-in">
                        {active.length === 0 ? (
                            <div className="no-history glass-card">
                                <FaCalendarCheck size={48} />
                                <h3>No Active Bookings</h3>
                                <p>You don't have any current reservations or parked vehicles.</p>
                            </div>
                        ) : (
                            active.map((item) => (
                                <div key={item.slot_id} className="history-card glass-card active-card">
                                    <div className="card-header">
                                        <div className="status-row">
                                            {getStatusBadge(item.slot_status)}
                                            <span className="mall-name"><FaMapMarkerAlt /> {item.mall_name}</span>
                                        </div>
                                    </div>
                                    <div className="card-body">
                                        <div className="detail-row">
                                            <strong>Slot:</strong> {item.slot_number} (Floor {item.floor_location})
                                        </div>
                                        <div className="detail-row">
                                            <strong>Vehicle:</strong> {item.reservation_vehicle_number}
                                        </div>
                                        <div className="time-details">
                                            <div className="time-block">
                                                <span className="label">Reserved From</span>
                                                <span className="value">{formatTime(item.reserved_from)}</span>
                                                <span className="date">{formatDate(item.reserved_from)}</span>
                                            </div>
                                            <div className="arrow">→</div>
                                            <div className="time-block">
                                                <span className="label">Reserved Until</span>
                                                <span className="value">{formatTime(item.reserved_to)}</span>
                                                <span className="date">{formatDate(item.reserved_to)}</span>
                                            </div>
                                        </div>

                                        {item.entry_time && (
                                            <div className="entry-status">
                                                <span className="success-text">✅ Vehicle Entered at {formatTime(item.entry_time)}</span>
                                            </div>
                                        )}

                                        {/* Cancel button — only for Reserved (vehicle not entered yet) */}
                                        {item.slot_status === 'Reserved' && (
                                            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                                                <button
                                                    onClick={() => handleCancelReservation(item)}
                                                    disabled={cancellingSlot === item.slot_id}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '0.4rem',
                                                        padding: '0.5rem 1.1rem',
                                                        background: cancellingSlot === item.slot_id
                                                            ? '#9ca3af'
                                                            : 'linear-gradient(135deg, #ef4444, #dc2626)',
                                                        color: '#fff',
                                                        border: 'none',
                                                        borderRadius: '8px',
                                                        cursor: cancellingSlot === item.slot_id ? 'not-allowed' : 'pointer',
                                                        fontWeight: 600,
                                                        fontSize: '0.9rem',
                                                        transition: 'all 0.2s',
                                                        boxShadow: '0 2px 8px rgba(239,68,68,0.3)'
                                                    }}
                                                >
                                                    <FaTimesCircle />
                                                    {cancellingSlot === item.slot_id ? 'Cancelling...' : 'Cancel Reservation'}
                                                </button>
                                            </div>
                                        )}

                                        {/* Info for Occupied: cannot cancel */}
                                        {item.slot_status === 'Occupied' && (
                                            <div style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                                🚗 Vehicle already entered — please exit normally at the gate.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {view === 'completed' && (
                    <div className="completed-list fade-in">
                        {completed.length === 0 ? (
                            <div className="no-history glass-card">
                                <FaHistory size={48} />
                                <h3>No Past History</h3>
                                <p>Your completed parking sessions will appear here.</p>
                            </div>
                        ) : (
                            completed.map((item) => (
                                <div key={item.log_id || item.entry_time} className="history-card glass-card">
                                    <div className="history-main">
                                        <div className="history-date">
                                            <span className="day">{new Date(item.entry_time).getDate()}</span>
                                            <span className="month">{new Date(item.entry_time).toLocaleString('default', { month: 'short' })}</span>
                                        </div>
                                        <div className="history-details">
                                            <div className="detail-row primary">
                                                <span className="location"><FaMapMarkerAlt /> {item.mall_name || 'Parking Garage'}</span>
                                                {getStatusBadge(item.status)}
                                            </div>
                                            <div className="detail-row secondary">
                                                <span className="slot-info">Slot: {item.slot_number} (Floor {item.floor_location})</span>
                                                <span className="vehicle-info"><FaCar /> {item.vehicle_number}</span>
                                            </div>
                                            <div className="time-line">
                                                <div className="time-point">
                                                    <span className="label">Entry</span>
                                                    <span className="value">{formatTime(item.entry_time)}</span>
                                                    <span className="date-sub">{formatDate(item.entry_time)}</span>
                                                </div>
                                                <div className="time-connector"></div>
                                                <div className="time-point">
                                                    <span className="label">Exit</span>
                                                    <span className="value">{item.exit_time ? formatTime(item.exit_time) : 'Ongoing'}</span>
                                                    <span className="date-sub">{item.exit_time ? formatDate(item.exit_time) : ''}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    {item.amount && (
                                        <div className="history-payment">
                                            <div className="payment-amount">
                                                <span className="currency">₹</span>
                                                <span className="amount">{item.amount}</span>
                                            </div>
                                            <div className="payment-status">
                                                <FaFileInvoice /> Paid
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ParkingHistory;
