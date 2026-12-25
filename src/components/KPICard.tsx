import type { ReactNode } from 'react';
import styles from './KPICard.module.css';

type KPIVariant =
  | 'default'
  | 'hero'
  | 'present'
  | 'absent'
  | 'leave'
  | 'accent';

interface KPICardProps {
  label: string;
  value: string | number;
  hint?: string;
  variant?: KPIVariant;
  icon?: ReactNode;
}

export function KPICard({
  label,
  value,
  hint,
  variant = 'default',
  icon,
}: KPICardProps) {
  const variantClass = variant !== 'default' ? styles[variant] : '';
  return (
    <div className={`${styles.card} ${variantClass}`}>
      <div className={styles.topRow}>
        <span className={styles.label}>{label}</span>
        {icon && <span className={styles.iconSlot}>{icon}</span>}
      </div>
      <div>
        <div className={styles.value}>{value}</div>
        {hint && <div className={styles.hint}>{hint}</div>}
      </div>
    </div>
  );
}
