using { sap.procurement as db } from '../db/schema';

service ProcurementService @(path: '/procurement') {
  entity PurchaseRequests as projection on db.PurchaseRequests;
  entity AuditEntries as projection on db.AuditEntries;

  @readonly entity DashboardKPIs {
    key scope              : String(30);
    totalRequests          : Integer;
    pendingApprovals       : Integer;
    approvedThisMonth      : Integer;
    rejectedThisMonth      : Integer;
    overdueRequests        : Integer;
    averageCycleTimeDays   : Decimal(9, 2);
    highValueOpenRequests  : Integer;
  }

  @readonly entity StatusDistribution {
    key status             : String(30);
    count                  : Integer;
  }

  @readonly entity DepartmentDistribution {
    key department         : String(80);
    count                  : Integer;
  }

  @readonly entity MonthlyTrend {
    key month              : String(20);
    count                  : Integer;
    approvedCount          : Integer;
  }

  @readonly entity HighValueRequests {
    key ID                 : UUID;
    requestId              : String(20);
    requesterName          : String(120);
    department             : String(80);
    vendorName             : String(120);
    totalAmount            : Decimal(13, 2);
    currency               : String(3);
    status                 : String(30);
    priority               : String(20);
    neededByDate           : Date;
    financeReviewRequired  : Boolean;
  }

  action submitRequest(ID : UUID) returns PurchaseRequests;
  action approveRequest(ID : UUID, comment : String) returns PurchaseRequests;
  action rejectRequest(ID : UUID, reason : String) returns PurchaseRequests;
  action sendToFinance(ID : UUID, comment : String) returns PurchaseRequests;
  action completeRequest(ID : UUID, comment : String) returns PurchaseRequests;
}
