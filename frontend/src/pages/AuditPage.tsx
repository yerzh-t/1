import { useEffect, useState } from 'react';
import { AuditTimeline } from '../components/AuditTimeline';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { SectionCard } from '../components/SectionCard';
import { getRequestAudit } from '../lib/api';
import type { AuditEntry, DemoRole } from '../types';

interface AuditPageProps {
  currentUser: {
    name: string;
    role: DemoRole;
  };
  refreshKey: number;
}

export function AuditPage({ currentUser, refreshKey }: AuditPageProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadAuditTrail() {
      setLoading(true);
      setErrorMessage('');

      try {
        const data = await getRequestAudit(currentUser);
        if (!cancelled) {
          setEntries(data);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : 'Failed to load audit trail.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadAuditTrail();
    return () => {
      cancelled = true;
    };
  }, [currentUser, refreshKey]);

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Compliance Visibility</p>
          <h3>Audit trail</h3>
        </div>
        <p className="page-copy">
          Every major procurement action is time-stamped with actor, transition, and comment context.
        </p>
      </div>

      <SectionCard title="Action History" subtitle="Chronological status changes and review comments">
        {loading ? (
          <LoadingState message="Loading audit trail..." />
        ) : errorMessage ? (
          <EmptyState title="Audit trail unavailable" description={errorMessage} />
        ) : entries.length ? (
          <AuditTimeline entries={entries} />
        ) : (
          <EmptyState title="No audit entries available" description="Actions will appear here after request updates." />
        )}
      </SectionCard>
    </div>
  );
}
