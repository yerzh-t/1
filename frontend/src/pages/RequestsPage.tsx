import { useEffect, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { RequestDrawer } from '../components/RequestDrawer';
import { RequestFormModal } from '../components/RequestFormModal';
import { RequestsTable } from '../components/RequestsTable';
import { RequestsToolbar } from '../components/RequestsToolbar';
import { SectionCard } from '../components/SectionCard';
import { createRequest, getRequests, invokeAction, updateRequest } from '../lib/api';
import { filterRequests, sortRequests } from '../lib/requestFilters';
import type { DemoRole, PurchaseRequest, RequestFilters, RequestFormValues } from '../types';

interface RequestsPageProps {
  currentUser: {
    name: string;
    role: DemoRole;
  };
  refreshKey: number;
  onDataChanged: () => void;
}

const defaultFilters: RequestFilters = {
  search: '',
  status: 'All',
  department: 'All',
  priority: 'All',
  overdueOnly: false
};

export function RequestsPage({ currentUser, refreshKey, onDataChanged }: RequestsPageProps) {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<PurchaseRequest | null>(null);
  const [filters, setFilters] = useState<RequestFilters>(defaultFilters);
  const [sortKey, setSortKey] = useState<keyof PurchaseRequest>('lastActionAt');
  const [descending, setDescending] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [requestBeingEdited, setRequestBeingEdited] = useState<PurchaseRequest | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    void loadRequests();
  }, [currentUser, refreshKey]);

  async function loadRequests() {
    setLoading(true);
    setErrorMessage('');

    try {
      const data = await getRequests(currentUser);
      setRequests(data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  }

  const filteredRequests = sortRequests(filterRequests(requests, filters), sortKey, descending);
  const departments = [...new Set(requests.map((request) => request.department))].sort();
  const statuses = [...new Set(requests.map((request) => request.status))].sort();
  const priorities = [...new Set(requests.map((request) => request.priority))].sort();

  const openCreateModal = () => {
    setFormMode('create');
    setRequestBeingEdited(null);
    setFormOpen(true);
  };

  const openEditModal = (request: PurchaseRequest) => {
    setFormMode('edit');
    setRequestBeingEdited(request);
    setFormOpen(true);
  };

  const handleSave = async (values: RequestFormValues) => {
    setSavingForm(true);
    setErrorMessage('');

    try {
      if (formMode === 'create') {
        await createRequest(currentUser, values);
        setNotice('Draft created successfully.');
      } else if (requestBeingEdited) {
        await updateRequest(currentUser, requestBeingEdited.ID, values);
        setNotice(`Updated ${requestBeingEdited.requestId}.`);
      }

      setFormOpen(false);
      await loadRequests();
      onDataChanged();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to save request.');
    } finally {
      setSavingForm(false);
    }
  };

  const runAction = async (
    actionName: 'submitRequest' | 'approveRequest' | 'rejectRequest' | 'sendToFinance' | 'completeRequest',
    request: PurchaseRequest,
    payload: Record<string, string> = {},
    busyLabel: string
  ) => {
    setBusyAction(busyLabel);
    setErrorMessage('');

    try {
      await invokeAction(currentUser, actionName, request.ID, payload);
      setNotice(`${request.requestId} updated successfully.`);
      await loadRequests();
      onDataChanged();
      setSelectedRequest(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update request.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Operational Workspace</p>
          <h3>Request management</h3>
        </div>
        <p className="page-copy">
          Create, refine, approve, reject, or route requests to finance using the current role context.
        </p>
      </div>

      {notice ? <div className="inline-notice">{notice}</div> : null}
      {errorMessage ? <div className="inline-error">{errorMessage}</div> : null}

      <SectionCard title="Request Register" subtitle="Search, sort, and act on procurement requests">
        <RequestsToolbar
          filters={filters}
          departments={departments}
          statuses={statuses}
          priorities={priorities}
          onChangeFilters={setFilters}
          onCreate={openCreateModal}
          canCreate={currentUser.role === 'Requester'}
        />

        {loading ? (
          <LoadingState message="Loading procurement requests..." />
        ) : filteredRequests.length ? (
          <RequestsTable
            requests={filteredRequests}
            onSelectRequest={setSelectedRequest}
            sortKey={sortKey}
            descending={descending}
            onChangeSort={(key) => {
              if (key === sortKey) {
                setDescending((previous) => !previous);
                return;
              }

              setSortKey(key);
              setDescending(key === 'lastActionAt' || key === 'totalAmount');
            }}
          />
        ) : (
          <EmptyState
            title="No matching requests"
            description="Adjust the filters or create a new request draft to populate the register."
          />
        )}
      </SectionCard>

      <RequestDrawer
        request={selectedRequest}
        currentRole={currentUser.role}
        busyAction={busyAction}
        onClose={() => setSelectedRequest(null)}
        onEdit={openEditModal}
        onSubmit={(request) => runAction('submitRequest', request, {}, 'submit')}
        onApprove={(request, comment) => runAction('approveRequest', request, { comment }, 'approve')}
        onReject={(request, reason) => runAction('rejectRequest', request, { reason }, 'reject')}
        onSendToFinance={(request, comment) => runAction('sendToFinance', request, { comment }, 'finance')}
        onComplete={(request, comment) => runAction('completeRequest', request, { comment }, 'complete')}
      />

      <RequestFormModal
        open={formOpen}
        mode={formMode}
        request={requestBeingEdited}
        defaultRequesterName={currentUser.name}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        saving={savingForm}
      />
    </div>
  );
}
