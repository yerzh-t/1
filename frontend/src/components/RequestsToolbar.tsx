import { Search } from 'lucide-react';
import type { RequestFilters } from '../types';

interface RequestsToolbarProps {
  filters: RequestFilters;
  departments: string[];
  statuses: string[];
  priorities: string[];
  onChangeFilters: (nextFilters: RequestFilters) => void;
  onCreate: () => void;
  canCreate: boolean;
}

export function RequestsToolbar({
  filters,
  departments,
  statuses,
  priorities,
  onChangeFilters,
  onCreate,
  canCreate
}: RequestsToolbarProps) {
  return (
    <div className="toolbar-grid">
      <label className="search-field">
        <Search size={16} />
        <input
          value={filters.search}
          onChange={(event) => onChangeFilters({ ...filters, search: event.target.value })}
          placeholder="Search request ID, requester, vendor, item"
        />
      </label>

      <select
        value={filters.status}
        onChange={(event) => onChangeFilters({ ...filters, status: event.target.value })}
      >
        <option>All</option>
        {statuses.map((status) => (
          <option key={status}>{status}</option>
        ))}
      </select>

      <select
        value={filters.department}
        onChange={(event) => onChangeFilters({ ...filters, department: event.target.value })}
      >
        <option>All</option>
        {departments.map((department) => (
          <option key={department}>{department}</option>
        ))}
      </select>

      <select
        value={filters.priority}
        onChange={(event) => onChangeFilters({ ...filters, priority: event.target.value })}
      >
        <option>All</option>
        {priorities.map((priority) => (
          <option key={priority}>{priority}</option>
        ))}
      </select>

      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={filters.overdueOnly}
          onChange={(event) => onChangeFilters({ ...filters, overdueOnly: event.target.checked })}
        />
        <span>Overdue only</span>
      </label>

      {canCreate ? (
        <button type="button" className="primary-button" onClick={onCreate}>
          Create Request
        </button>
      ) : (
        <div className="toolbar-note">Approvers and finance operate on submitted requests only.</div>
      )}
    </div>
  );
}
