import { getPriorityTone, getStatusTone } from '../lib/formatters';

interface StatusBadgeProps {
  value: string;
  variant?: 'status' | 'priority';
}

export function StatusBadge({ value, variant = 'status' }: StatusBadgeProps) {
  const tone = variant === 'priority' ? getPriorityTone(value) : getStatusTone(value);

  return <span className={`badge badge-${tone}`}>{value}</span>;
}
