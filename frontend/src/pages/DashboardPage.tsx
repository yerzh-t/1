import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CircleDashed,
  Clock3,
  Landmark
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { KpiCard } from '../components/KpiCard';
import { LoadingState } from '../components/LoadingState';
import { SectionCard } from '../components/SectionCard';
import { StatusBadge } from '../components/StatusBadge';
import { getDashboardData } from '../lib/api';
import { formatCurrency } from '../lib/formatters';
import type {
  DashboardKpi,
  DemoRole,
  DepartmentDistribution,
  HighValueRequest,
  MonthlyTrend,
  StatusDistribution
} from '../types';

interface DashboardPageProps {
  currentUser: {
    name: string;
    role: DemoRole;
  };
  refreshKey: number;
}

const chartColors = ['#0a6ed1', '#f0ab00', '#188918', '#d13a26', '#7c5fe5', '#0f8c8c', '#64748b'];

export function DashboardPage({ currentUser, refreshKey }: DashboardPageProps) {
  const [kpis, setKpis] = useState<DashboardKpi | null>(null);
  const [statusDistribution, setStatusDistribution] = useState<StatusDistribution[]>([]);
  const [departmentDistribution, setDepartmentDistribution] = useState<DepartmentDistribution[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyTrend[]>([]);
  const [highValueRequests, setHighValueRequests] = useState<HighValueRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setErrorMessage('');

      try {
        const data = await getDashboardData(currentUser);
        if (cancelled) {
          return;
        }

        setKpis(data.kpis);
        setStatusDistribution(data.statusDistribution);
        setDepartmentDistribution(data.departmentDistribution);
        setMonthlyTrend(data.monthlyTrend);
        setHighValueRequests(data.highValueRequests);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : 'Failed to load dashboard.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [currentUser, refreshKey]);

  if (loading) {
    return <LoadingState message="Loading dashboard metrics..." />;
  }

  if (errorMessage) {
    return <EmptyState title="Dashboard unavailable" description={errorMessage} />;
  }

  if (!kpis) {
    return <EmptyState title="No dashboard data" description="Seed data did not return any KPI rows." />;
  }

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Role-Aware Overview</p>
          <h3>{currentUser.role} dashboard</h3>
        </div>
        <p className="page-copy">
          Tailored operational view for {currentUser.name}. Metrics and request visibility reflect the selected demo role.
        </p>
      </div>

      <div className="kpi-grid">
        <KpiCard icon={BarChart3} label="Total Requests" value={kpis.totalRequests} helper="Visible to your current role" />
        <KpiCard icon={CircleDashed} label="Pending Approvals" value={kpis.pendingApprovals} accent="amber" helper="Submitted, pending, or in finance review" />
        <KpiCard icon={CheckCircle2} label="Approved This Month" value={kpis.approvedThisMonth} accent="green" helper="Includes finance-completed items" />
        <KpiCard icon={AlertTriangle} label="Rejected This Month" value={kpis.rejectedThisMonth} accent="red" helper="Requests that need requester rework" />
        <KpiCard icon={Clock3} label="Overdue Requests" value={kpis.overdueRequests} accent="amber" helper="Needed-by date already passed" />
        <KpiCard icon={Landmark} label="High-Value Open" value={kpis.highValueOpenRequests} helper={`Average cycle: ${kpis.averageCycleTimeDays} days`} />
      </div>

      <div className="analytics-grid">
        <SectionCard title="Requests by Status" subtitle="Current workload split">
          {statusDistribution.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={statusDistribution} dataKey="count" nameKey="status" innerRadius={68} outerRadius={94}>
                  {statusDistribution.map((entry, index) => (
                    <Cell key={entry.status} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No status data" description="No requests match the current role filter." />
          )}
        </SectionCard>

        <SectionCard title="Requests by Department" subtitle="Where demand is originating">
          {departmentDistribution.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={departmentDistribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="department" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} fill="#0a6ed1" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No department data" description="No requests match the current role filter." />
          )}
        </SectionCard>
      </div>

      <div className="analytics-grid">
        <SectionCard title="Monthly Request Trend" subtitle="Volume and approvals over time">
          {monthlyTrend.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#0a6ed1" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="approvedCount" stroke="#188918" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No trend data" description="Trend data will appear once requests exist." />
          )}
        </SectionCard>

        <SectionCard title="High-Value Requests" subtitle="Requests above the finance threshold">
          {highValueRequests.length ? (
            <div className="high-value-list">
              {highValueRequests.map((request) => (
                <div key={request.ID} className="high-value-row">
                  <div>
                    <strong>{request.requestId}</strong>
                    <p>
                      {request.department} • {request.vendorName}
                    </p>
                  </div>
                  <div className="high-value-meta">
                    <span>{formatCurrency(request.totalAmount, request.currency)}</span>
                    <StatusBadge value={request.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No high-value requests" description="No requests exceed the finance review threshold." />
          )}
        </SectionCard>
      </div>
    </div>
  );
}
