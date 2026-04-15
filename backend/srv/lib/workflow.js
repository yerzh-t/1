const STATUS = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  PENDING_APPROVAL: 'Pending Approval',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  SENT_TO_FINANCE: 'Sent to Finance',
  COMPLETED: 'Completed'
};

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const ROLES = {
  REQUESTER: 'Requester',
  APPROVER: 'Approver',
  FINANCE: 'Finance'
};

const FINAL_STATUSES = new Set([STATUS.APPROVED, STATUS.REJECTED, STATUS.COMPLETED]);
const ACTIVE_APPROVAL_STATUSES = new Set([STATUS.SUBMITTED, STATUS.PENDING_APPROVAL, STATUS.SENT_TO_FINANCE]);
const APPROVAL_THRESHOLD = Number(process.env.APPROVAL_THRESHOLD || 7500);

function calculateTotalAmount(quantity, unitPrice) {
  const safeQuantity = Number(quantity || 0);
  const safeUnitPrice = Number(unitPrice || 0);
  return Number((safeQuantity * safeUnitPrice).toFixed(2));
}

function sanitizeString(value) {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeRequestPayload(data = {}) {
  const normalized = { ...data };

  const stringFields = [
    'requestId',
    'requesterName',
    'department',
    'costCenter',
    'vendorName',
    'itemDescription',
    'category',
    'currency',
    'justification',
    'status',
    'priority',
    'rejectionReason'
  ];

  for (const field of stringFields) {
    if (field in normalized) {
      normalized[field] = sanitizeString(normalized[field]);
    }
  }

  const quantity = normalized.quantity;
  const unitPrice = normalized.unitPrice;

  if (quantity !== undefined || unitPrice !== undefined) {
    normalized.totalAmount = calculateTotalAmount(quantity, unitPrice);
  }

  if (!normalized.currency) {
    normalized.currency = 'EUR';
  }

  return normalized;
}

function validateRequestPayload(data = {}, options = {}) {
  const errors = [];
  const requiredFields = [
    'requesterName',
    'department',
    'costCenter',
    'vendorName',
    'itemDescription',
    'category',
    'quantity',
    'unitPrice',
    'currency',
    'justification',
    'neededByDate',
    'priority'
  ];

  for (const field of requiredFields) {
    if (options.partial && !(field in data)) {
      continue;
    }

    const value = data[field];
    if (value === undefined || value === null || value === '') {
      errors.push(`${field} is required.`);
    }
  }

  if ('quantity' in data && Number(data.quantity) <= 0) {
    errors.push('Quantity must be greater than zero.');
  }

  if ('unitPrice' in data && Number(data.unitPrice) <= 0) {
    errors.push('Unit price must be greater than zero.');
  }

  if ('priority' in data && data.priority && !PRIORITIES.includes(data.priority)) {
    errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}.`);
  }

  if ('currency' in data && data.currency && String(data.currency).length !== 3) {
    errors.push('Currency must be a 3-letter code.');
  }

  if ('neededByDate' in data && data.neededByDate) {
    const neededByDate = new Date(data.neededByDate);
    if (Number.isNaN(neededByDate.getTime())) {
      errors.push('Needed-by date is invalid.');
    }
  }

  return errors;
}

function buildNextRequestId(sequenceNumber) {
  return `PR-${String(sequenceNumber).padStart(5, '0')}`;
}

function getActorContext(req) {
  return {
    actorName: req.headers?.['x-demo-user-name'] || 'Demo User',
    actorRole: req.headers?.['x-demo-user-role'] || ROLES.REQUESTER
  };
}

function assertRole(req, allowedRoles) {
  const { actorRole } = getActorContext(req);
  if (!allowedRoles.includes(actorRole)) {
    req.reject(403, `Action requires one of these roles: ${allowedRoles.join(', ')}.`);
  }
}

function isHighValueRequest(request) {
  return Number(request.totalAmount || 0) >= APPROVAL_THRESHOLD;
}

function isPendingStatus(status) {
  return status === STATUS.SUBMITTED || status === STATUS.PENDING_APPROVAL;
}

function isOverdueRequest(request, now = new Date()) {
  const staleStatuses = new Set([
    STATUS.SUBMITTED,
    STATUS.PENDING_APPROVAL,
    STATUS.SENT_TO_FINANCE
  ]);

  if (!staleStatuses.has(request.status)) {
    return false;
  }

  if (!request.neededByDate) {
    return false;
  }

  return new Date(request.neededByDate) < now;
}

function calculateCycleTimeDays(request, referenceDate = new Date()) {
  if (!request.requestDate) {
    return 0;
  }

  const start = new Date(request.requestDate);
  const end = request.lastActionAt ? new Date(request.lastActionAt) : referenceDate;
  const diffMs = end.getTime() - start.getTime();

  if (Number.isNaN(diffMs) || diffMs < 0) {
    return 0;
  }

  return Number((diffMs / (1000 * 60 * 60 * 24)).toFixed(2));
}

module.exports = {
  ACTIVE_APPROVAL_STATUSES,
  APPROVAL_THRESHOLD,
  FINAL_STATUSES,
  PRIORITIES,
  ROLES,
  STATUS,
  assertRole,
  buildNextRequestId,
  calculateCycleTimeDays,
  calculateTotalAmount,
  getActorContext,
  isHighValueRequest,
  isOverdueRequest,
  isPendingStatus,
  normalizeRequestPayload,
  validateRequestPayload
};
