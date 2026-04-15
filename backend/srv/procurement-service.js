const cds = require('@sap/cds');

const {
  ACTIVE_APPROVAL_STATUSES,
  APPROVAL_THRESHOLD,
  FINAL_STATUSES,
  ROLES,
  STATUS,
  assertRole,
  buildNextRequestId,
  calculateCycleTimeDays,
  getActorContext,
  isHighValueRequest,
  isOverdueRequest,
  normalizeRequestPayload,
  validateRequestPayload
} = require('./lib/workflow');

const { SELECT, INSERT, UPDATE } = cds.ql;

module.exports = class ProcurementService extends cds.ApplicationService {
  async init() {
    const {
      PurchaseRequests,
      AuditEntries,
      DashboardKPIs,
      StatusDistribution,
      DepartmentDistribution,
      MonthlyTrend,
      HighValueRequests
    } = this.entities;

    this.before('CREATE', PurchaseRequests, async (req) => {
      assertRole(req, [ROLES.REQUESTER]);
      const normalized = normalizeRequestPayload(req.data);
      const validationErrors = validateRequestPayload(normalized);

      if (validationErrors.length) {
        req.reject(400, validationErrors.join(' '));
      }

      normalized.requestDate = normalized.requestDate || this.#toDateOnly(new Date());
      normalized.status = normalized.status || STATUS.DRAFT;
      normalized.lastActionAt = new Date().toISOString();
      normalized.financeReviewRequired = isHighValueRequest(normalized);
      normalized.rejectionReason = normalized.rejectionReason || null;
      normalized.requestId = normalized.requestId || (await this.#getNextRequestId());
      req.data = normalized;
    });

    this.before('UPDATE', PurchaseRequests, async (req) => {
      assertRole(req, [ROLES.REQUESTER]);
      const current = await this.#loadRequest(this.#extractRequestId(req));
      if (!current) {
        req.reject(404, 'Request not found.');
      }

      if (current.status !== STATUS.DRAFT && current.status !== STATUS.REJECTED) {
        req.reject(400, 'Only draft or rejected requests can be edited directly.');
      }

      const merged = normalizeRequestPayload({ ...current, ...req.data });
      const validationErrors = validateRequestPayload(merged);

      if (validationErrors.length) {
        req.reject(400, validationErrors.join(' '));
      }

      req.data.totalAmount = merged.totalAmount;
      req.data.financeReviewRequired = isHighValueRequest(merged);
      req.data.lastActionAt = new Date().toISOString();
    });

    this.after('CREATE', PurchaseRequests, async (data, req) => {
      const created = Array.isArray(data) ? data[0] : data;
      if (created?.ID) {
        await this.#writeAuditEntry(created.ID, {
          ...getActorContext(req),
          action: 'Created draft',
          previousStatus: null,
          newStatus: created.status,
          comment: 'Initial draft created.'
        });
      }
    });

    this.on('READ', PurchaseRequests, async (req, next) => {
      const result = await next();
      return this.#filterVisibleCollection(result, req);
    });

    this.on('READ', AuditEntries, async (req, next) => {
      const result = await next();
      const visibleRequests = await this.#loadVisibleRequests(req);
      const visibleRequestIds = new Set(visibleRequests.map((request) => request.ID));
      const records = Array.isArray(result) ? result : result ? [result] : [];
      const filtered = records.filter((entry) => visibleRequestIds.has(entry.request_ID || entry.request?.ID));
      return Array.isArray(result) ? filtered : filtered[0];
    });

    this.on('READ', DashboardKPIs, async (req) => {
      const requests = await this.#loadVisibleRequests(req);
      const scope = (req.headers?.['x-demo-user-role'] || ROLES.REQUESTER).toLowerCase();
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const completedOrApproved = requests.filter((request) =>
        [STATUS.APPROVED, STATUS.COMPLETED].includes(request.status)
      );
      const averageCycleTimeDays =
        completedOrApproved.length > 0
          ? Number(
              (
                completedOrApproved.reduce(
                  (sum, request) => sum + calculateCycleTimeDays(request),
                  0
                ) / completedOrApproved.length
              ).toFixed(2)
            )
          : 0;

      return [
        {
          scope,
          totalRequests: requests.length,
          pendingApprovals: requests.filter((request) => ACTIVE_APPROVAL_STATUSES.has(request.status)).length,
          approvedThisMonth: requests.filter(
            (request) =>
              [STATUS.APPROVED, STATUS.COMPLETED].includes(request.status) &&
              new Date(request.lastActionAt || request.updatedAt || request.createdAt) >= monthStart
          ).length,
          rejectedThisMonth: requests.filter(
            (request) =>
              request.status === STATUS.REJECTED &&
              new Date(request.lastActionAt || request.updatedAt || request.createdAt) >= monthStart
          ).length,
          overdueRequests: requests.filter((request) => isOverdueRequest(request)).length,
          averageCycleTimeDays,
          highValueOpenRequests: requests.filter(
            (request) => isHighValueRequest(request) && !FINAL_STATUSES.has(request.status)
          ).length
        }
      ];
    });

    this.on('READ', StatusDistribution, async (req) => {
      const requests = await this.#loadVisibleRequests(req);
      return this.#groupRecords(requests, 'status').map(([status, count]) => ({ status, count }));
    });

    this.on('READ', DepartmentDistribution, async (req) => {
      const requests = await this.#loadVisibleRequests(req);
      return this.#groupRecords(requests, 'department').map(([department, count]) => ({
        department,
        count
      }));
    });

    this.on('READ', MonthlyTrend, async (req) => {
      const requests = await this.#loadVisibleRequests(req);
      const monthMap = new Map();

      for (const request of requests) {
        const requestDate = new Date(request.requestDate || request.createdAt);
        const key = `${requestDate.getFullYear()}-${String(requestDate.getMonth() + 1).padStart(2, '0')}`;
        const entry = monthMap.get(key) || { month: key, count: 0, approvedCount: 0 };
        entry.count += 1;
        if ([STATUS.APPROVED, STATUS.COMPLETED].includes(request.status)) {
          entry.approvedCount += 1;
        }
        monthMap.set(key, entry);
      }

      return [...monthMap.values()].sort((left, right) => left.month.localeCompare(right.month));
    });

    this.on('READ', HighValueRequests, async (req) => {
      const requests = await this.#loadVisibleRequests(req);
      return requests
        .filter((request) => isHighValueRequest(request))
        .sort((left, right) => Number(right.totalAmount) - Number(left.totalAmount))
        .slice(0, 8)
        .map((request) => ({
          ID: request.ID,
          requestId: request.requestId,
          requesterName: request.requesterName,
          department: request.department,
          vendorName: request.vendorName,
          totalAmount: request.totalAmount,
          currency: request.currency,
          status: request.status,
          priority: request.priority,
          neededByDate: request.neededByDate,
          financeReviewRequired: request.financeReviewRequired
        }));
    });

    this.on('submitRequest', async (req) => {
      assertRole(req, [ROLES.REQUESTER]);
      return this.#changeStatus(req, {
        action: 'Submitted request',
        allowedFrom: [STATUS.DRAFT, STATUS.REJECTED],
        nextStatus: STATUS.SUBMITTED,
        comment: 'Request submitted for approval.'
      });
    });

    this.on('approveRequest', async (req) => {
      assertRole(req, [ROLES.APPROVER]);
      const current = await this.#loadRequest(req.data.ID);

      if (!current) {
        req.reject(404, 'Request not found.');
      }

      if (isHighValueRequest(current)) {
        req.reject(
          400,
          `Requests above ${APPROVAL_THRESHOLD} require finance review. Use Send to Finance instead.`
        );
      }

      return this.#changeStatus(req, {
        action: 'Approved request',
        allowedFrom: [STATUS.SUBMITTED, STATUS.PENDING_APPROVAL],
        nextStatus: STATUS.APPROVED,
        comment: req.data.comment || 'Approved by approver.'
      });
    });

    this.on('rejectRequest', async (req) => {
      assertRole(req, [ROLES.APPROVER, ROLES.FINANCE]);
      if (!req.data.reason) {
        req.reject(400, 'Rejection reason is required.');
      }

      return this.#changeStatus(req, {
        action: 'Rejected request',
        allowedFrom: [STATUS.DRAFT, STATUS.SUBMITTED, STATUS.PENDING_APPROVAL, STATUS.SENT_TO_FINANCE],
        nextStatus: STATUS.REJECTED,
        comment: req.data.reason,
        additionalPatch: {
          rejectionReason: req.data.reason
        }
      });
    });

    this.on('sendToFinance', async (req) => {
      assertRole(req, [ROLES.APPROVER]);
      const current = await this.#loadRequest(req.data.ID);

      if (!current) {
        req.reject(404, 'Request not found.');
      }

      if (!isHighValueRequest(current)) {
        req.reject(
          400,
          `Only requests above ${APPROVAL_THRESHOLD} can be forwarded to finance in this demo flow.`
        );
      }

      return this.#changeStatus(req, {
        action: 'Sent to finance',
        allowedFrom: [STATUS.SUBMITTED, STATUS.PENDING_APPROVAL, STATUS.APPROVED],
        nextStatus: STATUS.SENT_TO_FINANCE,
        comment: req.data.comment || 'Forwarded to finance for final review.',
        additionalPatch: {
          financeReviewRequired: true
        }
      });
    });

    this.on('completeRequest', async (req) => {
      assertRole(req, [ROLES.FINANCE]);
      return this.#changeStatus(req, {
        action: 'Completed request',
        allowedFrom: [STATUS.SENT_TO_FINANCE],
        nextStatus: STATUS.COMPLETED,
        comment: req.data.comment || 'Finance review completed.'
      });
    });

    return super.init();
  }

  async #changeStatus(req, { action, allowedFrom, nextStatus, comment, additionalPatch = {} }) {
    const current = await this.#loadRequest(this.#extractRequestId(req));

    if (!current) {
      req.reject(404, 'Request not found.');
    }

    if (!allowedFrom.includes(current.status)) {
      req.reject(400, `Action not allowed from status ${current.status}.`);
    }

    const patch = {
      status: nextStatus,
      rejectionReason: nextStatus === STATUS.REJECTED ? additionalPatch.rejectionReason : null,
      lastActionAt: new Date().toISOString(),
      ...additionalPatch
    };

    await UPDATE.entity('sap.procurement.PurchaseRequests').set(patch).where({ ID: current.ID });
    await this.#writeAuditEntry(current.ID, {
      ...getActorContext(req),
      action,
      previousStatus: current.status,
      newStatus: nextStatus,
      comment
    });

    return this.#loadRequest(current.ID);
  }

  #extractRequestId(req) {
    return req.data?.ID || req.params?.[0]?.ID || req.subject?.ref?.[0]?.where?.[2]?.val || null;
  }

  async #getNextRequestId() {
    const requests = await SELECT.from('sap.procurement.PurchaseRequests').columns('requestId');
    const nextNumericId =
      requests.reduce((maxValue, request) => {
        const match = /PR-(\d+)/.exec(request.requestId || '');
        return match ? Math.max(maxValue, Number(match[1])) : maxValue;
      }, 0) + 1;

    return buildNextRequestId(nextNumericId);
  }

  async #loadRequest(ID) {
    if (!ID) {
      return null;
    }

    return SELECT.one
      .from('sap.procurement.PurchaseRequests')
      .where({ ID });
  }

  async #loadVisibleRequests(req) {
    const role = req.headers?.['x-demo-user-role'] || ROLES.REQUESTER;
    const actorName = req.headers?.['x-demo-user-name'];
    const requests = await SELECT.from('sap.procurement.PurchaseRequests');

    if (role === ROLES.REQUESTER && actorName) {
      return requests.filter((request) => request.requesterName === actorName);
    }

    if (role === ROLES.APPROVER) {
      return requests.filter((request) =>
        [STATUS.SUBMITTED, STATUS.PENDING_APPROVAL, STATUS.APPROVED, STATUS.REJECTED, STATUS.SENT_TO_FINANCE].includes(
          request.status
        )
      );
    }

    if (role === ROLES.FINANCE) {
      return requests.filter((request) =>
        [STATUS.SENT_TO_FINANCE, STATUS.COMPLETED, STATUS.REJECTED, STATUS.APPROVED].includes(request.status)
      );
    }

    return requests;
  }

  #filterVisibleCollection(result, req) {
    const role = req.headers?.['x-demo-user-role'] || ROLES.REQUESTER;
    const actorName = req.headers?.['x-demo-user-name'];
    const records = Array.isArray(result) ? result : result ? [result] : [];
    let filtered = records;

    if (role === ROLES.REQUESTER && actorName) {
      filtered = records.filter((record) => record.requesterName === actorName);
    } else if (role === ROLES.APPROVER) {
      filtered = records.filter((record) =>
        [STATUS.SUBMITTED, STATUS.PENDING_APPROVAL, STATUS.APPROVED, STATUS.REJECTED, STATUS.SENT_TO_FINANCE].includes(
          record.status
        )
      );
    } else if (role === ROLES.FINANCE) {
      filtered = records.filter((record) =>
        [STATUS.SENT_TO_FINANCE, STATUS.COMPLETED, STATUS.REJECTED, STATUS.APPROVED].includes(record.status)
      );
    }

    return Array.isArray(result) ? filtered : filtered[0];
  }

  async #writeAuditEntry(requestId, payload) {
    await INSERT.into('sap.procurement.AuditEntries').entries({
      request_ID: requestId,
      actorName: payload.actorName,
      actorRole: payload.actorRole,
      action: payload.action,
      previousStatus: payload.previousStatus,
      newStatus: payload.newStatus,
      comment: payload.comment || null,
      createdAt: new Date().toISOString()
    });
  }

  #groupRecords(records, fieldName) {
    const grouped = new Map();
    for (const record of records) {
      const key = record[fieldName] || 'Unassigned';
      grouped.set(key, (grouped.get(key) || 0) + 1);
    }

    return [...grouped.entries()].sort((left, right) => right[1] - left[1]);
  }

  #toDateOnly(date) {
    return date.toISOString().slice(0, 10);
  }
};
