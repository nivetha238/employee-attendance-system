import { useSelector } from 'react-redux';
import styles from './Profile.module.css';

export default function Profile() {
  const { user } = useSelector((state) => state.auth);

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.avatar}>
          {user?.name?.charAt(0)?.toUpperCase() || '?'}
        </div>
        <h1>{user?.name}</h1>
        <p className={styles.role}>{user?.role}</p>
        <div className={styles.fields}>
          <div className={styles.field}>
            <span className={styles.label}>Email</span>
            <span>{user?.email}</span>
          </div>
          {user?.employeeId && (
            <div className={styles.field}>
              <span className={styles.label}>Employee ID</span>
              <span>{user.employeeId}</span>
            </div>
          )}
          <div className={styles.field}>
            <span className={styles.label}>Department</span>
            <span>{user?.department || '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
