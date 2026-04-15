import { formatDateTime } from '../lib/formatters';
import type { AuditEntry } from '../types';
import { StatusBadge } from './StatusBadge';

export function AuditTimeline({ entries }: { entries: AuditEntry[] }) {
  return (
    <div className="timeline">
      {entries.map((entry) => (
        <article className="timeline-entry" key={entry.ID}>
          <div className="timeline-marker" />
          <div className="timeline-card">
            <div className="timeline-header">
              <div>
                <h4>{entry.action}</h4>
                <p>
                  {entry.actorName} • {entry.actorRole}
                </p>
              </div>
              <span className="timeline-time">{formatDateTime(entry.createdAt)}</span>
            </div>

            <div className="timeline-meta">
              {entry.request?.requestId ? <strong>{entry.request.requestId}</strong> : null}
              {entry.previousStatus ? <StatusBadge value={entry.previousStatus} /> : null}
              {entry.newStatus ? <StatusBadge value={entry.newStatus} /> : null}
            </div>

            {entry.comment ? <p className="timeline-comment">{entry.comment}</p> : null}
          </div>
        </article>
      ))}
    </div>
  );
}
