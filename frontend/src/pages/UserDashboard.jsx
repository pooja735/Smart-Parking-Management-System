import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaParking, FaCar, FaMapMarkerAlt, FaChartBar, FaArrowLeft, FaUserCircle } from 'react-icons/fa';
import VehicleManager from '../components/VehicleManager';
import Sidebar from '../components/Sidebar';
import ParkingSlots from './ParkingSlots';
import TrafficMonitor from './TrafficMonitor';
import UserProfile from '../components/UserProfile';
import ParkingHistory from '../components/ParkingHistory';
import './UserDashboard.css';

const API_BASE = 'http://localhost:5000/api';

function UserDashboard() {
    const [activeTab, setActiveTab] = useState('overview');
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            setCurrentUser(JSON.parse(userStr));
            fetchStats();
        } else {
            navigate('/login');
        }

        const interval = setInterval(fetchStats, 5000);
        return () => clearInterval(interval);
    }, []);

    const fetchStats = async () => {
        try {
            const response = await axios.get(`${API_BASE}/stats`);
            if (response.data.success) {
                setStats(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loader"></div>
                <div className="loading-text">Loading dashboard...</div>
            </div>
        );
    }

    const occupancyRate = stats ? Math.round((stats.occupied / stats.total) * 100) : 0;

    const renderContent = () => {
        switch (activeTab) {
            case 'profile':
                return (
                    <div className="dashboard-submodule fade-in">
                        <UserProfile
                            userId={currentUser?.id}
                            onUpdate={(updatedUser) => setCurrentUser(updatedUser)}
                        />
                    </div>
                );
            case 'history':
                return (
                    <div className="dashboard-submodule fade-in">
                        <ParkingHistory userId={currentUser?.id} />
                    </div>
                );
            case 'vehicles':
                return (
                    <div className="dashboard-submodule fade-in">
                        <h2 className="module-title">My Vehicles</h2>
                        <VehicleManager userId={currentUser?.id} />
                    </div>
                );
            case 'parking':
                return <ParkingSlots isEmbedded={true} />;
            case 'traffic':
                return <TrafficMonitor isEmbedded={true} />;
            case 'overview':
            default:
                return (
                    <div className="dashboard-overview fade-in">
                        <div className="welcome-banner">
                            <h1>Welcome back, {currentUser?.name}!</h1>
                            <p>Here's what's happening in your parking space today.</p>
                        </div>

                        {/* Stats Cards */}
                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                                    <FaParking />
                                </div>
                                <div className="stat-value">{stats?.available || 0}</div>
                                <div className="stat-label">Available Slots</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
                                    <FaCar />
                                </div>
                                <div className="stat-value">{stats?.occupied || 0}</div>
                                <div className="stat-label">Occupied Slots</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
                                    <FaMapMarkerAlt />
                                </div>
                                <div className="stat-value">{stats?.reserved || 0}</div>
                                <div className="stat-label">Reserved Slots</div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                                    <FaChartBar />
                                </div>
                                <div className="stat-value">{occupancyRate}%</div>
                                <div className="stat-label">Occupancy Rate</div>
                            </div>
                        </div>

                        {/* Quick Actions Replaced/Modified to switch tabs */}
                        <div className="quick-actions">
                            <h2 className="section-title">Quick Actions</h2>
                            <div className="action-cards">
                                <div onClick={() => setActiveTab('parking')} className="action-card glass-card clickable">
                                    <div className="action-icon">
                                        <FaParking />
                                    </div>
                                    <h3>Find Parking</h3>
                                    <p>Browse available parking slots by floor and location</p>
                                    <div className="action-arrow">→</div>
                                </div>

                                <div onClick={() => setActiveTab('traffic')} className="action-card glass-card clickable">
                                    <div className="action-icon">
                                        <FaChartBar />
                                    </div>
                                    <h3>Traffic Monitor</h3>
                                    <p>Check real-time traffic density and congestion levels</p>
                                    <div className="action-arrow">→</div>
                                </div>
                            </div>
                        </div>

                        {/* Availability Chart */}
                        <div className="availability-section">
                            <h2 className="section-title">Parking Availability Overview</h2>
                            <div className="availability-chart glass-card">
                                <div className="chart-bars">
                                    <div className="chart-bar">
                                        <div
                                            className="chart-fill available"
                                            style={{ width: `${stats ? (stats.available / stats.total * 100) : 0}%` }}
                                        >
                                            <span className="chart-label">{stats?.available}</span>
                                        </div>
                                    </div>
                                    <div className="chart-bar">
                                        <div
                                            className="chart-fill occupied"
                                            style={{ width: `${stats ? (stats.occupied / stats.total * 100) : 0}%` }}
                                        >
                                            <span className="chart-label">{stats?.occupied}</span>
                                        </div>
                                    </div>
                                    <div className="chart-bar">
                                        <div
                                            className="chart-fill reserved"
                                            style={{ width: `${stats ? (stats.reserved / stats.total * 100) : 0}%` }}
                                        >
                                            <span className="chart-label">{stats?.reserved}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="chart-legend">
                                    <div className="legend-item">
                                        <span className="legend-color available"></span>
                                        <span>Available</span>
                                    </div>
                                    <div className="legend-item">
                                        <span className="legend-color occupied"></span>
                                        <span>Occupied</span>
                                    </div>
                                    <div className="legend-item">
                                        <span className="legend-color reserved"></span>
                                        <span>Reserved</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
        }
    };

    return (
        <div className="user-dashboard-layout">
            <Sidebar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                userName={currentUser?.name}
            />
            <div className="dashboard-main-content">
                {renderContent()}
            </div>
        </div>
    );
}

export default UserDashboard;
