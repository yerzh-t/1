import { useEffect, useState } from 'react';
import { CheckCircle2, CircleX, Landmark, Pencil, Send } from 'lucide-react';
import { formatCurrency, formatDate, formatDateTime, isOverdue } from '../lib/formatters';
import type { DemoRole, PurchaseRequest } from '../types';
import { StatusBadge } from './StatusBadge';

interface RequestDrawerProps {
  request: PurchaseRequest | null;
  currentRole: DemoRole;
  busyAction?: string | null;
  onClose: () => void;
  onEdit: (request: PurchaseRequest) => void;
  onSubmit: (request: PurchaseRequest) => void;
  onApprove: (request: PurchaseRequest, comment: string) => void;
  onReject: (request: PurchaseRequest, reason: string) => void;
  onSendToFinance: (request: PurchaseRequest, comment: string) => void;
  onComplete: (request: PurchaseRequest, comment: string) => void;
}

export function RequestDrawer(props: RequestDrawerProps) {
  const [decisionComment, setDecisionComment] = useState('');

  useEffect(() => {
    setDecisionComment('');
  }, [props.request?.ID]);

  if (!props.request) {
    return null;
  }

  const request = props.request;
  const overdue = isOverdue(request);
  const canEdit = props.currentRole === 'Requester' && ['Draft', 'Rejected'].includes(request.status);
  const canSubmit = props.currentRole === 'Requester' && ['Draft', 'Rejected'].includes(request.status);
  const canApprove =
    props.currentRole === 'Approver' && ['Submitted', 'Pending Approval'].includes(request.status) && !request.financeReviewRequired;
  const canReject =
    ['Approver', 'Finance'].includes(props.currentRole) &&
    ['Draft', 'Submitted', 'Pending Approval', 'Sent to Finance'].includes(request.status);
  const canSendToFinance =
    props.currentRole === 'Approver' &&
    request.financeReviewRequired &&
    ['Submitted', 'Pending Approval', 'Approved'].includes(request.status);
  const canComplete = props.currentRole === 'Finance' && request.status === 'Sent to Finance';

  const runWithComment = (callback: (comment: string) => void, fallbackMessage: string) => {
    callback(decisionComment.trim() || fallbackMessage);
    setDecisionComment('');
  };

  return (
    <div className="drawer-backdrop" role="presentation" onClick={props.onClose}>
      <aside className="drawer-panel" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <p className="eyebrow">{request.requestId}</p>
            <h3>{request.itemDescription}</h3>
          </div>
          <button type="button" className="text-button" onClick={props.onClose}>
            Close
          </button>
        </div>

        <div className="drawer-badges">
          <StatusBadge value={request.status} />
          <StatusBadge value={request.priority} variant="priority" />
          {overdue ? <span className="badge badge-red">Overdue</span> : null}
        </div>

        <div className="details-grid">
          <Detail label="Requester" value={request.requesterName} />
          <Detail label="Department" value={request.department} />
          <Detail label="Cost Center" value={request.costCenter} />
          <Detail label="Vendor" value={request.vendorName} />
          <Detail label="Category" value={request.category} />
          <Detail label="Request Date" value={formatDate(request.requestDate)} />
          <Detail label="Needed By" value={formatDate(request.neededByDate)} />
          <Detail label="Last Action" value={formatDateTime(request.lastActionAt)} />
          <Detail label="Quantity" value={String(request.quantity)} />
          <Detail label="Unit Price" value={formatCurrency(request.unitPrice, request.currency)} />
          <Detail label="Total Amount" value={formatCurrency(request.totalAmount, request.currency)} />
          <Detail
            label="Finance Review"
            value={request.financeReviewRequired ? 'Required' : 'Not required'}
          />
        </div>

        <div className="text-block">
          <h4>Business Justification</h4>
          <p>{request.justification}</p>
        </div>

        {request.rejectionReason ? (
          <div className="callout callout-critical">
            <h4>Rejection Reason</h4>
            <p>{request.rejectionReason}</p>
          </div>
        ) : null}

        <div className="text-block">
          <h4>Decision Comment</h4>
          <textarea
            rows={4}
            placeholder="Optional comment for approval, finance routing, or completion."
            value={decisionComment}
            onChange={(event) => setDecisionComment(event.target.value)}
          />
        </div>

        <div className="drawer-actions">
          {canEdit ? (
            <button type="button" className="secondary-button" onClick={() => props.onEdit(request)}>
              <Pencil size={16} />
              <span>Edit</span>
            </button>
          ) : null}

          {canSubmit ? (
            <button type="button" className="primary-button" onClick={() => props.onSubmit(request)}>
              <Send size={16} />
              <span>{props.busyAction === 'submit' ? 'Submitting...' : 'Submit'}</span>
            </button>
          ) : null}

          {canApprove ? (
            <button
              type="button"
              className="primary-button success"
              onClick={() => runWithComment((comment) => props.onApprove(request, comment), 'Approved by approver.')}
            >
              <CheckCircle2 size={16} />
              <span>{props.busyAction === 'approve' ? 'Approving...' : 'Approve'}</span>
            </button>
          ) : null}

          {canSendToFinance ? (
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                runWithComment(
                  (comment) => props.onSendToFinance(request, comment),
                  'Forwarded to finance for review.'
                )
              }
            >
              <Landmark size={16} />
              <span>{props.busyAction === 'finance' ? 'Forwarding...' : 'Send to Finance'}</span>
            </button>
          ) : null}

          {canComplete ? (
            <button
              type="button"
              className="primary-button"
              onClick={() =>
                runWithComment((comment) => props.onComplete(request, comment), 'Finance review completed.')
              }
            >
              <CheckCircle2 size={16} />
              <span>{props.busyAction === 'complete' ? 'Completing...' : 'Complete'}</span>
            </button>
          ) : null}

          {canReject ? (
            <button
              type="button"
              className="danger-button"
              onClick={() =>
                runWithComment((comment) => props.onReject(request, comment), 'Rejected after review.')
              }
            >
              <CircleX size={16} />
              <span>{props.busyAction === 'reject' ? 'Rejecting...' : 'Reject'}</span>
            </button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
