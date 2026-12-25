# DEVELOPMENT_CHECKLIST.md

Status legend: `[x]` Implemented & Verified · `[ ]` Pending / Not included in this pass

## Core Platform
- [x] Direct open into operational dashboard (no landing/marketing page)
- [x] Official Poeage logo bundled locally (`public/images/legendary-one-logo.png`)
- [x] Light & dark mode themes with civil engineering palette (`#0F766E` / `#EA580C`)
- [x] Collapsible desktop sidebar + mobile drawer + mobile quick-action dock
- [x] Global site selector, date selector, Ctrl/Cmd+K global search, quick-create modal
- [x] Demo role switcher (15 roles with module/action permissions)
- [x] IndexedDB (`poeage-civil-site-manager`) via Dexie.js + deterministic Tamil Nadu demo dataset
- [x] JSON Backup & Restore + Reset Demo Data
- [x] `.gitignore`, `vercel.json`, `README.md`

## Operational Modules
- [x] Operations Dashboard (12 KPI cards, 5 Recharts visualizations, operational widgets)
- [x] Today's Site Operations Command Centre (readiness checks per activity)
- [x] My Workspace (role-adaptive shortcuts + tasks)
- [x] Activity Centre & Notifications Centre
- [x] Site Management (All/Active/Completed, Detail Tabs, Zones, Engineers, Supervisors, Assignments)
- [x] Work Planning (Activities, Daily/Weekly/Lookahead Plans, Constraints, Calendar, Tasks)
- [x] Site Progress (DPR, Measurement Book calculator, Site Diary, Instructions, Issues, Photo Gallery)
- [x] Labour Management (Master, Groups, Allocation Board, Bulk Attendance, Muster Roll, Timesheets, OT, Productivity, Transfers)
- [x] Wages & Payroll (Daily/Weekly Settlements, Piece-Rate, Advances, Payments, Outstanding, Employee Payroll)
- [x] Material Management (Master, Live Inventory Ledger, Low Stock Alerts, Requests, Consumption, Wastage, Transfers, Reconciliation)
- [x] Procurement (Suppliers, PRs, Quotation Comparison, POs, GRNs, Pending Deliveries)
- [x] Contractors (Contractors, Work Orders, RA Bills & Retention)
- [x] Equipment & Tools (Master, Usage, Tools Register, Fuel Logs, Maintenance)
- [x] Site Finance (Financial Overview, Budgets, Daily Expenses, Petty Cash, Supplier Bills 3-way match, Client Payments)
- [x] Quality & Safety (Inspections, Material Tests, NCRs, Safety Observations/Inspections/TBM/Induction/PPE/Incidents)
- [x] Documents, Drawings & Client Updates
- [x] Reports Centre (PDF, ExcelJS, CSV exports)
- [x] Settings (Profile, Branches, Roles, Appearance, Backup/Restore, Reset)
- [x] Automated unit tests for domain calculations (`vitest`)
