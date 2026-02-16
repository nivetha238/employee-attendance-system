import styles from './SummaryCard.module.css';

export default function SummaryCard({ title, value, icon, subtitle, gradient }) {
  return (
    <div className={`${styles.card} ${gradient ? styles[gradient] : ''}`}>
      <div className={styles.icon}>{icon}</div>
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        <p className={styles.value}>{value}</p>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
    </div>
  );
}
