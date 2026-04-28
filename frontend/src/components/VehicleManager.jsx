import { useState, useEffect } from 'react';
import axios from 'axios';
import { FaCar, FaMotorcycle, FaPlus, FaTrash, FaEdit, FaSave, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './VehicleManager.css';

const API_BASE = 'http://localhost:5000/api';

function VehicleManager({ userId, onVehicleSelect, selectedVehicleId }) {
    const [vehicles, setVehicles] = useState([]);
    const [showAddForm, setShowAddForm] = useState(false);
    const [newVehicle, setNewVehicle] = useState({
        type: '4-Wheeler',
        name: '',
        number: '',
        color: ''
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (userId) {
            fetchVehicles();
        }
    }, [userId]);

    const fetchVehicles = async () => {
        try {
            const response = await axios.get(`${API_BASE}/user/vehicles/${userId}`);
            if (response.data.success) {
                setVehicles(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching vehicles:', error);
        }
    };

    const [editingVehicleId, setEditingVehicleId] = useState(null);
    const [editFormData, setEditFormData] = useState({ type: '', name: '', number: '', color: '' });

    // Toast is used instead of error state
    // const [error, setError] = useState('');

    const handleAddVehicle = async (e) => {
        e.preventDefault();

        // Basic Validation
        if (!newVehicle.name || !newVehicle.number || !newVehicle.color) {
            toast.error('Please fill all fields');
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_BASE}/user/vehicles`, {
                userId,
                ...newVehicle
            });
            setShowAddForm(false);
            setNewVehicle({ type: '4-Wheeler', name: '', number: '', color: '' });
            fetchVehicles();
            toast.success('Vehicle added successfully');
        } catch (error) {
            console.error('Error adding vehicle:', error);
            toast.error(error.response?.data?.message || 'Failed to add vehicle');
        } finally {
            setLoading(false);
        }
    };

    const startEditing = (vehicle) => {
        // Editing vehicle details can break entry/exit matching. Delete + add again instead.
        toast.info('Editing is disabled. Please delete the vehicle and add again with correct details.');
        setEditingVehicleId(null);
    };

    const cancelEditing = () => {
        setEditingVehicleId(null);
        setEditFormData({ type: '', name: '', number: '', color: '' });
    };

    const handleUpdateVehicle = async (e) => {
        e.preventDefault();
        toast.info('Editing is disabled. Please delete the vehicle and add again.');
    };

    const handleDeleteVehicle = async (vehicleId) => {
        if (!window.confirm('Are you sure you want to delete this vehicle?')) return;
        try {
            await axios.delete(`${API_BASE}/user/vehicles/${vehicleId}`);
            fetchVehicles();
            toast.success('Vehicle deleted successfully');
        } catch (error) {
            console.error('Error deleting vehicle:', error);
            toast.error(error.response?.data?.message || 'Failed to delete vehicle');
        }
    };

    return (
        <div className="vehicle-manager glass-card">
            <div className="vm-header">
                <h3><FaCar /> My Vehicles</h3>
                <button
                    className="btn btn-sm btn-primary"
                    onClick={() => setShowAddForm(!showAddForm)}
                >
                    <FaPlus /> Add Vehicle
                </button>
            </div>

            {showAddForm && (
                <div className="vehicle-form-container fade-in" style={{ marginBottom: '1rem' }}>
                    <form onSubmit={handleAddVehicle} className="add-vehicle-form">
                        <div className="form-group">
                            <label>Type</label>
                            <select
                                value={newVehicle.type}
                                onChange={(e) => setNewVehicle({ ...newVehicle, type: e.target.value })}
                                className="input"
                            >
                                <option value="4-Wheeler">4-Wheeler (Car)</option>
                                <option value="2-Wheeler">2-Wheeler (Bike)</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Vehicle Name</label>
                            <input
                                type="text"
                                placeholder="e.g. Honda City"
                                value={newVehicle.name}
                                onChange={(e) => setNewVehicle({ ...newVehicle, name: e.target.value })}
                                className="input"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Vehicle Number</label>
                            <input
                                type="text"
                                placeholder="e.g. AP01AB1234"
                                value={newVehicle.number}
                                onChange={(e) => setNewVehicle({ ...newVehicle, number: e.target.value.toUpperCase() })}
                                className="input"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Color</label>
                            <input
                                type="text"
                                placeholder="e.g. Red, Black"
                                value={newVehicle.color}
                                onChange={(e) => setNewVehicle({ ...newVehicle, color: e.target.value })}
                                className="input"
                                required
                            />
                        </div>
                        <button type="submit" className="btn btn-success" style={{ marginTop: '1rem', width: '100%' }} disabled={loading}>
                            {loading ? 'Adding...' : 'Save Vehicle'}
                        </button>
                    </form>
                </div>
            )}

            <div className="vehicle-list">
                {vehicles.length === 0 ? (
                    <p className="no-vehicles">No vehicles added yet.</p>
                ) : (
                    vehicles.map(v => (
                        <div
                            key={v.vehicle_id}
                            className={`vehicle-item ${selectedVehicleId === v.vehicle_id ? 'selected' : ''}`}
                        >
                            {editingVehicleId === v.vehicle_id ? (
                                <form onSubmit={handleUpdateVehicle} className="edit-vehicle-form" style={{ width: '100%', display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <select
                                        value={editFormData.type}
                                        onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                                        className="input btn-sm"
                                        style={{ width: 'auto' }}
                                    >
                                        <option value="4-Wheeler">Car</option>
                                        <option value="2-Wheeler">Bike</option>
                                    </select>
                                    <input
                                        type="text"
                                        value={editFormData.name}
                                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                                        className="input btn-sm"
                                        placeholder="Name"
                                        required
                                    />
                                    <input
                                        type="text"
                                        value={editFormData.number}
                                        onChange={(e) => setEditFormData({ ...editFormData, number: e.target.value.toUpperCase() })}
                                        className="input btn-sm"
                                        placeholder="Number"
                                        required
                                    />
                                    <input
                                        type="text"
                                        value={editFormData.color}
                                        onChange={(e) => setEditFormData({ ...editFormData, color: e.target.value })}
                                        className="input btn-sm"
                                        placeholder="Color"
                                        required
                                    />
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button type="submit" className="btn btn-success btn-sm"><FaSave /></button>
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={cancelEditing}><FaTimes /></button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div className="vehicle-content" onClick={() => onVehicleSelect && onVehicleSelect(v)} style={{ display: 'flex', alignItems: 'center', flex: 1, gap: '1rem', cursor: 'pointer' }}>
                                        <div className="v-icon" style={{ color: v.vehicle_color || 'inherit' }}>
                                            {v.vehicle_type === '2-Wheeler' ? <FaMotorcycle /> : <FaCar />}
                                        </div>
                                        <div className="v-info">
                                            <strong>{v.vehicle_number}</strong>
                                            <span>{v.vehicle_name} {v.vehicle_color && `(${v.vehicle_color})`}</span>
                                        </div>
                                        <div className="v-type-badge">
                                            {v.vehicle_type}
                                        </div>
                                    </div>
                                    <div className="vehicle-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button
                                            className="btn-icon btn-edit"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                startEditing(v);
                                            }}
                                            title="Editing disabled"
                                        >
                                            <FaEdit />
                                        </button>
                                        <button className="btn-icon btn-delete" onClick={(e) => { e.stopPropagation(); handleDeleteVehicle(v.vehicle_id); }} title="Delete">
                                            <FaTrash />
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default VehicleManager;
