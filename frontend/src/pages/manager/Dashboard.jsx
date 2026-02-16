import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import SummaryCard from '../../components/ui/SummaryCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { format } from 'date-fns';
import { safeFormatDate } from '../../utils/dateUtils';
import styles from './Dashboard.module.css';

const PIE_COLORS = ['#3b82f6', '#22c55e', '#eab308', '#f97316', '#ef4444'];

export default function ManagerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: res } = await api.get('/dashboard/manager');
        if (res.success) setData(res);
      } catch (err) {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const { totalEmployees, todayStats, lateToday, absentToday, weeklyTrend, departmentAttendance } = data;
  const deptChartData = departmentAttendance.map((d, i) => ({
    name: d.department,
    value: d.present,
    fill: PIE_COLORS[i % PIE_COLORS.length],
  }));

  return (
    <div className={styles.dashboard}>
      <h1>Team Dashboard</h1>
      <div className={styles.stats}>
        <SummaryCard
          title="Total Employees"
          value={totalEmployees}
          icon="👥"
          gradient="blue"
        />
        <SummaryCard
          title="Present Today"
          value={todayStats.present}
          icon="✅"
          subtitle="Checked in"
          gradient="green"
        />
        <SummaryCard
          title="Absent Today"
          value={todayStats.absent}
          icon="❌"
          gradient="red"
        />
        <SummaryCard
          title="Late Arrivals"
          value={todayStats.late}
          icon="⏰"
          gradient="yellow"
        />
      </div>

      <div className={styles.charts}>
        <div className={styles.chartCard}>
          <h3>Weekly Attendance Trend</h3>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyTrend}>
                <XAxis dataKey="date" tickFormatter={(d) => safeFormatDate(d, 'MMM d')} stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)' }}
                  formatter={(v) => [v, 'Present']}
                />
                <Bar dataKey="present" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className={styles.chartCard}>
          <h3>Department-wise Attendance (Today)</h3>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={deptChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {deptChartData.map((_, i) => (
                    <Cell key={i} fill={deptChartData[i].fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={styles.lists}>
        <div className={styles.listCard}>
          <h3>Late Arrivals Today</h3>
          {lateToday.length === 0 ? (
            <p className={styles.empty}>No late arrivals</p>
          ) : (
            <ul>
              {lateToday.map((e) => (
                <li key={e.id}>
                  <span>{e.name}</span>
                  <span className={styles.dept}>{e.department}</span>
                  <span className={styles.late}>{e.checkInTime}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={styles.listCard}>
          <h3>Absent Today</h3>
          {absentToday.length === 0 ? (
            <p className={styles.empty}>All present!</p>
          ) : (
            <ul>
              {absentToday.map((e) => (
                <li key={e.id}>
                  <span>{e.name}</span>
                  <span className={styles.dept}>{e.department}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
