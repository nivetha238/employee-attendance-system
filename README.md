# Employee Attendance System

A full-stack attendance tracking application with role-based access for Employees and Managers. Built with React, Redux Toolkit, Node.js, Express, and PostgreSQL.

## Tech Stack

- **Frontend:** React 18, Redux Toolkit, React Router, Recharts, date-fns, Axios
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL

## Features

### Employee
- Register / Login
- Mark attendance (Check In / Check Out)
- View attendance history (calendar + table view)
- Monthly summary (Present / Absent / Late days)
- Dashboard with stats and quick actions
- Profile page

### Manager
- Login
- View all employees' attendance
- Filter by employee, date range, status
- Team attendance summary
- Export attendance reports (CSV)
- Dashboard with team stats and charts
- Team calendar view
- Reports with date range and export

## Project Structure

```
Employee Attendance System/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js      # PostgreSQL connection pool
│   │   │   └── initDb.js        # Schema initialization
│   │   ├── middleware/
│   │   │   └── auth.js          # JWT auth & role middleware
│   │   ├── routes/
│   │   │   ├── auth.js          # Register, login, me
│   │   │   ├── attendance.js    # Check-in/out, history, export
│   │   │   ├── dashboard.js     # Employee & manager dashboards
│   │   │   └── users.js         # Employee list (manager)
│   │   ├── scripts/
│   │   │   └── seed.js          # Seed sample data
│   │   └── index.js             # Express app entry
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js         # API client with auth
│   │   ├── components/
│   │   │   ├── Layout/          # Sidebar, MainLayout
│   │   │   ├── ui/              # StatusBadge, SummaryCard, LoadingSpinner
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/
│   │   │   ├── auth/            # Login, Register
│   │   │   ├── employee/        # Dashboard, MarkAttendance, MyAttendance, Profile
│   │   │   └── manager/         # Dashboard, AllAttendance, TeamCalendar, Reports
│   │   ├── store/
│   │   │   ├── slices/
│   │   │   │   └── authSlice.js
│   │   │   └── index.js
│   │   ├── App.jsx
│   │   └── index.js
│   ├── .env.example
│   └── package.json
├── .env.example
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE employee_attendance;
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and set your database URL and JWT secret:

```
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/employee_attendance
JWT_SECRET=your-secure-random-secret
```

### 3. Seed Data

```bash
cd backend
npm run seed
```

This creates:
- 10 sample employees (alice@company.com ... jack@company.com)
- 2 managers (manager@company.com, sarah@company.com)
- ~30 days of sample attendance for each employee

**Default password for all users:** `Password123`

### 4. Run Backend

```bash
cd backend
npm run dev
```

Server runs at `http://localhost:5000`

### 5. Frontend Setup

```bash
cd frontend
npm install
```

Create `.env`:

```
REACT_APP_API_URL=http://localhost:5000/api
```

### 6. Run Frontend

```bash
cd frontend
npm start
```

App runs at `http://localhost:3000`

## Environment Variables

### Backend

| Variable | Description |
|----------|-------------|
| PORT | Server port (default: 5000) |
| HOST | Bind address (0.0.0.0 for network access) |
| NODE_ENV | development / production |
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET | Secret for signing JWT tokens |
| JWT_EXPIRES_IN | Token expiry (e.g., 7d) |

### Frontend

| Variable | Description |
|----------|-------------|
| REACT_APP_API_URL | Backend API base URL |
| HOST | 0.0.0.0 to allow network access |

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register employee |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user (auth required) |

### Attendance (Employee)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/attendance/checkin | Check in |
| POST | /api/attendance/checkout | Check out |
| GET | /api/attendance/today | Today's status |
| GET | /api/attendance/my-history | My history (query: month, year) |
| GET | /api/attendance/my-summary | Monthly summary |

### Attendance (Manager)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/attendance/all | All attendance (filter: employeeId, startDate, endDate, status) |
| GET | /api/attendance/employee/:id | Specific employee |
| GET | /api/attendance/summary | Team summary |
| GET | /api/attendance/today-status | Who's present/absent today |
| GET | /api/attendance/export | Export CSV |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/dashboard/employee | Employee stats |
| GET | /api/dashboard/manager | Manager stats |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users/employees | List employees (manager) |

## Login Credentials (after seed)

- **Manager:** manager@company.com / Password123
- **Employee:** alice@company.com / Password123
- All 10 employees use password: `Password123`

## Mobile / Network Access

To access the app from your phone or another device on the same network:

1. **Find your computer's local IP** (e.g. `192.168.1.5`):
   - Windows: `ipconfig` → look for IPv4
   - Mac/Linux: `ifconfig` or `ip addr`

2. **Backend** – Add to `backend/.env`:
   ```
   HOST=0.0.0.0
   ```
   Restart the backend so it listens on all interfaces.

3. **Frontend** – Add to `frontend/.env`:
   ```
   HOST=0.0.0.0
   REACT_APP_API_URL=http://YOUR_LOCAL_IP:5000/api
   ```
   Replace `YOUR_LOCAL_IP` with your actual IP (e.g. `192.168.1.5`).

4. **Frontend** – Add to `frontend/.env`:
   ```
   DANGEROUSLY_DISABLE_HOST_CHECK=true
   ```
   This bypasses the "Invalid Host header" error when using the network IP.

5. **Windows Firewall** – Allow Node.js on ports 3001 and 5000:
   - Open **Windows Defender Firewall** → **Advanced settings**
   - **Inbound Rules** → **New Rule** → **Port** → TCP, ports `3001, 5000` → Allow
   - See `NETWORK_ACCESS.md` for details

6. **Restart both servers**, then open on any device:
   ```
   http://YOUR_LOCAL_IP:3001
   ```

7. Ensure your phone and computer are on the **same Wi‑Fi network**.

## Design

- Dark theme with glassmorphism cards
- Gradient accents and status badges (Present=green, Absent=red, Late=yellow, Half-day=orange)
- Responsive layout with collapsible sidebar
- Toast notifications and loading states
- Recharts for dashboard analytics
