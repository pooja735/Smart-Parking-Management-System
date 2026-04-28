import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { FaArrowLeft, FaTrafficLight } from 'react-icons/fa';
import './TrafficMonitor.css';

const API_BASE = 'http://localhost:5000/api';

function TrafficMonitor({ isEmbedded = false }) {
    const [trafficData, setTrafficData] = useState([]);
    const [loading, setLoading] = useState(true);

    const [selectedMall, setSelectedMall] = useState('');
    const [malls, setMalls] = useState([]);

    useEffect(() => {
        fetchMalls();
    }, []);

    useEffect(() => {
        fetchTrafficData();
        const interval = setInterval(fetchTrafficData, 5000);
        return () => clearInterval(interval);
    }, [selectedMall]);

    const fetchMalls = async () => {
        try {
            const response = await axios.get(`${API_BASE}/malls`);
            if (response.data.success) {
                setMalls(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching malls:', error);
        }
    };

    const fetchTrafficData = async () => {
        try {
            const url = selectedMall
                ? `${API_BASE}/traffic?mall=${encodeURIComponent(selectedMall)}`
                : `${API_BASE}/traffic`;
            const response = await axios.get(url);
            if (response.data.success) {
                setTrafficData(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching traffic data:', error);
        } finally {
            setLoading(false);
        }
    };

    const getDensityLevel = (density) => {
        if (!density) return 'low';
        if (density < 30) return 'low';
        if (density < 70) return 'medium';
        return 'high';
    };

    const getDensityColor = (density) => {
        const level = getDensityLevel(density);
        if (level === 'low') return '#10b981';
        if (level === 'medium') return '#f59e0b';
        return '#ef4444';
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loader"></div>
                <div className="loading-text">Loading traffic data...</div>
            </div>
        );
    }

    return (
        <div className={`traffic-monitor ${isEmbedded ? 'embedded' : 'page'}`}>
            <div className={isEmbedded ? '' : 'container'}>
                <div className="page-header">
                    {!isEmbedded && (
                        <Link to="/user" className="btn btn-secondary">
                            <FaArrowLeft /> Back to Dashboard
                        </Link>
                    )}
                    <h1 className="page-title">Traffic Monitor</h1>
                    <p className="page-subtitle">Real-time traffic density and congestion monitoring</p>
                </div>

                <div className="filter-bar" style={{ marginBottom: '1.5rem' }}>
                    <select
                        className="input"
                        value={selectedMall}
                        onChange={(e) => setSelectedMall(e.target.value)}
                        style={{ maxWidth: '300px', padding: '0.8rem', borderRadius: '0.5rem' }}
                    >
                        <option value="">All Malls</option>
                        {malls.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                </div>

                <div className="traffic-grid fade-in">
                    {trafficData.length > 0 ? (
                        trafficData.map((zone) => (
                            <div key={zone.zone_id} className="traffic-card glass-card">
                                <div className="traffic-header">
                                    <div className="traffic-icon">
                                        <FaTrafficLight />
                                    </div>
                                    <h3>{zone.zone_name}</h3>
                                </div>

                                <div className="traffic-density">
                                    <div className="density-label">Current Status</div>
                                    <div className="density-value" style={{ color: getDensityColor(zone.density_level) }}>
                                        {zone.density_level}% Full
                                    </div>
                                </div>

                                <div className="density-bar">
                                    <div
                                        className="density-fill"
                                        style={{
                                            width: `${zone.density_level}%`,
                                            background: getDensityColor(zone.density_level)
                                        }}
                                    ></div>
                                </div>

                                <div className="density-status">
                                    {zone.density_level < 30 ? (
                                        <span className="status-badge low" style={{ background: '#10b981' }}>
                                            Low Traffic ({zone.occupied_slots || 0}/{zone.total_slots || 0} Slots)
                                        </span>
                                    ) : zone.density_level >= 70 ? (
                                        <span className="status-badge high" style={{ background: '#ef4444' }}>
                                            Heavy Traffic ({zone.occupied_slots || 0}/{zone.total_slots || 0} Slots)
                                        </span>
                                    ) : (
                                        <span className="status-badge medium" style={{ background: '#f59e0b' }}>
                                            Moderate Traffic ({zone.occupied_slots || 0}/{zone.total_slots || 0} Slots)
                                        </span>
                                    )}
                                </div>

                                {zone.location && (
                                    <div className="zone-location">
                                        📍 {zone.location}
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="no-data">
                            <p>No traffic data available at the moment.</p>
                        </div>
                    )}
                </div>

                <div className="traffic-legend fade-in">
                    <h3>Traffic Density Levels</h3>
                    <div className="legend-items">
                        <div className="legend-item-traffic">
                            <div className="legend-color-traffic" style={{ background: '#10b981' }}></div>
                            <div>
                                <div className="legend-title">Low (0-30%)</div>
                                <div className="legend-desc">Free flowing traffic</div>
                            </div>
                        </div>
                        <div className="legend-item-traffic">
                            <div className="legend-color-traffic" style={{ background: '#f59e0b' }}></div>
                            <div>
                                <div className="legend-title">Medium (30-70%)</div>
                                <div className="legend-desc">Moderate congestion</div>
                            </div>
                        </div>
                        <div className="legend-item-traffic">
                            <div className="legend-color-traffic" style={{ background: '#ef4444' }}></div>
                            <div>
                                <div className="legend-title">High (70-100%)</div>
                                <div className="legend-desc">Heavy congestion</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default TrafficMonitor;
