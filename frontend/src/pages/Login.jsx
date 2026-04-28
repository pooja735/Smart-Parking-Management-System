import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaEnvelope, FaLock, FaSignInAlt } from 'react-icons/fa';
import './Login.css';

const API_BASE = 'http://localhost:5000/api';

function Login() {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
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

        if (!formData.email || !formData.password) {
            setMessage({ type: 'error', text: 'Please fill all fields' });
            return;
        }

        setLoading(true);
        console.log('Attempting login for:', formData.email);

        try {
            const response = await axios.post(`${API_BASE}/user/login`, {
                email: formData.email,
                password: formData.password
            });

            console.log('Login response:', response.data);

            if (response.data.success) {
                localStorage.setItem('user', JSON.stringify(response.data.user));
                setMessage({ type: 'success', text: 'Login successful! Redirecting...' });
                setTimeout(() => {
                    navigate('/user');
                }, 1500);
            }
        } catch (error) {
            console.error('Login error:', error);
            setMessage({
                type: 'error',
                text: error.response?.data?.message || 'Login failed. Server error or invalid credentials.'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="floating-circles">
                <div className="circle circle-1"></div>
                <div className="circle circle-2"></div>
                <div className="circle circle-3"></div>
            </div>

            <div className="login-container">
                <div className="login-card glass-card fade-in">
                    <div className="login-header">
                        <FaSignInAlt className="login-icon" />
                        <h1>Welcome Back!</h1>
                        <p>Login to access Smart Parking System</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="input-group">
                            <label htmlFor="email">Email Address</label>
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
                            <label htmlFor="password">Password</label>
                            <div className="input-wrapper">
                                <FaLock className="input-icon" />
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    className="input"
                                    placeholder="Enter your password"
                                    value={formData.password}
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
                            {loading ? 'Logging in...' : 'Login'}
                        </button>
                    </form>

                    <div className="login-footer">
                        <p>Don't have an account? <Link to="/signup" className="link">Sign up here</Link></p>
                        <p className="admin-link-wrapper">
                            <Link to="/admin/login" className="link">Admin Portal →</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;
