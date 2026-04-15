import { ArrowDown, ArrowUp } from 'lucide-react';
import { formatCurrency, formatDate, isOverdue } from '../lib/formatters';
import type { PurchaseRequest } from '../types';
import { StatusBadge } from './StatusBadge';

interface RequestsTableProps {
  requests: PurchaseRequest[];
  onSelectRequest: (request: PurchaseRequest) => void;
  sortKey: keyof PurchaseRequest;
  descending: boolean;
  onChangeSort: (key: keyof PurchaseRequest) => void;
}

const columns: Array<{ key: keyof PurchaseRequest; label: string }> = [
  { key: 'requestId', label: 'Request ID' },
  { key: 'requesterName', label: 'Requester' },
  { key: 'department', label: 'Department' },
  { key: 'vendorName', label: 'Vendor' },
  { key: 'totalAmount', label: 'Amount' },
  { key: 'status', label: 'Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'neededByDate', label: 'Needed By' }
];

export function RequestsTable({
  requests,
  onSelectRequest,
  sortKey,
  descending,
  onChangeSort
}: RequestsTableProps) {
  return (
    <div className="table-shell">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>
                <button type="button" className="sort-button" onClick={() => onChangeSort(column.key)}>
                  <span>{column.label}</span>
                  {sortKey === column.key ? (
                    descending ? <ArrowDown size={14} /> : <ArrowUp size={14} />
                  ) : null}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => {
            const overdue = isOverdue(request);
            return (
              <tr
                key={request.ID}
                className={overdue ? 'row-overdue' : ''}
                onClick={() => onSelectRequest(request)}
              >
                <td>
                  <div className="row-primary">
                    <strong>{request.requestId}</strong>
                    {overdue ? <span className="overdue-chip">Overdue</span> : null}
                  </div>
                  <span className="row-secondary">{request.itemDescription}</span>
                </td>
                <td>{request.requesterName}</td>
                <td>{request.department}</td>
                <td>{request.vendorName}</td>
                <td>{formatCurrency(request.totalAmount, request.currency)}</td>
                <td>
                  <StatusBadge value={request.status} />
                </td>
                <td>
                  <StatusBadge value={request.priority} variant="priority" />
                </td>
                <td>{formatDate(request.neededByDate)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
