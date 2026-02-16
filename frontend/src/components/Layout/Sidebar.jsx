import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import styles from './Sidebar.module.css';

const employeeNav = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/mark-attendance', label: 'Mark Attendance', icon: '✓' },
  { to: '/my-attendance', label: 'My Attendance', icon: '📅' },
  { to: '/profile', label: 'Profile', icon: '👤' },
];

const managerNav = [
  { to: '/manager/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/manager/attendance', label: 'All Attendance', icon: '📋' },
  { to: '/manager/calendar', label: 'Team Calendar', icon: '📅' },
  { to: '/manager/reports', label: 'Reports', icon: '📈' },
];

export default function Sidebar() {
  const { user } = useSelector((state) => state.auth);
  const nav = user?.role === 'manager' ? managerNav : employeeNav;
  const basePath = user?.role === 'manager' ? '/manager' : '';

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>⏱</span>
        <span>Attendance</span>
      </div>
      <nav className={styles.nav}>
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}
          >
            <span className={styles.icon}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className={styles.footer}>
        <span className={styles.role}>{user?.role}</span>
        <span className={styles.userName}>{user?.name}</span>
      </div>
    </aside>
  );
}
