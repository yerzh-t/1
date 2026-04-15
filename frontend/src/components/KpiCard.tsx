import type { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  accent?: 'blue' | 'green' | 'amber' | 'red' | 'slate';
  helper?: string;
}

export function KpiCard({ icon: Icon, label, value, accent = 'blue', helper }: KpiCardProps) {
  return (
    <article className={`kpi-card accent-${accent}`}>
      <div className="kpi-header">
        <span className="kpi-label">{label}</span>
        <div className="kpi-icon">
          <Icon size={18} />
        </div>
      </div>
      <strong className="kpi-value">{value}</strong>
      {helper ? <p className="kpi-helper">{helper}</p> : null}
    </article>
  );
}
