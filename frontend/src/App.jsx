import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './components/Layout/MainLayout';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import EmployeeDashboard from './pages/employee/Dashboard';
import MarkAttendance from './pages/employee/MarkAttendance';
import MyAttendance from './pages/employee/MyAttendance';
import Profile from './pages/employee/Profile';
import ManagerDashboard from './pages/manager/Dashboard';
import AllAttendance from './pages/manager/AllAttendance';
import TeamCalendar from './pages/manager/TeamCalendar';
import Reports from './pages/manager/Reports';

function App() {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={user?.role === 'manager' ? '/manager/dashboard' : '/dashboard'} replace /> : <Login />}
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to={user?.role === 'manager' ? '/manager/dashboard' : '/dashboard'} replace />} />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute allowedRoles={['employee']}>
              <EmployeeDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="mark-attendance"
          element={
            <ProtectedRoute allowedRoles={['employee']}>
              <MarkAttendance />
            </ProtectedRoute>
          }
        />
        <Route
          path="my-attendance"
          element={
            <ProtectedRoute allowedRoles={['employee']}>
              <MyAttendance />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile"
          element={
            <ProtectedRoute allowedRoles={['employee']}>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="manager/dashboard"
          element={
            <ProtectedRoute allowedRoles={['manager']}>
              <ManagerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="manager/attendance"
          element={
            <ProtectedRoute allowedRoles={['manager']}>
              <AllAttendance />
            </ProtectedRoute>
          }
        />
        <Route
          path="manager/calendar"
          element={
            <ProtectedRoute allowedRoles={['manager']}>
              <TeamCalendar />
            </ProtectedRoute>
          }
        />
        <Route
          path="manager/reports"
          element={
            <ProtectedRoute allowedRoles={['manager']}>
              <Reports />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
