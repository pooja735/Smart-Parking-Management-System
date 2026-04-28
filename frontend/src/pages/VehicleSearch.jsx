import React, { useState } from 'react';
import axios from 'axios';
import { FaSearch, FaUser, FaBuilding, FaClock } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './AdminDashboard.css';

const API_BASE = 'http://localhost:5000/api';

const VehicleSearch = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [results, setResults] = useState([]);
    const [searched, setSearched] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) {
            toast.warning('Please enter a vehicle number.');
            return;
        }

        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/admin/search-vehicle`, {
                params: { vehicleNumber: searchQuery.trim() }
            });
            if (res.data.success) {
                setResults(res.data.data);
            }
        } catch (error) {
            console.error('Error searching:', error);
            toast.error('Search failed. Please try again.');
        } finally {
            setLoading(false);
            setSearched(true);
        }
    };

    return (
        <div className="dashboard-submodule fade-in">
            <h2 className="module-title">Vehicle Records Search</h2>
            
            <div className="glass-card" style={{ marginBottom: '2rem', padding: '1.5rem' }}>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '300px', position: 'relative' }}>
                        <FaSearch style={{ position: 'absolute', top: '50%', left: '1rem', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Enter Car / Vehicle Number (e.g. AP 09 BD 1234)"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ minWidth: '120px' }}>
                        {loading ? 'Searching...' : 'Search'}
                    </button>
                </form>
            </div>

            {searched && (
                <div className="table-container fade-in">
                    <h3 className="section-title">
                        {results.length > 0 ? `Found ${results.length} record(s)` : 'No records found'}
                    </h3>
                    
                    {results.length > 0 && (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Status</th>
                                    <th>Vehicle Number</th>
                                    <th>User Name</th>
                                    <th>Location & Slot</th>
                                    <th>Time (In/Out)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.map((log) => (
                                    <tr key={log.log_id}>
                                        <td>
                                            <span className={`badge badge-${log.log_status.toLowerCase()}`}>
                                                {log.log_status}
                                            </span>
                                        </td>
                                        <td><strong>{log.vehicle_number}</strong></td>
                                        <td><FaUser style={{color:'var(--text-muted)', marginRight:'5px'}}/> {log.display_name}</td>
                                        <td>
                                            <div><FaBuilding style={{color:'var(--text-muted)', marginRight:'5px'}}/> {log.mall_name}</div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                                Floor: {log.floor_location} | Slot: {log.slot_number}
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{display:'flex', alignItems:'center', gap:'5px'}} title="Time From (Entry)">
                                                <FaClock style={{color:'var(--available-color)'}}/> 
                                                <span>{new Date(log.entry_time).toLocaleString()}</span>
                                            </div>
                                            {log.exit_time && (
                                                <div style={{display:'flex', alignItems:'center', gap:'5px', marginTop:'4px'}} title="Time End (Exit)">
                                                    <FaClock style={{color:'var(--text-muted)'}}/> 
                                                    <span style={{color: 'var(--text-muted)'}}>{new Date(log.exit_time).toLocaleString()}</span>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
};

export default VehicleSearch;
