import { describe, expect, it } from 'vitest';
import type { PurchaseRequest } from '../types';
import { filterRequests, sortRequests } from './requestFilters';

const sampleRequests: PurchaseRequest[] = [
  {
    ID: '1',
    requestId: 'PR-00001',
    requesterName: 'Elena Fischer',
    department: 'IT',
    costCenter: 'CC-1001',
    vendorName: 'Microsoft',
    itemDescription: 'Azure credits',
    category: 'Software',
    quantity: 10,
    unitPrice: 100,
    totalAmount: 1000,
    currency: 'EUR',
    justification: 'Needed for dev',
    requestDate: '2026-04-01',
    neededByDate: '2099-04-20',
    status: 'Approved',
    priority: 'Medium',
    financeReviewRequired: false,
    lastActionAt: '2026-04-02T00:00:00Z'
  },
  {
    ID: '2',
    requestId: 'PR-00002',
    requesterName: 'Daniel Weber',
    department: 'Manufacturing',
    costCenter: 'CC-2104',
    vendorName: 'ABB',
    itemDescription: 'Robot spares',
    category: 'Industrial Equipment',
    quantity: 4,
    unitPrice: 2500,
    totalAmount: 10000,
    currency: 'EUR',
    justification: 'Critical spare kit',
    requestDate: '2026-04-01',
    neededByDate: '2026-04-02',
    status: 'Pending Approval',
    priority: 'Critical',
    financeReviewRequired: true,
    lastActionAt: '2026-04-10T00:00:00Z'
  }
];

describe('requestFilters', () => {
  it('filters by free-text search and overdue state', () => {
    const filtered = filterRequests(sampleRequests, {
      search: 'robot',
      status: 'All',
      department: 'All',
      priority: 'All',
      overdueOnly: true
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0].requestId).toBe('PR-00002');
  });

  it('sorts by numeric fields', () => {
    const sorted = sortRequests(sampleRequests, 'totalAmount', true);
    expect(sorted[0].requestId).toBe('PR-00002');
  });
});
