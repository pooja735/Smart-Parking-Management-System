import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaUserShield, FaLock } from 'react-icons/fa';
import './AdminLogin.css';

const API_BASE = 'http://localhost:5000/api';

function AdminLogin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await axios.post(`${API_BASE}/admin/login`, {
                username,
                password
            });

            if (response.data.success) {
                // Store admin info in localStorage
                localStorage.setItem('admin', JSON.stringify(response.data.admin));
                navigate('/admin');
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Invalid credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-login">
            <div className="login-background">
                <div className="login-circle login-circle-1"></div>
                <div className="login-circle login-circle-2"></div>
            </div>

            <div className="login-container">
                <div className="login-card glass-card">
                    <div className="login-header">
                        <div className="login-icon">
                            <FaUserShield />
                        </div>
                        <h1>Admin Portal</h1>
                        <p>Sign in to access the management dashboard</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="input-group">
                            <label htmlFor="username">
                                <FaUserShield /> Username
                            </label>
                            <input
                                type="text"
                                id="username"
                                className="input"
                                placeholder="Enter your username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>

                        <div className="input-group">
                            <label htmlFor="password">
                                <FaLock /> Password
                            </label>
                            <input
                                type="password"
                                id="password"
                                className="input"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>

                        {error && (
                            <div className="alert alert-error">
                                ⚠️ {error}
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                            {loading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>

                    <div className="login-footer">
                        <a href="/">← Back to Home</a>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminLogin;
