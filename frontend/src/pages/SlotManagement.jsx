import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaArrowLeft, FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './SlotManagement.css';

const API_BASE = 'http://localhost:5000/api';

function SlotManagement({ isEmbedded = false }) {
    const [slots, setSlots] = useState([]);
    const [malls, setMalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentSlot, setCurrentSlot] = useState(null);
    const [selectedMallFilter, setSelectedMallFilter] = useState(''); // Filter for table
    const [isCustomMall, setIsCustomMall] = useState(false); // Track custom mall entry
    const [searchQuery, setSearchQuery] = useState(''); // Search state

    const [formData, setFormData] = useState({
        typeId: '1',
        slotNumber: '',
        floorLocation: '',
        mallName: 'Inorbit Mall',
        status: 'Available'
    });
    const [message, setMessage] = useState({ type: '', text: '' });
    const navigate = useNavigate();

    // ... (useEffect hooks match exactly) ...

    useEffect(() => {
        const adminData = localStorage.getItem('admin');
        if (!adminData) {
            navigate('/admin/login');
            return;
        }
        fetchMalls();
        fetchSlots();
    }, [navigate]);

    useEffect(() => {
        fetchSlots();
    }, [selectedMallFilter]);

    // ... (fetchMalls and fetchSlots can stay similar, but we'll sort in frontend) ...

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

    const fetchSlots = async () => {
        try {
            const url = selectedMallFilter
                ? `${API_BASE}/slots?mall=${encodeURIComponent(selectedMallFilter)}`
                : `${API_BASE}/slots`;

            const response = await axios.get(url);
            if (response.data.success) {
                setSlots(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching slots:', error);
        } finally {
            setLoading(false);
        }
    };

    // FILTER & SORT LOGIC
    const getFilteredAndSortedSlots = () => {
        let result = [...slots];

        // 1. Search Filter
        if (searchQuery) {
            const lowerQuery = searchQuery.toLowerCase();
            result = result.filter(slot =>
                slot.slot_number.toLowerCase().includes(lowerQuery) ||
                slot.mall_name.toLowerCase().includes(lowerQuery) ||
                slot.status.toLowerCase().includes(lowerQuery) ||
                (slot.type_id === 1 ? '2-wheeler' : '4-wheeler').includes(lowerQuery)
            );
        }

        // 2. Sort by ID (Ascending) - Primary requested order
        result.sort((a, b) => a.slot_id - b.slot_id);

        return result;
    };

    const filteredSlots = getFilteredAndSortedSlots();

    // ... (Handlers) ...

    const handleAdd = () => {
        setEditMode(false);
        setCurrentSlot(null);
        setIsCustomMall(false);
        setFormData({
            typeId: '1',
            slotNumber: '',
            floorLocation: '',
            mallName: malls.length > 0 ? malls[0] : 'Inorbit Mall',
            status: 'Available'
        });
        setShowModal(true);
        setMessage({ type: '', text: '' });
    };

    // ... (handleEdit, handleDelete, handleSubmit match exactly) ...

    const handleEdit = (slot) => {
        setEditMode(true);
        setCurrentSlot(slot);
        const isKnownMall = malls.includes(slot.mall_name);
        setIsCustomMall(!isKnownMall);
        setFormData({
            typeId: slot.type_id?.toString() || '1',
            slotNumber: slot.slot_number,
            floorLocation: slot.floor_location,
            mallName: slot.mall_name,
            status: slot.status
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this slot?')) return;
        try {
            await axios.delete(`${API_BASE}/admin/slots/${id}`);
            toast.success('Slot deleted successfully');
            fetchSlots();
        } catch (error) {
            const msg = error.response?.data?.message || 'Failed to delete slot';
            toast.error(msg);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editMode && currentSlot) {
                await axios.put(`${API_BASE}/admin/slots/${currentSlot.slot_id}`, formData);
                toast.success('Slot updated successfully');
            } else {
                await axios.post(`${API_BASE}/admin/slots`, formData);
                toast.success('Slot created successfully');
            }
            setShowModal(false);
            fetchSlots();
            fetchMalls(); // Refresh mall list in case a new mall was added
        } catch (error) {
            const msg = error.response?.data?.message || 'Operation failed';
            toast.error(msg);
        }
    };

    const [showManualEntryModal, setShowManualEntryModal] = useState(false);
    const [manualEntryData, setManualEntryData] = useState({
        slotId: '',
        slotNumber: '',
        mallName: '',
        vehicleNumber: '',
        vehicleType: 'Car',
        vehicleColor: '',
        guestName: ''
    });

    const handleManualEntryOpen = (slot) => {
        setManualEntryData({
            slotId: slot.slot_id,
            slotNumber: slot.slot_number,
            mallName: slot.mall_name,
            vehicleNumber: '',
            vehicleType: slot.type_id === 1 ? 'Bike' : 'Car',
            vehicleColor: '',
            guestName: ''
        });
        setShowManualEntryModal(true);
    };

    const submitManualEntry = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post(`${API_BASE}/admin/entry`, {
                slotId: manualEntryData.slotId,
                vehicleNumber: manualEntryData.vehicleNumber.toUpperCase(),
                vehicleType: manualEntryData.vehicleType,
                vehicleColor: manualEntryData.vehicleColor,
                guestName: manualEntryData.guestName
            });
            if (res.data.success) {
                toast.success('Manual Entry Successful');
                setShowManualEntryModal(false);
                fetchSlots();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Entry Failed');
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loader"></div>
                <div className="loading-text">Loading slots...</div>
            </div>
        );
    }

    return (
        <div className="slot-management page">
            <div className="container">
                {!isEmbedded && (
                    <div className="page-header">
                        <Link to="/admin" className="btn btn-secondary">
                            <FaArrowLeft /> Back to Admin
                        </Link>
                        <h1 className="page-title">Slot Management</h1>
                        <p className="page-subtitle">Manage parking slot inventory</p>
                    </div>
                )}

                <div className="management-header fade-in">
                    <div className="search-bar" style={{ display: 'flex', gap: '1rem' }}>
                        <select
                            className="input"
                            value={selectedMallFilter}
                            onChange={(e) => setSelectedMallFilter(e.target.value)}
                            style={{ maxWidth: '200px' }}
                        >
                            <option value="">All Malls</option>
                            {malls.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <input
                            type="text"
                            className="input"
                            placeholder="Search by slot, type, status..."
                            style={{ maxWidth: '300px' }}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <button className="btn btn-primary" onClick={handleAdd}>
                        <FaPlus /> Add New Slot
                    </button>
                </div>

                <div className="table-container fade-in">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Mall Name</th>
                                <th>Slot Number</th>
                                <th>Floor Location</th>
                                <th>Slot Type</th>
                                <th>Status</th>
                                <th>Last Updated</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSlots.map((slot) => (
                                <tr key={slot.slot_id}>
                                    <td>{slot.slot_id}</td>
                                    <td>{slot.mall_name}</td>
                                    <td><strong>{slot.slot_number}</strong></td>
                                    <td>{slot.floor_location}</td>
                                    <td>
                                        {slot.type_id === 1 ? '2-Wheeler' :
                                            slot.type_id === 2 ? '4-Wheeler' :
                                                slot.type_id === 3 ? 'Disabled' :
                                                    slot.type_id === 4 ? 'EV Charging' :
                                                        `Type ${slot.type_id}`}
                                    </td>
                                    <td>
                                        <span className={`badge badge-${slot.status.toLowerCase().replace(' ', '-')}`}>
                                            {slot.status}
                                        </span>
                                    </td>
                                    <td>{slot.last_status_update ? new Date(slot.last_status_update).toLocaleString() : 'N/A'}</td>
                                    <td>
                                        <div className="action-buttons">
                                            {slot.status === 'Available' && (
                                                <button
                                                    className="btn-icon btn-success"
                                                    onClick={() => handleManualEntryOpen(slot)}
                                                    title="Manual Entry (Walk-in)"
                                                    style={{ backgroundColor: '#28a745', color: 'white' }}
                                                >
                                                    <FaPlus />
                                                </button>
                                            )}
                                            <button
                                                className="btn-icon btn-edit"
                                                onClick={() => handleEdit(slot)}
                                                title={
                                                    slot.status === 'Occupied' || slot.status === 'Reserved'
                                                        ? 'Cannot edit while Occupied or Reserved — exit vehicle first'
                                                        : 'Edit'
                                                }
                                                disabled={slot.status === 'Occupied' || slot.status === 'Reserved'}
                                                style={{
                                                    opacity: slot.status === 'Occupied' || slot.status === 'Reserved' ? 0.35 : 1,
                                                    cursor: slot.status === 'Occupied' || slot.status === 'Reserved' ? 'not-allowed' : 'pointer'
                                                }}
                                            >
                                                <FaEdit />
                                            </button>
                                            <button
                                                className="btn-icon btn-delete"
                                                onClick={() => handleDelete(slot.slot_id)}
                                                title={
                                                    slot.status === 'Occupied' || slot.status === 'Reserved'
                                                        ? 'Cannot delete while Occupied or Reserved'
                                                        : 'Delete'
                                                }
                                                disabled={slot.status === 'Occupied' || slot.status === 'Reserved'}
                                                style={{
                                                    opacity: slot.status === 'Occupied' || slot.status === 'Reserved' ? 0.35 : 1,
                                                    cursor: slot.status === 'Occupied' || slot.status === 'Reserved' ? 'not-allowed' : 'pointer'
                                                }}
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal for Edit/Add Slot */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{editMode ? 'Edit Slot' : 'Add New Slot'}</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
                        </div>

                        <form onSubmit={handleSubmit} className="modal-body">
                            <div className="input-group">
                                <label>Mall Name *</label>
                                <select
                                    className="input"
                                    value={isCustomMall ? 'New Mall' : formData.mallName}
                                    onChange={(e) => {
                                        if (e.target.value === 'New Mall') {
                                            setIsCustomMall(true);
                                            setFormData({ ...formData, mallName: '' });
                                        } else {
                                            setIsCustomMall(false);
                                            setFormData({ ...formData, mallName: e.target.value });
                                        }
                                    }}
                                    required
                                >
                                    {malls.map(m => <option key={m} value={m}>{m}</option>)}
                                    <option value="New Mall">Add New Mall (Type manually)</option>
                                </select>
                                {isCustomMall && (
                                    <input
                                        type="text"
                                        className="input"
                                        placeholder="Enter New Mall Name"
                                        value={formData.mallName}
                                        onChange={(e) => setFormData({ ...formData, mallName: e.target.value })}
                                        style={{ marginTop: '0.5rem' }}
                                        required
                                    />
                                )}
                            </div>

                            <div className="input-group">
                                <label>Slot Number *</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="e.g., A1, B2, C3"
                                    value={formData.slotNumber}
                                    onChange={(e) => setFormData({ ...formData, slotNumber: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="input-group">
                                <label>Floor Location *</label>
                                <select
                                    className="input"
                                    value={formData.floorLocation}
                                    onChange={(e) => setFormData({ ...formData, floorLocation: e.target.value })}
                                    required
                                >
                                    <option value="">-- Select Floor --</option>
                                    <option value="G">G</option>
                                    <option value="-1">-1</option>
                                    <option value="-2">-2</option>
                                    <option value="-3">-3</option>
                                </select>
                            </div>

                            <div className="input-group">
                                <label>Slot Type *</label>
                                <select
                                    className="input"
                                    value={formData.typeId}
                                    onChange={(e) => setFormData({ ...formData, typeId: e.target.value })}
                                    required
                                >
                                    <option value="1">2-Wheeler</option>
                                    <option value="2">4-Wheeler</option>
                                </select>
                            </div>

                            <div className="input-group">
                                <label>Status *</label>
                                <select
                                    className="input"
                                    value={formData.status}
                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    required
                                >
                                    <option value="Available">Available</option>
                                    <option value="Occupied">Occupied</option>
                                    <option value="Reserved">Reserved</option>
                                    <option value="Maintenance">Maintenance</option>
                                </select>
                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    {editMode ? 'Update Slot' : 'Create Slot'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Manual Entry Modal */}
            {showManualEntryModal && (
                <div className="modal-overlay" onClick={() => setShowManualEntryModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">Manual Slot Entry</h2>
                            <button className="modal-close" onClick={() => setShowManualEntryModal(false)}>×</button>
                        </div>
                        <div style={{ padding: '0 1.5rem', marginBottom: '1rem', color: '#888' }}>
                            For Slot: <strong>{manualEntryData.slotNumber}</strong> ({manualEntryData.mallName})
                        </div>

                        <form onSubmit={submitManualEntry} className="modal-body">
                            <div className="input-group">
                                <label>Vehicle Number *</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="e.g., AP01XX1234"
                                    value={manualEntryData.vehicleNumber}
                                    onChange={(e) => setManualEntryData({ ...manualEntryData, vehicleNumber: e.target.value.toUpperCase() })}
                                    required
                                />
                            </div>

                            <div className="input-group">
                                <label>Guest Name (Optional)</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="Enter driver name"
                                    value={manualEntryData.guestName}
                                    onChange={(e) => setManualEntryData({ ...manualEntryData, guestName: e.target.value })}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <div className="input-group" style={{ flex: 1 }}>
                                    <label>Vehicle Type</label>
                                    <select
                                        className="input"
                                        value={manualEntryData.vehicleType}
                                        onChange={(e) => setManualEntryData({ ...manualEntryData, vehicleType: e.target.value })}
                                    >
                                        <option value="Car">Car (4-Wheeler)</option>
                                        <option value="Bike">Bike (2-Wheeler)</option>
                                    </select>
                                </div>
                                <div className="input-group" style={{ flex: 1 }}>
                                    <label>Color</label>
                                    <input
                                        type="text"
                                        className="input"
                                        placeholder="Color"
                                        value={manualEntryData.vehicleColor}
                                        onChange={(e) => setManualEntryData({ ...manualEntryData, vehicleColor: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowManualEntryModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-success">
                                    Confirm Entry
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SlotManagement;
