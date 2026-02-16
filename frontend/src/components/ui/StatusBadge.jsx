import styles from './StatusBadge.module.css';

const statusConfig = {
  present: { label: 'Present', className: styles.present },
  absent: { label: 'Absent', className: styles.absent },
  late: { label: 'Late', className: styles.late },
  'half-day': { label: 'Half Day', className: styles.halfDay },
};

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || { label: status, className: '' };
  return (
    <span className={`${styles.badge} ${config.className}`}>
      {config.label}
    </span>
  );
}
