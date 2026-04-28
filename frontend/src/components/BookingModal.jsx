import { useState, useEffect } from 'react';
import axios from 'axios';
import { FaTimes, FaCar, FaMapMarkerAlt, FaCalendarCheck, FaRupeeSign } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './BookingModal.css';

const API_BASE = 'http://localhost:5000/api';

function BookingModal({ slot, currentUser, selectedVehicle, pricingRates, onClose, onSuccess }) {
    const [vehicleNumber, setVehicleNumber] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Determine vehicle type
    const effectiveVehicleType = selectedVehicle?.vehicle_type || '4-Wheeler';

    // Get Pricing Text
    // Get Pricing Text
    let priceDisplay = <span>Loading...</span>;
    if (pricingRates) {
        const rate = effectiveVehicleType === '2-Wheeler' ? pricingRates.twoWheeler : pricingRates.fourWheeler;
        if (rate) {
            priceDisplay = (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center' }}><FaRupeeSign size={10} />{rate.base}</span> <span style={{ fontSize: '0.85em', opacity: 0.9 }}>(1st Hr)</span>
                    <span style={{ margin: '0 4px' }}>+</span>
                    <span style={{ display: 'flex', alignItems: 'center' }}><FaRupeeSign size={10} />{rate.extra}</span>
                    <span style={{ fontSize: '0.85em', opacity: 0.9 }}>/ {rate.duration > 1 ? `${rate.duration}hrs` : 'hr'}</span>
                </span>
            );
        }
    }

    // Time State
    const [bookingTime, setBookingTime] = useState('');

    useEffect(() => {
        if (selectedVehicle && selectedVehicle.vehicle_number) {
            setVehicleNumber(selectedVehicle.vehicle_number);
        }
        // Default booking time to now
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset()); // Adjust to local ISO
        setBookingTime(now.toISOString().slice(0, 16));
    }, [selectedVehicle]);

    const handleSubmit = async (e) => {
        // ... (existing submit logic remains same) ...
        e.preventDefault();

        if (!vehicleNumber.trim()) {
            setError('Please enter vehicle number');
            return;
        }

        setLoading(true);
        setError('');
        console.log('Attempting booking with:', {
            slotId: slot.slot_id,
            userId: currentUser ? currentUser.id : null,
            vehicleNumber,
            reservedFrom: bookingTime
        });

        try {
            const response = await axios.post(`${API_BASE}/reserve`, {
                slotId: slot.slot_id,
                userId: currentUser ? currentUser.id : null,
                vehicleNumber: vehicleNumber.toUpperCase(),
                reservedFrom: bookingTime // Send selected time
            });

            console.log('Booking response:', response.data);

            if (response.data.success) {
                toast.success(`Slot ${slot.slot_number} reserved successfully! Reach by ${new Date(new Date(bookingTime).getTime() + 15 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`);
                onSuccess();
            }
        } catch (error) {
            console.error('Booking error:', error);
            const msg = error.response?.data?.message || 'Failed to reserve slot. Server error?';
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal booking-modal" onClick={(e) => e.stopPropagation()}>
                <button className="modal-close" onClick={onClose}>
                    <FaTimes />
                </button>

                <div className="modal-header">
                    <h2 className="modal-title">Confirm Reservation</h2>
                </div>

                <div className="modal-body">
                    {/* Slot Details */}
                    <div className="slot-details-card">
                        <div className="detail-row">
                            <FaCar />
                            <div>
                                <div className="detail-label">Vehicle & Slot</div>
                                <div className="detail-value text-highlight">
                                    {selectedVehicle?.vehicle_name || 'My Vehicle'} ({vehicleNumber || '...'})
                                    <br />
                                    Slot {slot.slot_number} (Floor {slot.floor_location})
                                </div>
                            </div>
                        </div>

                        <div className="detail-row">
                            <FaMapMarkerAlt />
                            <div>
                                <div className="detail-label">Location</div>
                                <div className="detail-value">{slot.mall_name}</div>
                            </div>
                        </div>

                        <div className="detail-row">
                            <FaRupeeSign />
                            <div>
                                <div className="detail-label">Pricing Rate</div>
                                <div className="detail-value price-tag" style={{ fontSize: '1rem' }}>
                                    {priceDisplay}
                                    <span className="price-sub" style={{ display: 'block', fontSize: '0.8rem', opacity: 0.8 }}>({effectiveVehicleType})</span>
                                </div>
                            </div>
                        </div>

                        <div className="detail-row">
                            <FaCalendarCheck />
                            <div>
                                <div className="detail-label">Entry Window</div>
                                <div className="detail-value text-highlight">
                                    {bookingTime ? new Date(bookingTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                                    {' - '}
                                    {bookingTime ? new Date(new Date(bookingTime).getTime() + 15 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Booking Form */}
                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <label htmlFor="bookingTime">Arriving At</label>
                            <input
                                type="datetime-local"
                                id="bookingTime"
                                className="input"
                                value={bookingTime}
                                onChange={(e) => setBookingTime(e.target.value)}
                                required
                            />
                        </div>

                        <div className="input-group">
                            <label htmlFor="vehicleNumber">Verify Vehicle Number</label>
                            <input
                                type="text"
                                id="vehicleNumber"
                                className="input"
                                placeholder="e.g., AP01AB1234"
                                value={vehicleNumber}
                                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                                disabled={loading}
                                readOnly={!!selectedVehicle?.vehicle_number}
                            />
                        </div>

                        {error && (
                            <div className="alert alert-error">
                                ⚠️ {error}
                            </div>
                        )}

                        <div className="info-box">
                            <p>📝 <strong>Note:</strong> Billing starts when you enter the mall entry gate. Please show your vehicle number at the gate.</p>
                        </div>

                        <div className="modal-footer">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={onClose}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-success"
                                disabled={loading}
                            >
                                {loading ? 'Confirming...' : 'Book This Slot'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default BookingModal;
