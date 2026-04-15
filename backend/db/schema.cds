using { cuid, managed } from '@sap/cds/common';

namespace sap.procurement;

entity PurchaseRequests : cuid, managed {
  requestId              : String(20);
  requesterName          : String(120);
  department             : String(80);
  costCenter             : String(20);
  vendorName             : String(120);
  itemDescription        : String(255);
  category               : String(80);
  quantity               : Decimal(13, 2);
  unitPrice              : Decimal(13, 2);
  totalAmount            : Decimal(13, 2);
  currency               : String(3);
  justification          : LargeString;
  requestDate            : Date;
  neededByDate           : Date;
  status                 : String(30);
  priority               : String(20);
  rejectionReason        : LargeString;
  financeReviewRequired  : Boolean default false;
  lastActionAt           : Timestamp;
  auditTrail             : Composition of many AuditEntries on auditTrail.request = $self;
}

entity AuditEntries : cuid {
  request         : Association to PurchaseRequests not null;
  actorName       : String(120);
  actorRole       : String(30);
  action          : String(60);
  previousStatus  : String(30);
  newStatus       : String(30);
  comment         : LargeString;
  createdAt       : Timestamp;
}
