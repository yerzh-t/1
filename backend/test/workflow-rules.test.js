const test = require('node:test');
const assert = require('node:assert/strict');

const {
  APPROVAL_THRESHOLD,
  STATUS,
  buildNextRequestId,
  calculateTotalAmount,
  isHighValueRequest,
  isOverdueRequest,
  normalizeRequestPayload,
  validateRequestPayload
} = require('../srv/lib/workflow');

test('calculateTotalAmount multiplies quantity and unit price with two decimals', () => {
  assert.equal(calculateTotalAmount(3, 199.995), 599.99);
});

test('buildNextRequestId pads numeric sequence', () => {
  assert.equal(buildNextRequestId(12), 'PR-00012');
});

test('isHighValueRequest respects approval threshold', () => {
  assert.equal(isHighValueRequest({ totalAmount: APPROVAL_THRESHOLD }), true);
  assert.equal(isHighValueRequest({ totalAmount: APPROVAL_THRESHOLD - 0.01 }), false);
});

test('isOverdueRequest only flags stale approval states', () => {
  assert.equal(
    isOverdueRequest({
      status: STATUS.SUBMITTED,
      neededByDate: '2026-01-10'
    }, new Date('2026-02-01T00:00:00Z')),
    true
  );

  assert.equal(
    isOverdueRequest({
      status: STATUS.COMPLETED,
      neededByDate: '2026-01-10'
    }, new Date('2026-02-01T00:00:00Z')),
    false
  );
});

test('normalizeRequestPayload trims strings and recalculates totals', () => {
  const normalized = normalizeRequestPayload({
    requesterName: '  Elena Fischer ',
    quantity: 4,
    unitPrice: 120.5
  });

  assert.equal(normalized.requesterName, 'Elena Fischer');
  assert.equal(normalized.totalAmount, 482);
  assert.equal(normalized.currency, 'EUR');
});

test('validateRequestPayload returns field-level validation messages', () => {
  const errors = validateRequestPayload({
    requesterName: 'A',
    department: '',
    costCenter: 'CC-100',
    vendorName: 'Vendor',
    itemDescription: 'Item',
    category: 'IT',
    quantity: 0,
    unitPrice: -10,
    currency: 'EURO',
    justification: '',
    neededByDate: 'not-a-date',
    priority: 'Urgent'
  });

  assert.ok(errors.some((message) => message.includes('department is required')));
  assert.ok(errors.some((message) => message.includes('Quantity must be greater than zero')));
  assert.ok(errors.some((message) => message.includes('Unit price must be greater than zero')));
  assert.ok(errors.some((message) => message.includes('Currency must be a 3-letter code')));
  assert.ok(errors.some((message) => message.includes('Needed-by date is invalid')));
  assert.ok(errors.some((message) => message.includes('Priority must be one of')));
});
