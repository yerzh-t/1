import type {
  AuditEntry,
  DashboardKpi,
  DepartmentDistribution,
  DemoRole,
  HighValueRequest,
  MonthlyTrend,
  PurchaseRequest,
  RequestFormValues,
  StatusDistribution
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/procurement';

interface DemoUser {
  name: string;
  role: DemoRole;
}

type ActionPayload = Record<string, string>;

async function request<T>(path: string, options: RequestInit = {}, user: DemoUser): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-demo-user-name': user.name,
      'x-demo-user-role': user.role,
      ...(options.headers || {})
    }
  });

  const contentType = response.headers.get('content-type') || '';
  const responseBody = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      responseBody?.error?.message || responseBody?.message || 'The request could not be completed.';
    throw new Error(message);
  }

  return unwrapODataResponse<T>(responseBody);
}

function unwrapODataResponse<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'value' in payload) {
    return (payload as { value: T }).value;
  }

  return payload as T;
}

function entityKey(id: string) {
  return `(ID=guid'${id}')`;
}

export function getRequests(user: DemoUser) {
  return request<PurchaseRequest[]>('/PurchaseRequests?$orderby=createdAt desc', {}, user);
}

export function getRequestAudit(user: DemoUser) {
  return request<AuditEntry[]>(
    '/AuditEntries?$expand=request($select=ID,requestId,itemDescription,status)&$orderby=createdAt desc',
    {},
    user
  );
}

export async function getDashboardData(user: DemoUser) {
  const [kpiRows, statusDistribution, departmentDistribution, monthlyTrend, highValueRequests] =
    await Promise.all([
      request<DashboardKpi[]>('/DashboardKPIs', {}, user),
      request<StatusDistribution[]>('/StatusDistribution', {}, user),
      request<DepartmentDistribution[]>('/DepartmentDistribution', {}, user),
      request<MonthlyTrend[]>('/MonthlyTrend', {}, user),
      request<HighValueRequest[]>('/HighValueRequests', {}, user)
    ]);

  return {
    kpis: kpiRows[0],
    statusDistribution,
    departmentDistribution,
    monthlyTrend,
    highValueRequests
  };
}

export function createRequest(user: DemoUser, values: RequestFormValues) {
  return request<PurchaseRequest>(
    '/PurchaseRequests',
    {
      method: 'POST',
      body: JSON.stringify(values)
    },
    user
  );
}

export function updateRequest(user: DemoUser, id: string, values: Partial<RequestFormValues>) {
  return request<PurchaseRequest>(
    `/PurchaseRequests${entityKey(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(values)
    },
    user
  );
}

export function invokeAction(
  user: DemoUser,
  actionName: 'submitRequest' | 'approveRequest' | 'rejectRequest' | 'sendToFinance' | 'completeRequest',
  id: string,
  payload: ActionPayload = {}
) {
  return request<PurchaseRequest>(
    `/${actionName}`,
    {
      method: 'POST',
      body: JSON.stringify({
        ID: id,
        ...payload
      })
    },
    user
  );
}
