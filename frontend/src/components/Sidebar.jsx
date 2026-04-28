import { useTheme } from '../contexts/ThemeContext';
import {
    FaHome,
    FaCar,
    FaParking,
    FaTrafficLight,
    FaSignOutAlt,
    FaUser,
    FaHistory,
    FaMoon,
    FaSun,
    FaDatabase,
    FaProjectDiagram,
    FaSearch
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import './Sidebar.css';

const Sidebar = ({ activeTab, setActiveTab, userName, isAdmin = false }) => {
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();

    const handleLogout = () => {
        if (isAdmin) {
            localStorage.removeItem('admin');
            navigate('/admin/login');
        } else {
            localStorage.removeItem('user');
            navigate('/');
        }
    };

    const userMenuItems = [
        { id: 'overview', label: 'Dashboard', icon: <FaHome /> },
        { id: 'profile', label: 'Profile', icon: <FaUser /> },
        { id: 'history', label: 'History', icon: <FaHistory /> },
        { id: 'vehicles', label: 'My Vehicles', icon: <FaCar /> },
        { id: 'parking', label: 'Find Parking', icon: <FaParking /> },
        { id: 'traffic', label: 'Traffic Monitor', icon: <FaTrafficLight /> },
    ];

    const adminMenuItems = [
        { id: 'overview', label: 'Dashboard', icon: <FaHome /> },
        { id: 'entry-exit', label: 'Entry/Exit', icon: <FaCar /> },
        { id: 'manage-slots', label: 'Manage Slots', icon: <FaParking /> },
        { id: 'view-slots', label: 'View All Slots', icon: <FaParking /> },
        { id: 'traffic', label: 'Traffic Monitor', icon: <FaTrafficLight /> },
        { id: 'revenue', label: 'Monthly Revenue', icon: <FaHistory /> },
        { id: 'search', label: 'Vehicle Search', icon: <FaSearch /> },
        { id: 'mongo', label: 'MongoDB Analytics', icon: <FaDatabase /> }
    ];

    const menuItems = isAdmin ? adminMenuItems : userMenuItems;

    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <FaCar className="logo-icon" />
                    <span>{isAdmin ? 'Admin Panel' : 'Smart Park'}</span>
                </div>
                <div className="user-profile-mini">
                    <FaUser className="user-icon" />
                    <span className="user-name">{userName || (isAdmin ? 'Admin' : 'User')}</span>
                </div>
            </div>

            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(item.id)}
                    >
                        <span className="nav-icon">{item.icon}</span>
                        <span className="nav-label">{item.label}</span>
                    </button>
                ))}
            </nav>

            <div className="sidebar-footer">
                <button
                    className="nav-item theme-toggle-btn"
                    onClick={toggleTheme}
                    style={{ marginBottom: '1rem', justifyContent: 'center' }}
                >
                    <span className="nav-icon">{theme === 'dark' ? <FaSun /> : <FaMoon />}</span>
                    <span className="nav-label">Switch to {theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
                <div className="sidebar-divider" style={{ borderTop: '1px solid var(--border-color)', margin: '1rem 0' }}></div>
                <button className="logout-btn" onClick={handleLogout}>
                    <FaSignOutAlt />
                    <span>Logout</span>
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
