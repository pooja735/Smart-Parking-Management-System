import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaUser, FaEnvelope, FaPhone, FaLock, FaUserPlus } from 'react-icons/fa';
import './Signup.css';

const API_BASE = 'http://localhost:5000/api';

function Signup() {
    const [formData, setFormData] = useState({
        name: '',
        contact: '',
        email: '',
        password: '',
        confirmPassword: '',
        gender: '',
        dob: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        // Validation
        if (!formData.name || !formData.email || !formData.password) {
            setMessage({ type: 'error', text: 'Please fill all required fields' });
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setMessage({ type: 'error', text: 'Passwords do not match' });
            return;
        }

        if (formData.password.length < 6) {
            setMessage({ type: 'error', text: 'Password must be at least 6 characters' });
            return;
        }

        setLoading(true);
        console.log('Attempting signup with:', formData);

        try {
            const response = await axios.post(`${API_BASE}/user/signup`, {
                name: formData.name,
                contact: formData.contact,
                email: formData.email,
                password: formData.password,
                gender: formData.gender,
                dob: formData.dob
            });

            console.log('Signup response:', response.data);

            if (response.data.success) {
                setMessage({ type: 'success', text: 'Account created successfully! Redirecting to login...' });
                setTimeout(() => {
                    navigate('/login');
                }, 2000);
            }
        } catch (error) {
            console.error('Signup error:', error);
            const errorMessage = error.response?.data?.message || error.message || 'Signup failed. Please try again.';
            setMessage({
                type: 'error',
                text: errorMessage
            });
            // Show alert for immediate visibility if needed
            // alert('Signup Error: ' + errorMessage); 
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="signup-page">
            <div className="floating-circles">
                <div className="circle circle-1"></div>
                <div className="circle circle-2"></div>
                <div className="circle circle-3"></div>
            </div>

            <div className="signup-container">
                <div className="signup-card glass-card fade-in">
                    <div className="signup-header">
                        <FaUserPlus className="signup-icon" />
                        <h1>Create Account</h1>
                        <p>Join Smart Parking System today!</p>
                    </div>

                    <form onSubmit={handleSubmit} className="signup-form">
                        <div className="input-group">
                            <label htmlFor="name">Full Name *</label>
                            <div className="input-wrapper">
                                <FaUser className="input-icon" />
                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    className="input"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label htmlFor="contact">Contact Number</label>
                            <div className="input-wrapper">
                                <FaPhone className="input-icon" />
                                <input
                                    type="tel"
                                    id="contact"
                                    name="contact"
                                    className="input"
                                    placeholder="Enter your phone number"
                                    value={formData.contact}
                                    onChange={handleChange}
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label htmlFor="gender">Gender</label>
                            <div className="input-wrapper">
                                <FaUser className="input-icon" />
                                <select
                                    id="gender"
                                    name="gender"
                                    className="input"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    disabled={loading}
                                >
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                        </div>

                        <div className="input-group">
                            <label htmlFor="dob">Date of Birth</label>
                            <div className="input-wrapper">
                                <FaUser className="input-icon" />
                                <input
                                    type="date"
                                    id="dob"
                                    name="dob"
                                    className="input"
                                    value={formData.dob}
                                    onChange={handleChange}
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label htmlFor="email">Email Address *</label>
                            <div className="input-wrapper">
                                <FaEnvelope className="input-icon" />
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    className="input"
                                    placeholder="Enter your email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label htmlFor="password">Password *</label>
                            <div className="input-wrapper">
                                <FaLock className="input-icon" />
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    className="input"
                                    placeholder="Create a password (min 6 characters)"
                                    value={formData.password}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label htmlFor="confirmPassword">Confirm Password *</label>
                            <div className="input-wrapper">
                                <FaLock className="input-icon" />
                                <input
                                    type="password"
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    className="input"
                                    placeholder="Confirm your password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </div>

                        {message.text && (
                            <div className={`alert alert-${message.type}`}>
                                {message.text}
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                            {loading ? 'Creating Account...' : 'Sign Up'}
                        </button>
                    </form>

                    <div className="signup-footer">
                        <p>Already have an account? <Link to="/login" className="link">Login here</Link></p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Signup;
