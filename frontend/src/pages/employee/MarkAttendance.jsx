import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { format } from 'date-fns';
import styles from './MarkAttendance.module.css';

export default function MarkAttendance() {
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchToday = async () => {
    try {
      const { data } = await api.get('/attendance/today');
      if (data.success) setAttendance(data.attendance);
    } catch (err) {
      toast.error('Failed to load today\'s status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchToday();
  }, []);

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      const { data } = await api.post('/attendance/checkin');
      if (data.success) {
        setAttendance(data.attendance);
        toast.success('Check-in recorded!');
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
      const { data } = await api.post('/attendance/checkout');
      if (data.success) {
        setAttendance(data.attendance);
        toast.success('Check-out recorded!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-out failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const today = format(new Date(), 'EEEE, MMMM d');
  const canCheckIn = !attendance?.checkInTime;
  const canCheckOut = attendance?.checkInTime && !attendance?.checkOutTime;

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Mark Attendance</h1>
        <p className={styles.date}>{today}</p>

        {attendance ? (
          <div className={styles.status}>
            <StatusBadge status={attendance.status} />
            <div className={styles.times}>
              <div>
                <span className={styles.label}>Check In</span>
                <span className={styles.time}>{attendance.checkInTime || '—'}</span>
              </div>
              <div>
                <span className={styles.label}>Check Out</span>
                <span className={styles.time}>{attendance.checkOutTime || '—'}</span>
              </div>
              {attendance.totalHours > 0 && (
                <div>
                  <span className={styles.label}>Hours</span>
                  <span className={styles.time}>{attendance.totalHours}h</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className={styles.noRecord}>No attendance record for today yet.</p>
        )}

        <div className={styles.actions}>
          {canCheckIn && (
            <button
              onClick={handleCheckIn}
              disabled={actionLoading}
              className={styles.checkIn}
            >
              {actionLoading ? 'Processing...' : 'Check In'}
            </button>
          )}
          {canCheckOut && (
            <button
              onClick={handleCheckOut}
              disabled={actionLoading}
              className={styles.checkOut}
            >
              {actionLoading ? 'Processing...' : 'Check Out'}
            </button>
          )}
          {attendance?.checkOutTime && (
            <p className={styles.complete}>You have completed today's attendance.</p>
          )}
        </div>
      </div>
    </div>
  );
}
