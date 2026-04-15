export type DemoRole = 'Requester' | 'Approver' | 'Finance';

export type PurchaseRequestStatus =
  | 'Draft'
  | 'Submitted'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Sent to Finance'
  | 'Completed';

export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface PurchaseRequest {
  ID: string;
  requestId: string;
  requesterName: string;
  department: string;
  costCenter: string;
  vendorName: string;
  itemDescription: string;
  category: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  currency: string;
  justification: string;
  requestDate: string;
  neededByDate: string;
  status: PurchaseRequestStatus;
  priority: Priority;
  rejectionReason?: string | null;
  financeReviewRequired: boolean;
  lastActionAt: string;
  createdAt?: string;
  modifiedAt?: string;
}

export interface AuditEntry {
  ID: string;
  request_ID?: string;
  actorName: string;
  actorRole: DemoRole;
  action: string;
  previousStatus?: PurchaseRequestStatus | null;
  newStatus?: PurchaseRequestStatus | null;
  comment?: string | null;
  createdAt: string;
  request?: Pick<PurchaseRequest, 'ID' | 'requestId' | 'itemDescription' | 'status'>;
}

export interface DashboardKpi {
  scope: string;
  totalRequests: number;
  pendingApprovals: number;
  approvedThisMonth: number;
  rejectedThisMonth: number;
  overdueRequests: number;
  averageCycleTimeDays: number;
  highValueOpenRequests: number;
}

export interface StatusDistribution {
  status: PurchaseRequestStatus;
  count: number;
}

export interface DepartmentDistribution {
  department: string;
  count: number;
}

export interface MonthlyTrend {
  month: string;
  count: number;
  approvedCount: number;
}

export interface HighValueRequest {
  ID: string;
  requestId: string;
  requesterName: string;
  department: string;
  vendorName: string;
  totalAmount: number;
  currency: string;
  status: PurchaseRequestStatus;
  priority: Priority;
  neededByDate: string;
  financeReviewRequired: boolean;
}

export interface RequestFormValues {
  requesterName: string;
  department: string;
  costCenter: string;
  vendorName: string;
  itemDescription: string;
  category: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  justification: string;
  requestDate: string;
  neededByDate: string;
  priority: Priority;
}

export interface RequestFilters {
  search: string;
  status: string;
  department: string;
  priority: string;
  overdueOnly: boolean;
}
