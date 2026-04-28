# 🚗 Smart Parking Space & Traffic Flow Management System

A comprehensive, professional-grade parking management system with real-time slot tracking, automated reservations, traffic monitoring, and digital payments. Built with React, Express.js, and MySQL.

## ✨ Features

### User Features
- 🏠 **Beautiful Landing Page** - Modern, animated hero section with feature showcase
- 📊 **Real-Time Dashboard** - Live parking availability statistics
- 🅿️ **Interactive Slot Visualization** - Floor-wise parking slot layout with color-coded status
- 🔖 **Smart Reservations** - 15-minute automatic reservation window
- 🚦 **Traffic Monitoring** - Real-time traffic density visualization
- 💳 **Automated Payments** - Duration-based pricing (₹50/hour)

### Admin Features
- 🔐 **Secure Authentication** - Admin portal with credential management
- 📈 **Analytics Dashboard** - Comprehensive statistics and revenue tracking
- 🚗 **Entry/Exit Management** - Log vehicle entry and exit with automatic payment calculation
- 🛠️ **Slot Management** - Full CRUD operations for parking slots
- 📝 **Activity Logs** - Real-time monitoring of all parking transactions
- 🎛️ **Manual Controls** - Override slot status when needed

## 🎨 UI Highlights

- **Premium Design System** - Glassmorphism, gradients, and smooth animations
- **Dark Mode Theme** - Modern dark UI with vibrant accent colors
- **Responsive Layout** - Works perfectly on all screen sizes
- **Micro-animations** - Smooth transitions and hover effects
- **Real-time Updates** - Auto-refresh every 3-5 seconds
- **Visual Feedback** - Color-coded status indicators

## 🛠️ Tech Stack

- **Frontend**: React 18, React Router, Axios, React Icons
- **Backend**: Express.js, Node.js
- **Database**: MySQL with ODBC driver
- **Build Tool**: Vite
- **Styling**: Custom CSS with modern design patterns

## 📦 Installation

### Prerequisites
- Node.js (v18+)
- MySQL Server
- MySQL ODBC Driver 8.0

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
   - Edit `.env` file
   - Update database connection string with your MySQL credentials
   ```
   DB_CONNECTION_STRING=Driver={MySQL ODBC 8.0 Unicode Driver};Server=localhost;Database=smart_parking;User=root;Password=YOUR_PASSWORD;Port=3306;
   PORT=5000
   ```

4. Start the server:
```bash
npm start
```

Server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

Frontend will run on `http://localhost:5173`

## 🗄️ Database Setup

Your MySQL database should have the following tables:
- `parking_slot` - Stores parking slot information
- `entry_log` - Vehicle entry/exit records
- `payment` - Payment transactions
- `traffic_zone` - Traffic monitoring data
- `admin_user` - Admin credentials
- `user` - User accounts
- `parking_area` - Parking area details
- `slot_type` - Slot type definitions
- `traffic_log` - Traffic history

**Sample Admin User**: Create an admin user for testing:
```sql
INSERT INTO admin_user (username, password, name) 
VALUES ('admin', 'admin123', 'System Administrator');
```

## 🚀 Usage

### User Flow
1. Visit the homepage at `http://localhost:5173`
2. Click "User Dashboard" to view parking availability
3. Navigate to "View Available Slots" to see floor-wise layout
4. Click on any available (green) slot to reserve it
5. Enter vehicle number and confirm reservation
6. You have 15 minutes to enter the parking slot

### Admin Flow
1. Click "Admin Portal" on homepage
2. Login with credentials (default: username: `admin`, password: `admin123`)
3. Use Entry/Exit Management to log vehicle movements
   - **Entry**: Select available slot, enter vehicle number
   - **Exit**: Select occupied slot, enter vehicle number, payment auto-calculated
4. Manage slots via Slot Management page (Add/Edit/Delete)
5. Monitor real-time statistics on the dashboard

## 📱 Pages Overview

### User Pages
1. **Home** (`/`) - Landing page with features
2. **User Dashboard** (`/user`) - Statistics and quick actions
3. **Parking Slots** (`/parking`) - Interactive slot visualization
4. **Traffic Monitor** (`/traffic`) - Traffic density monitoring

### Admin Pages
5. **Admin Login** (`/admin/login`) - Secure authentication
6. **Admin Dashboard** (`/admin`) - Analytics and overview
7. **Entry/Exit** (`/admin/entry-exit`) - Vehicle logging
8. **Slot Management** (`/admin/slots`) - CRUD operations

## 🎯 Key Features Implementation

### Automatic Reservation Expiry
- Reservations expire automatically after 15 minutes
- Backend checks every 60 seconds and updates slot status
- Status changes from "Reserved" to "Available"

### Real-Time Updates
- Frontend polls API every 3-5 seconds
- Automatic UI updates without page refresh
- Live status indicators

### Payment Calculation
- Hourly rate: ₹50/hour
- Duration rounded up to nearest hour
- Automatic calculation on vehicle exit

### Color-Coded Status
- 🟢 **Green** - Available
- 🔴 **Red** - Occupied
- 🟠 **Orange** - Reserved
- ⚪ **Gray** - Expired/Maintenance

## 🎨 Design Features

- **Glassmorphism Effects** - Frosted glass cards
- **Gradient Backgrounds** - Vibrant color gradients
- **Animated Floating Circles** - Dynamic background elements
- **Smooth Transitions** - 0.3s ease animations
- **Hover Effects** - Interactive feedback on all elements
- **Custom Scrollbars** - Styled to match theme
- **Loading States** - Professional loading animations

## 📊 API Endpoints

### Public Endpoints
- `GET /api/stats` - Get parking statistics
- `GET /api/slots` - Get all parking slots
- `GET /api/slots/:id` - Get specific slot
- `POST /api/reserve` - Reserve a slot
- `GET /api/traffic` - Get traffic zones

### Admin Endpoints
- `POST /api/admin/login` - Admin authentication
- `POST /api/entry` - Log vehicle entry
- `POST /api/exit` - Log vehicle exit
- `POST /api/admin/slots` - Create slot
- `PUT /api/admin/slots/:id` - Update slot
- `DELETE /api/admin/slots/:id` - Delete slot
- `GET /api/logs/recent` - Get recent activity

## 🔧 Troubleshooting

### Backend Connection Issues
- Verify MySQL is running
- Check ODBC driver is installed
- Confirm database credentials in `.env`
- Ensure database `smart_parking` exists

### Frontend Build Errors
- Clear node_modules: `rm -rf node_modules && npm install`
- Check Node.js version (v18+)
- Verify all dependencies are compatible

### CORS Issues
- Backend has CORS enabled for all origins
- Check if backend is running on port 5000
- Verify API_BASE URL in frontend components

## 💡 Tips for Demo

1. **Start Backend First** - Ensure API is running before frontend
2. **Prepare Sample Data** - Add some parking slots beforehand
3. **Test Full Flow** - Reserve → Entry → Exit → Payment
4. **Highlight UI** - Showcase animations, responsiveness, real-time updates
5. **Show Admin Features** - Demonstrate CRUD operations

## 🎓 For Your Review

This system demonstrates:
- ✅ **Full-Stack Development** - React + Express + MySQL
- ✅ **Professional UI/UX** - Premium design with animations
- ✅ **Real-Time Features** - Live updates and monitoring
- ✅ **Database Integration** - ODBC connection with complex queries
- ✅ **Business Logic** - Reservations, payments, auto-expiry
- ✅ **CRUD Operations** - Complete data management
- ✅ **Authentication** - Secure admin access
- ✅ **Responsive Design** - Mobile-friendly interface

### Review 2 Required Artifacts (Added)
- **PL/SQL Procedures + Triggers (+ exception handling)**: see `database/plsql/`
- **MongoDB Connectivity + Pipeline Stages**:
  - Backend endpoints: `GET /api/mongo/ping`, `GET /api/mongo/analytics`, `GET /api/mongo/events/recent`
  - Frontend demo tab: Admin Dashboard -> `MongoDB Analytics`

To run the Mongo demo, set `MONGODB_URI` in `backend/.env` (MongoDB connection string).

## 📝 License

This project is created for educational purposes as part of a DBMS project.

---

**Built with ❤️ for maximum visual impact and functionality**

Last Updated: January 2026
