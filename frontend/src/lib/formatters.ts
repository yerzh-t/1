import type { PurchaseRequest } from '../types';

export function formatCurrency(amount: number, currency = 'EUR') {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2
  }).format(amount ?? 0);
}

export function formatDate(dateValue?: string | null) {
  if (!dateValue) {
    return 'N/A';
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
}

export function formatDateTime(dateValue?: string | null) {
  if (!dateValue) {
    return 'N/A';
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function isOverdue(request: Pick<PurchaseRequest, 'status' | 'neededByDate'>) {
  const status = request.status;
  if (!['Submitted', 'Pending Approval', 'Sent to Finance'].includes(status)) {
    return false;
  }

  return new Date(request.neededByDate) < new Date();
}

export function getStatusTone(status: string) {
  switch (status) {
    case 'Draft':
      return 'slate';
    case 'Submitted':
      return 'blue';
    case 'Pending Approval':
      return 'amber';
    case 'Approved':
      return 'green';
    case 'Rejected':
      return 'red';
    case 'Sent to Finance':
      return 'violet';
    case 'Completed':
      return 'teal';
    default:
      return 'slate';
  }
}

export function getPriorityTone(priority: string) {
  switch (priority) {
    case 'Critical':
      return 'critical';
    case 'High':
      return 'high';
    case 'Medium':
      return 'medium';
    default:
      return 'low';
  }
}
