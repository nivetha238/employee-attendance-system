import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import StatusBadge from '../../components/ui/StatusBadge';
import SummaryCard from '../../components/ui/SummaryCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { format, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { safeFormatDate } from '../../utils/dateUtils';
import styles from './MyAttendance.module.css';

const statusColors = {
  present: '#22c55e',
  absent: '#ef4444',
  late: '#eab308',
  'half-day': '#f97316',
};

export default function MyAttendance() {
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const fetchData = async () => {
    setLoading(true);
    try {
      const [histRes, sumRes] = await Promise.all([
        api.get(`/attendance/my-history?month=${month}&year=${year}`),
        api.get(`/attendance/my-summary?month=${month}&year=${year}`),
      ]);
      if (histRes.data.success) setHistory(histRes.data.attendance);
      if (sumRes.data.success) setSummary(sumRes.data.summary);
    } catch (err) {
      toast.error('Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [month, year]);

  const handleMonthChange = (delta) => {
    if (delta > 0) {
      if (month === 12) {
        setMonth(1);
        setYear((y) => y + 1);
      } else setMonth((m) => m + 1);
    } else {
      if (month === 1) {
        setMonth(12);
        setYear((y) => y - 1);
      } else setMonth((m) => m - 1);
    }
  };

  const historyMap = history.reduce((acc, h) => {
    acc[h.date] = h;
    return acc;
  }, {});

  const monthStart = startOfMonth(new Date(year, month - 1));
  const monthEnd = endOfMonth(new Date(year, month - 1));
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const selectedRecord = selectedDate ? historyMap[selectedDate] : null;

  if (loading) return <LoadingSpinner />;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>My Attendance History</h1>
        <div className={styles.monthNav}>
          <button onClick={() => handleMonthChange(-1)}>←</button>
          <span>{format(new Date(year, month - 1), 'MMMM yyyy')}</span>
          <button onClick={() => handleMonthChange(1)}>→</button>
        </div>
      </div>

      {summary && (
        <div className={styles.summary}>
          <SummaryCard title="Present" value={summary.present} icon="✅" gradient="green" />
          <SummaryCard title="Absent" value={summary.absent} icon="❌" gradient="red" />
          <SummaryCard title="Late" value={summary.late} icon="⏰" gradient="yellow" />
          <SummaryCard title="Total Hours" value={summary.totalHours.toFixed(1)} icon="⏱" gradient="blue" />
        </div>
      )}

      <div className={styles.legend}>
        <span><i style={{ background: statusColors.present }} /> Present</span>
        <span><i style={{ background: statusColors.absent }} /> Absent</span>
        <span><i style={{ background: statusColors.late }} /> Late</span>
        <span><i style={{ background: statusColors['half-day'] }} /> Half Day</span>
      </div>

      <div className={styles.calendar}>
        <div className={styles.weekdays}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className={styles.weekday}>{d}</div>
          ))}
        </div>
        <div className={styles.daysGrid}>
          {Array(monthStart.getDay())
            .fill(null)
            .map((_, i) => (
              <div key={`pad-${i}`} className={styles.empty} />
            ))}
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const record = historyMap[dateStr];
            const isWeekend = day.getDay() === 0 || day.getDay() === 6;
            const color = record ? statusColors[record.status] : isWeekend ? '#475569' : statusColors.absent;
            const isSelected = selectedDate === dateStr;
            return (
              <button
                key={dateStr}
                className={`${styles.day} ${isSelected ? styles.selected : ''}`}
                style={{ background: record ? color + '33' : 'transparent', borderColor: color }}
                onClick={() => setSelectedDate(dateStr)}
              >
                {day.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {selectedRecord && (
        <div className={styles.detail}>
          <h3>{safeFormatDate(selectedRecord.date, 'EEEE, MMM d, yyyy')}</h3>
          <StatusBadge status={selectedRecord.status} />
          <div className={styles.detailTimes}>
            <span>Check In: {selectedRecord.checkInTime || '—'}</span>
            <span>Check Out: {selectedRecord.checkOutTime || '—'}</span>
            <span>Hours: {selectedRecord.totalHours}h</span>
          </div>
        </div>
      )}

      <div className={styles.tableSection}>
        <h3>Records</h3>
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
              {history.length === 0 ? (
                <tr><td colSpan={5}>No records for this month</td></tr>
              ) : (
                history.map((r) => (
                  <tr
                    key={r.date}
                    className={selectedDate === r.date ? styles.rowSelected : ''}
                    onClick={() => setSelectedDate(r.date)}
                  >
                    <td>{safeFormatDate(r.date, 'MMM d')}</td>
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
      </div>
    </div>
  );
}
