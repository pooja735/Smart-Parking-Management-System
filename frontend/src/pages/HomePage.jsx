import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaCar, FaUserShield, FaSignOutAlt, FaUser, FaSun, FaMoon } from 'react-icons/fa';
import './HomePage.css';
import { useTheme } from '../contexts/ThemeContext';


function HomePage() {
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            navigate('/user'); // Auto-redirect to dashboard
        }
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem('user');
        setUser(null);
        navigate('/');
    };

    const { theme, toggleTheme } = useTheme();

    return (
        <div className="home-page">
            {/* Theme Toggle */}
            <button
                onClick={toggleTheme}
                className="btn btn-secondary"
                style={{ position: 'absolute', top: '1rem', right: '1rem', zIndex: 100 }}
            >
                {theme === 'dark' ? <FaSun /> : <FaMoon />} {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>

            {/* Hero Section */}
            <section className="hero">
                <div className="container hero-content">
                    <h1 className="hero-title fade-in">
                        Smart Parking Management
                    </h1>

                    {user ? (
                        <div className="welcome-message fade-in">
                            <h2>Welcome back, <span className="text-highlight">{user.name}</span>! 👋</h2>
                            <p className="hero-subtitle">Ready to find your perfect parking spot?</p>
                            <div className="hero-actions">
                                <Link to="/user" className="btn btn-primary btn-lg">
                                    <FaCar /> Dashboard
                                </Link>
                                <button onClick={handleLogout} className="btn btn-secondary btn-lg">
                                    <FaSignOutAlt /> Logout
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <p className="hero-subtitle fade-in">
                                Real-time parking availability, intelligent traffic flow monitoring,
                                and seamless digital payments for modern urban mobility.
                            </p>

                            <div className="hero-actions fade-in">
                                <Link to="/login" className="btn btn-primary btn-lg">
                                    <FaUser /> User Login
                                </Link>
                                <Link to="/signup" className="btn btn-secondary btn-lg">
                                    User Signup
                                </Link>
                                <Link to="/admin/login" className="btn btn-secondary btn-lg">
                                    <FaUserShield /> Admin
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </section>

            {/* Footer - Minimal */}
            <footer className="footer" style={{ position: 'fixed', bottom: 0, width: '100%', padding: '1rem 0', background: 'transparent', border: 'none' }}>
                <div className="container" style={{ textAlign: 'center', opacity: 0.5, fontSize: '0.8rem' }}>
                    <p>&copy; 2026 Smart Parking Management System. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}

export default HomePage;
