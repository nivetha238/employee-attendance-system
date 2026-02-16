import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { format } from 'date-fns';
import { safeFormatDate } from '../../utils/dateUtils';
import styles from './Reports.module.css';

export default function Reports() {
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    employeeId: '',
    startDate: format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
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
      const params = new URLSearchParams(filters);
      if (!filters.employeeId) params.delete('employeeId');
      const { data } = await api.get(`/attendance/all?${params}`);
      if (data.success) setAttendance(data.attendance);
    } catch (err) {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [filters.startDate, filters.endDate, filters.employeeId]);

  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.employeeId) params.append('employeeId', filters.employeeId);
      const { data } = await api.get(`/attendance/export?${params}`, {
        responseType: 'text',
      });
      const blob = new Blob([data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-${filters.startDate}-${filters.endDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported successfully');
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className={styles.page}>
      <h1>Attendance Reports</h1>
      <div className={styles.filters}>
        <div className={styles.filterGroup}>
          <label>Employee</label>
          <select
            value={filters.employeeId}
            onChange={(e) => setFilters((f) => ({ ...f, employeeId: e.target.value }))}
          >
            <option value="">All Employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.employeeId}>{e.name} ({e.employeeId})</option>
            ))}
          </select>
        </div>
        <div className={styles.filterGroup}>
          <label>Start Date</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
          />
        </div>
        <div className={styles.filterGroup}>
          <label>End Date</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
          />
        </div>
        <button onClick={handleExport} className={styles.exportBtn}>
          Export CSV
        </button>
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
                <tr><td colSpan={8}>No records for selected range</td></tr>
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
