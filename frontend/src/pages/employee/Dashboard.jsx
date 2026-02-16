import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import SummaryCard from '../../components/ui/SummaryCard';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { safeFormatDate } from '../../utils/dateUtils';
import styles from './Dashboard.module.css';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDashboard = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data: res } = await api.get('/dashboard/employee');
      if (res.success) setData(res);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to load dashboard';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      const { data: res } = await api.post('/attendance/checkin');
      if (res.success) {
        toast.success('Check-in recorded!');
        fetchDashboard();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      const { data: res } = await api.post('/attendance/checkout');
      if (res.success) {
        toast.success('Check-out recorded!');
        fetchDashboard();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-out failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const { todayStatus, todayAttendance, monthStats = {}, recentAttendance = [] } = data;
  const canCheckIn = todayStatus === 'not_checked_in';
  const canCheckOut = todayStatus === 'checked_in';

  return (
    <div className={styles.dashboard}>
      <div className={styles.hero}>
        <div className={styles.heroContent}>
          <h2>Welcome back</h2>
          <p>Here's your attendance overview for today</p>
        </div>
        <div className={styles.actions}>
          {canCheckIn && (
            <button onClick={handleCheckIn} disabled={actionLoading} className={styles.checkInBtn}>
              {actionLoading ? '...' : 'Check In'}
            </button>
          )}
          {canCheckOut && (
            <button onClick={handleCheckOut} disabled={actionLoading} className={styles.checkOutBtn}>
              {actionLoading ? '...' : 'Check Out'}
            </button>
          )}
          {todayStatus === 'checked_out' && (
            <span className={styles.done}>All set for today!</span>
          )}
        </div>
      </div>

      <div className={styles.todayCard}>
        <h3>Today's Status</h3>
        {todayAttendance ? (
          <div className={styles.todayDetails}>
            <StatusBadge status={todayAttendance.status} />
            <div className={styles.times}>
              <span>In: {todayAttendance.checkInTime || '-'}</span>
              <span>Out: {todayAttendance.checkOutTime || '-'}</span>
            </div>
          </div>
        ) : (
          <p className={styles.notChecked}>Not checked in yet</p>
        )}
      </div>

      <div className={styles.stats}>
        <SummaryCard
          title="Present Days"
          value={monthStats?.present ?? 0}
          icon="✅"
          subtitle="This month"
          gradient="green"
        />
        <SummaryCard
          title="Absent Days"
          value={monthStats?.absent ?? 0}
          icon="❌"
          subtitle="This month"
          gradient="red"
        />
        <SummaryCard
          title="Late Days"
          value={monthStats?.late ?? 0}
          icon="⏰"
          subtitle="This month"
          gradient="yellow"
        />
        <SummaryCard
          title="Total Hours"
          value={Number(monthStats?.totalHours ?? 0).toFixed(1)}
          icon="⏱"
          subtitle="This month"
          gradient="blue"
        />
      </div>

      <div className={styles.recent}>
        <div className={styles.sectionHeader}>
          <h3>Recent Attendance</h3>
          <Link to="/my-attendance">View All</Link>
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                <th>Hours</th>
              </tr>
            </thead>
            <tbody>
              {recentAttendance.length === 0 ? (
                <tr><td colSpan={5}>No recent records</td></tr>
              ) : (
                (recentAttendance || []).map((r) => (
                  <tr key={r.date || Math.random()}>
                    <td>{safeFormatDate(r.date, 'MMM d, yyyy')}</td>
                    <td>{r.checkInTime || '-'}</td>
                    <td>{r.checkOutTime || '-'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{r.totalHours ?? 0}h</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
