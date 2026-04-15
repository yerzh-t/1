import type { PurchaseRequest, RequestFilters } from '../types';
import { isOverdue } from './formatters';

export function filterRequests(requests: PurchaseRequest[], filters: RequestFilters) {
  const searchTerm = filters.search.trim().toLowerCase();

  return requests.filter((request) => {
    const matchesSearch =
      searchTerm.length === 0 ||
      [
        request.requestId,
        request.requesterName,
        request.department,
        request.vendorName,
        request.itemDescription,
        request.category
      ]
        .join(' ')
        .toLowerCase()
        .includes(searchTerm);

    const matchesStatus = !filters.status || filters.status === 'All' || request.status === filters.status;
    const matchesDepartment =
      !filters.department || filters.department === 'All' || request.department === filters.department;
    const matchesPriority = !filters.priority || filters.priority === 'All' || request.priority === filters.priority;
    const matchesOverdue = !filters.overdueOnly || isOverdue(request);

    return matchesSearch && matchesStatus && matchesDepartment && matchesPriority && matchesOverdue;
  });
}

export function sortRequests(requests: PurchaseRequest[], sortKey: keyof PurchaseRequest, descending = false) {
  return [...requests].sort((left, right) => {
    const leftValue = left[sortKey];
    const rightValue = right[sortKey];

    if (leftValue === rightValue) {
      return 0;
    }

    if (leftValue === undefined || leftValue === null) {
      return 1;
    }

    if (rightValue === undefined || rightValue === null) {
      return -1;
    }

    const modifier = descending ? -1 : 1;
    return leftValue > rightValue ? modifier : -modifier;
  });
}
