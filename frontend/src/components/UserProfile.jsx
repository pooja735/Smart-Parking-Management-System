
import { useState, useEffect } from 'react';
import axios from 'axios';
import { FaUser, FaSave, FaCalendar, FaPhone, FaVenusMars } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './UserProfile.css';

const API_BASE = 'http://localhost:5000/api';

function UserProfile({ userId, onUpdate }) {
    const [formData, setFormData] = useState({
        name: '',
        contact: '',
        gender: '',
        dob: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        const fetchUser = async () => {
            // Ideally fetch fresh data from backend, but for now use localStorage or passed props
            // Actually, we should fetch to be sure
            // But server.js doesn't have GET /api/user/:id yet, only login returns it.
            // We can use the props or localStorage if recent.
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                setFormData({
                    name: user.name || '',
                    contact: user.contact || '',
                    gender: user.gender || '',
                    dob: user.dob ? user.dob.split('T')[0] : ''
                });
            }
        };
        fetchUser();
    }, [userId]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            const effectiveUserId = userId || (JSON.parse(localStorage.getItem('user') || '{}').id);
            if (!effectiveUserId) throw new Error('User ID not available');

            const response = await axios.put(`${API_BASE}/user/${effectiveUserId}`, formData);
            if (response.data.success) {
                toast.success('Profile updated successfully!');
                // Update local storage
                const stored = JSON.parse(localStorage.getItem('user') || '{}');
                const updatedUser = { ...stored, ...response.data.user };
                localStorage.setItem('user', JSON.stringify(updatedUser));
                if (onUpdate) onUpdate(updatedUser);
            }
        } catch (error) {
            const serverMsg = error?.response?.data?.message;
            toast.error(serverMsg || 'Failed to update profile. Please try again.');
            console.error('Update error:', error?.response || error);
        } finally {
            setLoading(false);
        }
    };


    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete your account? This action is permanent and cannot be undone.')) {
            try {
                await axios.delete(`${API_BASE}/user/${userId}`);
                toast.success('Account deleted successfully');
                localStorage.removeItem('user');
                window.location.href = '/'; // Simple redirect to home/login
            } catch (error) {
                console.error('Delete error:', error);
                toast.error('Failed to delete account');
            }
        }
    };

    return (
        <div className="user-profile glass-card fade-in">
            <div className="profile-header">
                <div className="profile-avatar">
                    <FaUser />
                </div>
                <h2>Edit Profile</h2>
                <p>Update your personal information</p>
            </div>

            {/* message component removed for toast */}

            <form onSubmit={handleSubmit} className="profile-form">
                <div className="form-group">
                    <label><FaUser /> Full Name</label>
                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Enter your full name"
                        className="input"
                        required
                    />
                </div>

                <div className="form-group">
                    <label><FaPhone /> Phone Number</label>
                    <input
                        type="tel"
                        name="contact"
                        value={formData.contact}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                        className="input"
                        required
                    />
                </div>

                <div className="form-row">
                    <div className="form-group half">
                        <label><FaVenusMars /> Gender</label>
                        <select
                            name="gender"
                            value={formData.gender}
                            onChange={handleChange}
                            className="input select-input"
                        >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="form-group half">
                        <label><FaCalendar /> Date of Birth</label>
                        <input
                            type="date"
                            name="dob"
                            value={formData.dob}
                            onChange={handleChange}
                            className="input"
                        />
                    </div>
                </div>

                <div className="form-actions">
                    <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                        {loading ? 'Saving...' : <><FaSave /> Save Changes</>}
                    </button>

                    <button
                        type="button"
                        onClick={handleDelete}
                        className="btn btn-danger btn-block"
                        style={{ marginTop: '1rem', backgroundColor: '#ff4d4d', color: 'white' }}
                    >
                        Delete Account
                    </button>
                </div>
            </form>
        </div>
    );
}

export default UserProfile;
