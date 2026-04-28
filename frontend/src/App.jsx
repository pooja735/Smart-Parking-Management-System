import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import UserDashboard from './pages/UserDashboard';
import ParkingSlots from './pages/ParkingSlots';
import TrafficMonitor from './pages/TrafficMonitor';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import SlotManagement from './pages/SlotManagement';
import EntryExit from './pages/EntryExit';
import Signup from './pages/Signup';
import Login from './pages/Login';
import './App.css';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { ThemeProvider } from './contexts/ThemeContext';

function App() {
    return (
        <ThemeProvider>
            <Router>
                <div className="app-content">
                    <ToastContainer position="top-right" autoClose={3000} />
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/signup" element={<Signup />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/user" element={<UserDashboard />} />
                        <Route path="/parking" element={<ParkingSlots />} />
                        <Route path="/traffic" element={<TrafficMonitor />} />
                        <Route path="/admin/login" element={<AdminLogin />} />
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/admin/slots" element={<SlotManagement />} />
                        <Route path="/admin/entry-exit" element={<EntryExit />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </div>
            </Router>
        </ThemeProvider>
    );
}

export default App;
