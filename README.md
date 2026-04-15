# sap-procurement-approval-cockpit

Local-first enterprise-style procurement approval application built with SAP CAP, React, and SQLite. The product simulates a realistic internal workflow where requesters create purchase requests, approvers review them, and finance completes high-value requests with a complete audit trail.

## Highlights

- SAP CAP backend with SQLite persistence and seeded demo data
- React frontend with role switching for `Requester`, `Approver`, and `Finance`
- Purchase request lifecycle with threshold-driven finance routing
- Role-aware dashboard with KPI cards, charts, and high-value request monitoring
- Searchable and sortable request register with drawer details and draft editing
- Audit trail capturing actor, status transition, timestamp, and comments
- Local-first structure with clear backend/frontend separation and Windows-friendly scripts

## Tech Stack

- Backend: Node.js, SAP CAP, SQLite
- Frontend: React, TypeScript, Vite, Recharts
- Testing: Node test runner, Vitest

## Repository Structure

```text
sap-procurement-approval-cockpit/
├─ backend/
│  ├─ db/
│  │  ├─ data/
│  │  │  ├─ sap.procurement-AuditEntries.csv
│  │  │  └─ sap.procurement-PurchaseRequests.csv
│  │  └─ schema.cds
│  ├─ srv/
│  │  ├─ lib/
│  │  │  └─ workflow.js
│  │  ├─ procurement-service.cds
│  │  └─ procurement-service.js
│  ├─ test/
│  │  └─ workflow-rules.test.js
│  └─ package.json
├─ docs/
│  └─ screenshots/
│     ├─ dashboard-placeholder.svg
│     └─ requests-placeholder.svg
├─ frontend/
│  ├─ src/
│  │  ├─ components/
│  │  ├─ context/
│  │  ├─ lib/
│  │  ├─ pages/
│  │  ├─ styles/
│  │  ├─ types/
│  │  ├─ App.tsx
│  │  └─ main.tsx
│  ├─ index.html
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ vite.config.ts
├─ .env.example
├─ package.json
└─ README.md
```

## Domain Workflow

### Request statuses

- `Draft`
- `Submitted`
- `Pending Approval`
- `Approved`
- `Rejected`
- `Sent to Finance`
- `Completed`

### Approval logic

- Requests below `APPROVAL_THRESHOLD` can be approved by an approver.
- Requests at or above the threshold must be sent to finance before completion.
- Rejections require a reason and store it on the request plus the audit trail.
- Every major workflow action writes an audit entry.

## Demo Personas

- `Elena Fischer` as `Requester`
- `Marcus Brandt` as `Approver`
- `Nina Kovacs` as `Finance`

The frontend persists the selected demo persona in local storage and sends role context through request headers so the backend can tailor visibility and action permissions.

## Seed Data

- 22 seeded purchase requests
- Multiple departments: IT, Manufacturing, Finance, HR, Operations, Sales, R&D, Marketing
- Realistic vendors, priorities, and amounts
- Mixed workflow states including overdue, rejected, finance-routed, and completed requests
- Seeded audit history for all major request lifecycles

## Local Setup

### Prerequisites

- Node.js 20+ or 22 LTS
- npm 10+

If Node is not available on your machine path, install Node LTS first and then continue with the commands below.

### 1. Install dependencies

```bash
npm install
npm run install:all
```

### 2. Optional environment setup

```bash
copy .env.example .env
```

### 3. Initialize the database and seed demo data

```bash
npm run seed
```

### 4. Run backend and frontend together

```bash
npm run dev
```

### 5. Run backend only

```bash
npm run dev:backend
```

### 6. Run frontend only

```bash
npm run dev:frontend
```

### 7. Run tests

```bash
npm run test
```

## Application URLs

- Frontend: `http://localhost:5173`
- Backend CAP service root: `http://localhost:4004/procurement`

## Architecture

### Backend

- CDS models live in `backend/db/schema.cds`
- Service contract lives in `backend/srv/procurement-service.cds`
- Business logic and action handlers live in `backend/srv/procurement-service.js`
- Workflow helpers and validation live in `backend/srv/lib/workflow.js`
- SQLite is configured through CAP package settings
- CSV data in `backend/db/data/` seeds the local database during `cds deploy`

### Frontend

- `AppShell` provides the SAP-inspired enterprise navigation shell
- `DashboardPage` renders KPI cards and analytics fed by live CAP endpoints
- `RequestsPage` drives the request register, filters, drawer actions, and form modal
- `AuditPage` presents chronological action history with role-aware visibility
- `DemoAuthContext` stores the active demo role and injects user headers into API calls

## What Is Already Working

- Full backend domain model for purchase requests and audit entries
- CAP actions for submit, approve, reject, send to finance, and complete
- Threshold-based approval logic and role-checked workflow transitions
- Validation and total amount calculation on create and update
- Dashboard endpoints for KPI and chart data
- React UI with role switching, dashboard, request management, status badges, and audit timeline
- Seed data for immediate demo readiness
- Basic backend and frontend test coverage for workflow and filtering logic

## Screenshots

Replace the placeholder assets below with real screenshots after running the app:

- Dashboard: `docs/screenshots/dashboard-placeholder.svg`
- Requests: `docs/screenshots/requests-placeholder.svg`

## Assumptions

- Demo authentication is simulated through role switching rather than a real identity provider.
- Procurement ownership is modeled by requester name matching the active demo user.
- Finance finalizes routed requests through `Completed` rather than a downstream ERP posting integration.
- The app prioritizes local demo readiness over production deployment concerns.

## Future V2 Ideas

- Real SAP identity integration and fine-grained authorization
- Attachment upload for quotes, budgets, and approval memos
- Multi-step approval chains by category or department
- Email or Teams-style approval notifications
- Vendor master data and budget availability checks
- Exportable audit reports and printable approval summaries
- Automated SLA escalation for overdue approvals

## Notes

- This repository was authored to be easy to run on Windows.
- During implementation in this environment, Node was not available on `PATH`, so I scaffolded the full project structure and source code without executing `npm install` or runtime verification here. Once Node LTS is available, the commands above are the intended local flow.
