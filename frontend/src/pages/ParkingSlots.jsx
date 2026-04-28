import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { FaArrowLeft, FaCar, FaMapMarkerAlt, FaMotorcycle, FaBuilding, FaFilter, FaStopwatch, FaRupeeSign } from 'react-icons/fa';
import { toast } from 'react-toastify';
import BookingModal from '../components/BookingModal';
import './ParkingSlots.css';

const API_BASE = 'http://localhost:5000/api';

function ParkingSlots({ isEmbedded = false, isAdmin = false }) {
    const [malls, setMalls] = useState([]);
    const [slots, setSlots] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedMall, setSelectedMall] = useState('');
    const [slotsVisible, setSlotsVisible] = useState(false);
    const [userVehicles, setUserVehicles] = useState([]);
    const [selectedVehicleId, setSelectedVehicleId] = useState('');
    const [selectedFloor, setSelectedFloor] = useState('All');
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();

    // State for pricing
    const [pricing, setPricing] = useState({
        twoWheeler: { description: "Loading..." },
        fourWheeler: { description: "Loading..." }
    });

    // Resolve isAdmin: either prop or from route state
    const adminMode = isAdmin || (location.state && location.state.isAdmin);

    useEffect(() => {
        fetchMalls();
        fetchPricing();
        const userStr = localStorage.getItem('user');
        if (userStr) {
            const user = JSON.parse(userStr);
            setCurrentUser(user);
            fetchUserVehicles(user.id);
        }
    }, []);

    const fetchPricing = async () => {
        try {
            const response = await axios.get(`${API_BASE}/pricing`);
            if (response.data.success && response.data.rates) {
                setPricing(response.data.rates);
            }
        } catch (error) {
            console.error('Error fetching pricing:', error);
        }
    };

    // Fetch slots periodically ONLY if they are currently visible
    useEffect(() => {
        let interval;
        if (slotsVisible && selectedMall) {
            interval = setInterval(fetchSlots, 5000);
        }
        return () => clearInterval(interval);
    }, [slotsVisible, selectedMall]);

    const fetchMalls = async () => {
        try {
            console.log('Fetching malls from:', `${API_BASE}/malls`);
            const response = await axios.get(`${API_BASE}/malls`);
            console.log('Malls response:', response.data);
            if (response.data.success) {
                setMalls(response.data.data);
                if (response.data.data.length > 0) {
                    setSelectedMall(response.data.data[0]);
                } else {
                    toast.warning('No malls found in database.');
                }
            } else {
                toast.error('Failed to load malls: ' + response.data.message);
            }
        } catch (error) {
            console.error('Error fetching malls:', error);
            toast.error('Could not connect to server. Is it running?');
        }
    };

    const fetchUserVehicles = async (userId) => {
        try {
            const response = await axios.get(`${API_BASE}/user/vehicles/${userId}`);
            if (response.data.success) {
                setUserVehicles(response.data.data);
                if (response.data.data.length > 0) {
                    setSelectedVehicleId(response.data.data[0].vehicle_id);
                }
            }
        } catch (error) {
            console.error('Error fetching vehicles:', error);
        }
    };

    const fetchSlots = async () => {
        if (!selectedMall) return;
        setLoading(true);
        try {
            // Always use MySQL as source of truth for LIVE slot statuses.
            // Neo4j layout has stale statuses (snapshotted at sync time) — using it
            // caused collisions where users could click "Available" on an already-Reserved slot.
            const response = await axios.get(`${API_BASE}/slots?mall=${encodeURIComponent(selectedMall)}`);
            if (response.data.success) {
                setSlots(response.data.data);
                setSlotsVisible(true);
            }
        } catch (error) {
            console.error('Error fetching slots:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleShowSlots = () => {
        fetchSlots();
    };

    // Get selected vehicle details
    const selectedVehicle = userVehicles.find(v => v.vehicle_id == selectedVehicleId);

    // Improved Vehicle Type Detection
    let vehicleType = '4-Wheeler';
    if (selectedVehicle) {
        vehicleType = selectedVehicle.vehicle_type;
    } else if (selectedVehicleId === 'temp-bike') {
        vehicleType = '2-Wheeler';
    } else if (selectedVehicleId === 'temp-car') {
        vehicleType = '4-Wheeler';
    } else if (adminMode) {
        vehicleType = '4-Wheeler'; // default view
    }

    // 1. First, strict filter by vehicle type
    const slotsMatchingVehicle = slots.filter(slot => {
        if (adminMode) return true; // Admin sees all
        if (vehicleType === '2-Wheeler') return slot.type_id === 1; // Strict 2-Wheeler
        return slot.type_id === 2; // Strict 4-Wheeler
    });

    // 2. Dynamic Floor Calculation based on MATCHING slots (hides irrelevant floors)
    const availableFloors = [...new Set(slotsMatchingVehicle.map(s => s.floor_location))].sort((a, b) => {
        const rank = { G: 0, '-1': 1, '-2': 2 };
        const ra = rank[String(a)] ?? 99;
        const rb = rank[String(b)] ?? 99;
        if (ra !== rb) return ra - rb;
        return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    });

    // 3. Final filter based on selected Floor
    const filteredSlots = slotsMatchingVehicle.filter(slot => {
        if (selectedFloor !== 'All' && String(slot.floor_location) !== String(selectedFloor)) {
            return false;
        }
        return true;
    });

    const handleSlotClick = (slot) => {
        if (!currentUser) {
            toast.warning('Please login to reserve a slot');
            navigate('/login');
            return;
        }
        const st = (slot.status || '').trim();
        const lower = st.toLowerCase();
        if (lower === 'available') {
            setSelectedSlot(slot);
            setShowModal(true);
            return;
        }
        if (lower === 'occupied') {
            toast.error(
                `This slot is occupied. Slot ${slot.slot_number} (Floor ${slot.floor_location}) is not available for booking.`
            );
            return;
        }
        if (lower === 'reserved') {
            toast.warning(
                `This slot is already reserved. Try another slot or wait until it becomes available.`
            );
            return;
        }
        if (lower === 'maintenance') {
            toast.warning('This slot is under maintenance. Please choose another slot.');
            return;
        }
        if (lower === 'expired') {
            toast.warning('This reservation has expired. Please refresh or pick another slot.');
            return;
        }
        toast.error(`This slot cannot be booked (status: ${st || 'unknown'}).`);
    };

    const handleBookingSuccess = () => {
        setShowModal(false);
        setSelectedSlot(null);
        fetchSlots();
    };

    const getStatusClass = (status) => {
        return status.toLowerCase().replace(' ', '-');
    };

    const LAYOUT_GROUPS = [2, 4, 2];

    const buildParkingRows = (floorSlots) => {
        const rows = [];
        const perRow = LAYOUT_GROUPS.reduce((a, b) => a + b, 0);
        for (let i = 0; i < floorSlots.length; i += perRow) {
            const chunk = floorSlots.slice(i, i + perRow);
            let cursor = 0;
            const groups = LAYOUT_GROUPS.map((count) => {
                const g = chunk.slice(cursor, cursor + count);
                cursor += count;
                return g;
            });
            rows.push(groups);
        }
        return rows;
    };


    return (
        <div className={`parking-slots ${isEmbedded ? 'embedded' : 'page'}`}>
            <div className={isEmbedded ? '' : 'container'}>
                <div className="page-header">
                    {!isEmbedded && (
                        <Link to="/user" className="btn btn-secondary">
                            <FaArrowLeft /> Back to Dashboard
                        </Link>
                    )}
                    <h1 className="page-title">Find Parking</h1>
                </div>

                {/* Filters Section */}
                {/* Filters Section */}
                <div className="filters-section glass-card fade-in">
                    <div className="filters-row" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                        {/* Mall Selector */}
                        <div className="filter-group" style={{ flex: 1, minWidth: '200px' }}>
                            <label><FaBuilding /> Select Mall</label>
                            <select
                                value={selectedMall}
                                onChange={(e) => {
                                    setSelectedMall(e.target.value);
                                    setSlotsVisible(false); // Hide slots when mall changes until button clicked
                                }}
                                className="select-input"
                            >
                                {malls.map(mall => (
                                    <option key={mall} value={mall}>{mall}</option>
                                ))}
                            </select>
                        </div>

                        {/* Vehicle Selector - Only for Users */}
                        {!adminMode && (
                            <div className="filter-group" style={{ flex: 1, minWidth: '200px' }}>
                                <label><FaCar /> Select Vehicle</label>
                                {currentUser ? (
                                    <select
                                        value={selectedVehicleId}
                                        onChange={(e) => setSelectedVehicleId(e.target.value)}
                                        className="select-input"
                                    >
                                        {userVehicles.map(v => (
                                            <option key={v.vehicle_id} value={v.vehicle_id}>
                                                {v.vehicle_name} ({v.vehicle_number}) - {v.vehicle_type}
                                            </option>
                                        ))}
                                        {userVehicles.length === 0 && (
                                            <>
                                                <option value="temp-car">Generic Car (4-Wheeler)</option>
                                                <option value="temp-bike">Generic Bike (2-Wheeler)</option>
                                            </>
                                        )}
                                    </select>
                                ) : (
                                    <div className="login-prompt">
                                        <Link to="/login">Login to select vehicle</Link>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="filter-group" style={{ minWidth: '150px' }}>
                            <button
                                className="btn btn-primary"
                                onClick={handleShowSlots}
                                disabled={loading || !selectedMall}
                                style={{ width: '100%', height: '42px', marginTop: 'auto' }}
                            >
                                {loading ? 'Loading...' : 'Show Slots'}
                            </button>
                        </div>
                    </div>

                    {/* Pricing Info */}
                    {/* New Neat Pricing Layout */}
                    <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                        <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                            <FaStopwatch /> Current Parking Rates
                        </h4>

                        <div className="pricing-cards-container">
                            {/* Car Card */}
                            <div className="pricing-card">
                                <div className="pricing-icon-box car">
                                    <FaCar />
                                </div>
                                <div className="pricing-details">
                                    <h5>4-Wheeler (Cars)</h5>
                                    <div className="price-row">
                                        <span>First Hour:</span>
                                        <span className="price-highlight">
                                            <FaRupeeSign size={12} />
                                            {pricing.fourWheeler?.base || 30}
                                        </span>
                                    </div>
                                    <div className="price-row">
                                        <span>Extra Hours:</span>
                                        <span className="price-secondary">
                                            + <FaRupeeSign size={10} />
                                            {pricing.fourWheeler?.extra || 10} / hr
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Bike Card */}
                            <div className="pricing-card">
                                <div className="pricing-icon-box bike">
                                    <FaMotorcycle />
                                </div>
                                <div className="pricing-details">
                                    <h5>2-Wheeler (Bikes)</h5>
                                    <div className="price-row">
                                        <span>First Hour:</span>
                                        <span className="price-highlight">
                                            <FaRupeeSign size={12} />
                                            {pricing.twoWheeler?.base || 10}
                                        </span>
                                    </div>
                                    <div className="price-row">
                                        <span>Extra Hours:</span>
                                        <span className="price-secondary">
                                            + <FaRupeeSign size={10} />
                                            {pricing.twoWheeler?.extra || 10} / {pricing.twoWheeler?.duration || 3} hrs
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Only show content if slots are visible */}
                {slotsVisible && (
                    <>
                        {/* Floor Filter */}
                        <div className="floor-filter fade-in">
                            <button
                                className={`floor-btn ${selectedFloor === 'All' ? 'active' : ''}`}
                                onClick={() => setSelectedFloor('All')}
                            >
                                🏢 All Floors
                            </button>
                            {availableFloors.map(floor => (
                                <button
                                    key={floor}
                                    className={`floor-btn ${selectedFloor === floor ? 'active' : ''}`}
                                    onClick={() => setSelectedFloor(floor)}
                                >
                                    📍 Floor {floor}
                                </button>
                            ))}
                        </div>

                        {/* Legend */}
                        <div className="status-legend fade-in">
                            <div className="legend-item">
                                <span className="status-indicator available"></span>
                                <span style={{ color: 'var(--text-primary)' }}>Available</span>
                            </div>
                            <div className="legend-item">
                                <span className="status-indicator occupied"></span>
                                <span style={{ color: 'var(--text-primary)' }}>Occupied</span>
                            </div>
                            <div className="legend-item">
                                <span className="status-indicator reserved"></span>
                                <span style={{ color: 'var(--text-primary)' }}>Reserved</span>
                            </div>
                        </div>

                        {/* Slots Grid */}
                        <div className="slots-container fade-in">
                            {availableFloors.length > 0 ? (
                                availableFloors.map(floor => {
                                    const floorSlots = filteredSlots.filter(
                                        slot => (selectedFloor === 'All' || String(slot.floor_location) === String(selectedFloor)) &&
                                            String(slot.floor_location) === String(floor)
                                    ).sort((a, b) => {
                                        // Robust Natural Sort: Remove separators to handle "G - 51" vs "G-1"
                                        // This ensures logical numeric sorting regardless of formatting
                                        const normA = a.slot_number.replace(/[- ]/g, '');
                                        const normB = b.slot_number.replace(/[- ]/g, '');
                                        return normA.localeCompare(normB, undefined, { numeric: true, sensitivity: 'base' });
                                    });

                                    if (floorSlots.length === 0) return null;

                                    return (
                                        <div key={floor} className="floor-section">
                                            <h2 className="floor-title">
                                                <FaMapMarkerAlt /> Floor {floor}
                                                <span className="floor-badge">
                                                    {adminMode ? 'All Vehicles' : (vehicleType === '2-Wheeler' ? <FaMotorcycle /> : <FaCar />)}
                                                </span>
                                            </h2>
                                            <div className="parking-map-layout">
                                                <div className="floor-gate entry-gate">
                                                    <span>⬇ ENTRANCE ⬇</span>
                                                </div>
                                                {buildParkingRows(floorSlots).map((row, rowIdx, arr) => (
                                                    <React.Fragment key={`${floor}-row-${rowIdx}`}>
                                                        <div className="parking-map-row">
                                                        {row.flatMap((group, gIdx) => {
                                                            const groupNode = (
                                                                <div
                                                                    key={`${floor}-row-${rowIdx}-group-${gIdx}`}
                                                                    className={`parking-map-group parking-map-group-size-${LAYOUT_GROUPS[gIdx]}`}
                                                                >
                                                                    {group.map((slot) => (
                                                                        <div
                                                                            key={slot.slot_id}
                                                                            className={`slot-card ${getStatusClass(slot.status)} ${slot.status === 'Available' ? 'clickable' : ''}`}
                                                                            onClick={() => handleSlotClick(slot)}
                                                                        >
                                                                            <div className="slot-icon">
                                                                                {slot.type_id === 1 ? <FaMotorcycle /> : <FaCar />}
                                                                            </div>
                                                                            <div className="slot-number">{slot.slot_number}</div>
                                                                            <div className={`slot-status badge badge-${getStatusClass(slot.status)}`}>
                                                                                {slot.status}
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            );
                                                            if (gIdx === row.length - 1) return [groupNode];
                                                            return [
                                                                groupNode,
                                                                <div
                                                                    key={`${floor}-row-${rowIdx}-gap-${gIdx}`}
                                                                    className="parking-aisle-gap"
                                                                >
                                                                    <span>↕ DRIVEWAY ↕</span>
                                                                </div>
                                                            ];
                                                        })}
                                                        </div>
                                                        {rowIdx < arr.length - 1 && (
                                                            <div className="parking-horizontal-driveway">
                                                                <span>⬅ MAIN DRIVEWAY ➡</span>
                                                            </div>
                                                        )}
                                                    </React.Fragment>
                                                ))}
                                                <div className="floor-gate exit-gate">
                                                    <span>⬆ EXIT ⬆</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="no-slots">
                                    <p>No floors found for this mall.</p>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {slotsVisible && filteredSlots.length === 0 && (
                    <div className="no-slots" style={{ textAlign: 'center', marginTop: '2rem', color: 'var(--text-secondary)' }}>
                        <p>No parking slots found matching your criteria.</p>
                    </div>
                )}

                {!slotsVisible && (
                    <div className="instruction-message" style={{ textAlign: 'center', marginTop: '3rem', opacity: 0.7 }}>
                        <p style={{ fontSize: '1.2rem' }}>Please select a mall and click <strong>"Show Slots"</strong> to view availability.</p>
                    </div>
                )}
            </div>

            {showModal && selectedSlot && (
                <BookingModal
                    slot={selectedSlot}
                    currentUser={currentUser}
                    selectedVehicle={selectedVehicle || { vehicle_number: '', vehicle_name: 'Guest Vehicle' }}
                    pricingRates={pricing}
                    onClose={() => setShowModal(false)}
                    onSuccess={handleBookingSuccess}
                />
            )}
        </div>
    );
}

export default ParkingSlots;
