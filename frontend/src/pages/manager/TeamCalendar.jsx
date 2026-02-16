import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isWeekend,
} from 'date-fns';
import { safeFormatDate } from '../../utils/dateUtils';
import styles from './TeamCalendar.module.css';

const statusColors = { present: '#22c55e', absent: '#ef4444', late: '#eab308', 'half-day': '#f97316' };

export default function TeamCalendar() {
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedDay, setSelectedDay] = useState(null);

  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, attRes] = await Promise.all([
        api.get('/users/employees'),
        api.get(`/attendance/all?startDate=${year}-${String(month).padStart(2, '0')}-01&endDate=${format(endOfMonth(currentDate), 'yyyy-MM-dd')}`),
      ]);
      if (empRes.data.success) setEmployees(empRes.data.employees);
      if (attRes.data.success) setAttendance(attRes.data.attendance);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [month, year]);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const attendanceByDate = {};
  attendance.forEach((a) => {
    if (selectedEmployee && a.employeeId !== selectedEmployee) return;
    if (!attendanceByDate[a.date]) attendanceByDate[a.date] = [];
    attendanceByDate[a.date].push(a);
  });

  const dayDetails = selectedDay ? (attendanceByDate[selectedDay] || []) : [];

  if (loading) return <LoadingSpinner />;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Team Calendar</h1>
        <div className={styles.controls}>
          <select
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
          >
            <option value="">All Employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.employeeId}>{e.name}</option>
            ))}
          </select>
          <div className={styles.monthNav}>
            <button onClick={() => setCurrentDate(subMonths(currentDate, 1))}>←</button>
            <span>{format(currentDate, 'MMMM yyyy')}</span>
            <button onClick={() => setCurrentDate(addMonths(currentDate, 1))}>→</button>
          </div>
        </div>
      </div>

      <div className={styles.legend}>
        <span><i style={{ background: statusColors.present }} /> Present</span>
        <span><i style={{ background: statusColors.late }} /> Late</span>
        <span><i style={{ background: statusColors['half-day'] }} /> Half Day</span>
        <span><i style={{ background: statusColors.absent }} /> Absent</span>
      </div>

      <div className={styles.calendar}>
        <div className={styles.weekdays}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className={styles.weekday}>{d}</div>
          ))}
        </div>
        <div className={styles.daysGrid}>
          {Array(monthStart.getDay()).fill(null).map((_, i) => (
            <div key={`pad-${i}`} className={styles.empty} />
          ))}
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const records = attendanceByDate[dateStr] || [];
            const presentCount = records.filter((r) => r.status !== 'absent').length;
            const lateCount = records.filter((r) => r.status === 'late').length;
            const isSelected = selectedDay === dateStr;
            const isWeekendDay = isWeekend(day);
            return (
              <button
                key={dateStr}
                className={`${styles.day} ${isSelected ? styles.selected : ''} ${isWeekendDay ? styles.weekend : ''}`}
                onClick={() => setSelectedDay(dateStr)}
              >
                <span className={styles.dayNum}>{day.getDate()}</span>
                {records.length > 0 && (
                  <div className={styles.stats}>
                    <span className={styles.present}>{presentCount}✓</span>
                    {lateCount > 0 && <span className={styles.late}>{lateCount}⏰</span>}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDay && (
        <div className={styles.detail}>
          <h3>{safeFormatDate(selectedDay, 'EEEE, MMM d')}</h3>
          {dayDetails.length === 0 ? (
            <p className={styles.empty}>No attendance records</p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {dayDetails.map((r) => (
                  <tr key={`${r.userId}-${r.date}`}>
                    <td>{r.employeeName} ({r.employeeId})</td>
                    <td>{r.checkInTime || '—'}</td>
                    <td>{r.checkOutTime || '—'}</td>
                    <td><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
