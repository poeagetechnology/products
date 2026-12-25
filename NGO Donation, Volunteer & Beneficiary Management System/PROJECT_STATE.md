# PROJECT STATE — Poeage NGO Manager

## Project Overview
- **Full Product Name**: Poeage NGO Donation, Volunteer & Beneficiary Management System
- **Short Name**: Poeage NGO Manager
- **Brand**: Poeage (`https://poeagetechnology.com`)
- **Tagline**: Where Innovation Meets Excellence
- **Architecture**: Frontend-only React 19 + TypeScript + Vite + Tailwind CSS v4 + IndexedDB (Dexie.js) + Zustand
- **Database**: Client-side IndexedDB via Dexie.js (`PoeageNgoDb`), schema v1

## Current Development Phase
Phase 1 — Project Foundation & Scaffolding (installing dependencies, configuring TypeScript/Vite/Tailwind/ESLint).

## Completed Functionality
- Workspace inspection
- Project configuration (`package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `vercel.json`, `.gitignore`, `index.html`, `public/favicon.svg`)

## Pending Functionality
- Domain models & TypeScript types (`src/types/models.ts`)
- IndexedDB schema & deterministic Tamil Nadu NGO seed data (`src/database/`)
- Core business services & PDF/Excel/CSV export utilities (`src/services/`, `src/utils/`)
- Design system, layout shell, full sidebar navigation, header, global search, role switcher
- All functional feature modules (Dashboard, Donors, Donations, Receipts, Recurring, Campaigns, Pledges, Sponsorships, Beneficiaries, Applications, Cases, Assistance, Volunteers, Assignments, Attendance, Training, Certificates, Programs, Projects, Events, Field Activities, CSR, Grants, Funds, Budgets, Expenses, Reimbursements, Accounting, In-Kind, Inventory, Warehouses, Procurement, Distribution, Impact, Surveys, Success Stories, Employees, Departments, Branches, Tasks, Meetings, Documents, Compliance, Communications, Reports, Donor Portal, Volunteer Portal, Activity History, Recycle Bin, Settings, Help & About)
- Automated unit & integration tests
- Production build & browser verification

## Architecture Decisions
- Feature-based folder structure under `src/features/`, shared services in `src/services/`, Dexie DB in `src/database/`.
- Monetary calculations use integer paise helper functions (`src/utils/currency.ts`) to prevent floating-point drift.
- Only confirmed donations affect received income & fund balances; pending/cancelled donations do not.
- Refunds create reversing financial records without deleting history.
- LocalStorage holds lightweight UI preferences only (theme, sidebar, density, active FY, demo role).
- All documents/blobs are stored in IndexedDB (`documentBlobs` table), never in LocalStorage.
- Demo watermarks on receipts & certificates; explicit demo labels on portals & compliance records.

## Database Schema Version
v1 (to be initialized in `src/database/db.ts`)

## Known Issues
- None yet.

## Latest Test Results
- Not yet executed.

## Exact Next Implementation Step
Create `src/types/models.ts`, `src/constants/ngo.ts`, `src/utils/currency.ts`, `src/utils/format.ts`, `src/database/db.ts`, and `src/database/seed.ts`.
