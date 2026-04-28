import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaParking, FaCar, FaRupeeSign, FaChartLine, FaSignOutAlt, FaUserCircle } from 'react-icons/fa';
import Sidebar from '../components/Sidebar';
import ParkingSlots from './ParkingSlots';
import TrafficMonitor from './TrafficMonitor';
import EntryExit from './EntryExit';
import SlotManagement from './SlotManagement';
import MongoAnalytics from './MongoAnalytics';
import VehicleSearch from './VehicleSearch';
import './AdminDashboard.css';

const API_BASE = 'http://localhost:5000/api';

function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('overview');
    const [stats, setStats] = useState(null);
    const [recentLogs, setRecentLogs] = useState([]);
    const [monthlyRevenue, setMonthlyRevenue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [admin, setAdmin] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const adminData = localStorage.getItem('admin');
        if (!adminData) {
            navigate('/admin/login');
            return;
        }
        setAdmin(JSON.parse(adminData));

        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, [navigate]);

    const fetchData = async () => {
        try {
            const [statsRes, logsRes, revenueRes] = await Promise.all([
                axios.get(`${API_BASE}/stats`),
                axios.get(`${API_BASE}/logs/recent`),
                axios.get(`${API_BASE}/revenue/monthly`)
            ]);

            if (statsRes.data.success) {
                setStats(statsRes.data.data);
            }

            if (logsRes.data.success) {
                setRecentLogs(logsRes.data.data);
            }

            if (revenueRes.data.success) {
                setMonthlyRevenue(revenueRes.data.data);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('admin');
        navigate('/admin/login');
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loader"></div>
                <div className="loading-text">Loading admin dashboard...</div>
            </div>
        );
    }

    const renderContent = () => {
        switch (activeTab) {
            case 'entry-exit':
                return <EntryExit isEmbedded={true} />;
            case 'manage-slots':
                return <SlotManagement isEmbedded={true} />;
            case 'view-slots':
                return <ParkingSlots isEmbedded={true} isAdmin={true} />;
            case 'traffic':
                return <TrafficMonitor isEmbedded={true} />;
            case 'revenue':
                // Group By Mall for Display
                const groupedRevenue = monthlyRevenue.reduce((acc, curr) => {
                    const mall = curr.mall_name;
                    if (!acc[mall]) {
                        acc[mall] = {
                            mall_name: mall,
                            total_revenue: 0,
                            bike_revenue: 0,
                            car_revenue: 0
                        };
                    }
                    const amount = parseFloat(curr.total_amount);
                    acc[mall].total_revenue += amount;
                    if (curr.vehicle_type === 'Bike') acc[mall].bike_revenue += amount;
                    if (curr.vehicle_type === 'Car') acc[mall].car_revenue += amount;
                    return acc;
                }, {});

                const revenueList = Object.values(groupedRevenue);

                return (
                    <div className="dashboard-submodule fade-in">
                        <h2 className="module-title">Monthly Revenue Analytics</h2>
                        <div className="revenue-card glass-card" style={{ marginBottom: '2rem' }}>
                            <div className="stat-icon" style={{ background: '#f59e0b', width: '60px', height: '60px', fontSize: '1.5rem', margin: '0 auto 1rem' }}>
                                <FaRupeeSign />
                            </div>
                            <h3 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>₹{stats?.todayRevenue || 0}</h3>
                            <p style={{ color: 'var(--text-muted)' }}>Total Revenue Today (All Malls)</p>
                        </div>

                        <div className="table-container fade-in">
                            <h3 className="section-title">This Month's Revenue Breakdown (By Mall)</h3>
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Mall Name</th>
                                        <th>Total Revenue</th>
                                        <th>Car Revenue</th>
                                        <th>Bike Revenue</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {revenueList.length > 0 ? (
                                        revenueList.map((item, index) => (
                                            <tr key={index}>
                                                <td><strong>{item.mall_name}</strong></td>
                                                <td><strong style={{ color: 'var(--available-color)' }}>₹{item.total_revenue}</strong></td>
                                                <td>₹{item.car_revenue}</td>
                                                <td>₹{item.bike_revenue}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                                No revenue data available for this month
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'mongo':
                return <MongoAnalytics isEmbedded={true} />;
            case 'search':
                return <VehicleSearch />;

            case 'overview':
            default:
                return (
                    <div className="dashboard-overview fade-in">
                        <div className="welcome-banner">
                            <h1>Welcome back, {admin?.name || 'Admin'}!</h1>
                            <p>Here's the system overview for today.</p>
                        </div>

                        {/* Stats Cards */}
                        <div className="stats-grid fade-in">
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                                    <FaParking />
                                </div>
                                <div className="stat-value">{stats?.total || 0}</div>
                                <div className="stat-label">Total Slots</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                                    <FaCar />
                                </div>
                                <div className="stat-value">{stats?.available || 0}</div>
                                <div className="stat-label">Available</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
                                    <FaCar />
                                </div>
                                <div className="stat-value">{stats?.occupied || 0}</div>
                                <div className="stat-label">Occupied</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
                                    <FaChartLine />
                                </div>
                                <div className="stat-value">{stats?.reserved || 0}</div>
                                <div className="stat-label">Reserved</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)' }}>
                                    <FaCar />
                                </div>
                                <div className="stat-value">{stats?.maintenance || 0}</div>
                                <div className="stat-label">Maintenance</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
                                    <FaRupeeSign />
                                </div>
                                <div className="stat-value">₹{stats?.todayRevenue || 0}</div>
                                <div className="stat-label">Today's Revenue</div>
                            </div>
                        </div>

                        {/* Recent Activity */}
                        <div className="recent-activity fade-in" style={{ marginTop: '2rem' }}>
                            <h2 className="section-title">Recent Activity</h2>
                            <div className="table-container">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>Vehicle Number</th>
                                            <th>Slot</th>
                                            <th>Floor</th>
                                            <th>Entry Time</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentLogs.length > 0 ? (
                                            recentLogs.map((log) => (
                                                <tr key={log.log_id}>
                                                    <td><strong>{log.vehicle_number}</strong></td>
                                                    <td>{log.slot_number}</td>
                                                    <td>{log.floor_location}</td>
                                                    <td>{new Date(log.entry_time).toLocaleString()}</td>
                                                    <td>
                                                        <span className={`badge badge-${log.status.toLowerCase()}`}>
                                                            {log.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                                    No recent activity
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                );
        }
    };

    return (
        <div className="user-dashboard-layout"> {/* Reusing the same layout class for sidebar structure */}
            <Sidebar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                userName={admin?.username}
                isAdmin={true}
            // No need to pass handleLogout to Sidebar, it handles it internally if isAdmin is passed
            />
            <div className="dashboard-main-content">
                {renderContent()}
            </div>
        </div>
    );
}

export default AdminDashboard;
