import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { safeFormatDate } from '../../utils/dateUtils';
import styles from './AllAttendance.module.css';

export default function AllAttendance() {
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    employeeId: '',
    startDate: '',
    endDate: '',
    status: '',
  });

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get('/users/employees');
      if (data.success) setEmployees(data.employees);
    } catch (err) {
      toast.error('Failed to load employees');
    }
  };

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.employeeId) params.append('employeeId', filters.employeeId);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.status) params.append('status', filters.status);
      const { data } = await api.get(`/attendance/all?${params}`);
      if (data.success) setAttendance(data.attendance);
    } catch (err) {
      toast.error('Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [filters.employeeId, filters.startDate, filters.endDate, filters.status]);

  return (
    <div className={styles.page}>
      <h1>All Employees Attendance</h1>
      <div className={styles.filters}>
        <select
          value={filters.employeeId}
          onChange={(e) => setFilters((f) => ({ ...f, employeeId: e.target.value }))}
        >
          <option value="">All Employees</option>
          {employees.map((e) => (
            <option key={e.id} value={e.employeeId}>{e.name} ({e.employeeId})</option>
          ))}
        </select>
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
        />
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">All Status</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="late">Late</option>
          <option value="half-day">Half Day</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Employee</th>
                <th>ID</th>
                <th>Department</th>
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                <th>Hours</th>
              </tr>
            </thead>
            <tbody>
              {attendance.length === 0 ? (
                <tr><td colSpan={8}>No records found</td></tr>
              ) : (
                attendance.map((r) => (
                  <tr key={`${r.userId}-${r.date}`}>
                    <td>{r.employeeName}</td>
                    <td>{r.employeeId}</td>
                    <td>{r.department}</td>
                    <td>{safeFormatDate(r.date, 'MMM d, yyyy')}</td>
                    <td>{r.checkInTime || '—'}</td>
                    <td>{r.checkOutTime || '—'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{r.totalHours}h</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
