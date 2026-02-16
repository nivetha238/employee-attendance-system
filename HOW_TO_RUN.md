# How to Run Employee Attendance System

Use these steps in **Cursor** or **VS Code** (same for both).

---

## Prerequisites

- **Node.js** 18+ installed
- **PostgreSQL** installed and running
- **npm** (comes with Node.js)

---

## Step 1: Create Database

1. Open **pgAdmin** or **SQL Shell (psql)**
2. Run:
```sql
CREATE DATABASE employee_attendance;
```

---

## Step 2: Backend Setup

1. Open a terminal in Cursor/VS Code: `` Ctrl+` `` or **Terminal → New Terminal**
2. Run:

```bash
cd backend
npm install
```

3. Create `backend/.env` file (copy from `.env.example` or create new) with:

```
PORT=5000
NODE_ENV=development
HOST=0.0.0.0
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/employee_attendance
JWT_SECRET=your-secret-key-change-this
JWT_EXPIRES_IN=7d
```

Replace `YOUR_PASSWORD` with your PostgreSQL password.

4. Seed the database (creates sample users & attendance):

```bash
npm run seed
```

5. Start the backend:

```bash
npm run dev
```

Backend runs at `http://localhost:5000`. Keep this terminal open.

---

## Step 3: Frontend Setup

1. Open a **new terminal** (second terminal)
2. Run:

```bash
cd frontend
npm install
```

3. Create `frontend/.env` with:

```
REACT_APP_API_URL=http://localhost:5000/api
HOST=0.0.0.0
```

4. Start the frontend:

```bash
npm start
```

Frontend runs at `http://localhost:3001` (or 3000). Browser opens automatically.

---

## Step 4: Use the App

### Manager Login

- **Email:** manager@company.com  
- **Password:** Password123  

Manager features:
1. **Login** – Use credentials above  
2. **View all employees attendance** – Sidebar → All Attendance  
3. **Filter by employee, date, status** – Filters on All Attendance page  
4. **View team attendance summary** – Dashboard & Reports  
5. **Export attendance reports (CSV)** – Sidebar → Reports → Export CSV  
6. **Dashboard with team stats** – Sidebar → Dashboard  

### Employee Login

- **Email:** alice@company.com (or any seeded employee)  
- **Password:** Password123  

---

## Manager Features Summary

| Feature | Where |
|--------|-------|
| 1. Login | `/login` → manager@company.com |
| 2. View all employees attendance | Sidebar → **All Attendance** |
| 3. Filter by employee, date, status | **All Attendance** page → dropdowns and date filters |
| 4. View team attendance summary | **Dashboard** and **Reports** |
| 5. Export attendance (CSV) | **Reports** page → Export CSV button |
| 6. Dashboard with team stats | Sidebar → **Dashboard** (charts, present/absent today, etc.) |

---

## Using in Cursor vs VS Code

Same steps in both:

- **Cursor:** Open project folder → integrated terminal  
- **VS Code:** Open project folder → integrated terminal  

Run backend in one terminal and frontend in another.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `npm install` fails | Ensure Node.js is installed (`node -v`) |
| Database connection error | Check PostgreSQL is running and `DATABASE_URL` in `.env` |
| Port 5000/3001 in use | Stop other apps using those ports or change PORT in `.env` |
| "Failed to load dashboard" | Ensure backend is running and JWT_SECRET is set in `backend/.env` |
