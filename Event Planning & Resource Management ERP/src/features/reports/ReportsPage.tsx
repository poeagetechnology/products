import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart3, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { btnSecondary } from '@/components/ui/Modal';
import { calculateEventReadiness } from '@/domain/calculations/scheduling';
import { getInvoiceOutstandingPaise } from '@/domain/calculations/finance';
import { downloadCSV, formatDate, formatINR, formatPdfINR } from '@/utils/format';
import { exportToExcel, generateBrandedPdf } from '@/utils/export';

const REPORT_CATALOG = [
  { id: 'events', label: 'Upcoming Events Report', group: 'Events' },
  { id: 'readiness', label: 'Event Readiness Report', group: 'Events' },
  { id: 'sales', label: 'Enquiry & Pipeline Report', group: 'Sales' },
  { id: 'equipment', label: 'Equipment Inventory Report', group: 'Resources' },
  { id: 'vendors', label: 'Vendor Performance Report', group: 'Vendors' },
  { id: 'crew', label: 'Crew Allocation Report', group: 'Workforce' },
  { id: 'guests', label: 'Guest Registration & RSVP Report', group: 'Guests' },
  { id: 'invoices', label: 'Sales Invoices & Receivables Report', group: 'Finance' },
  { id: 'expenses', label: 'Event Expenses Breakdown', group: 'Finance' },
] as const;

type ReportId = (typeof REPORT_CATALOG)[number]['id'];

export function ReportsPage() {
  const [active, setActive] = useState<ReportId>('events');
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  const crew = useLiveQuery(() => db.crewAssignments.toArray(), []) ?? [];
  const guests = useLiveQuery(() => db.guests.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.clientPayments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const reportData = useMemo<{ title: string; headers: string[]; rows: (string | number)[][] }>(() => {
    switch (active) {
      case 'events':
        return {
          title: 'Upcoming Events Report',
          headers: ['Ref #', 'Event Name', 'Category', 'Start Date', 'City', 'Guests', 'Contract Value', 'Status'],
          rows: events.map((e) => [e.refNumber, e.name, e.category, formatDate(e.startDate), e.city, e.expectedGuests, formatINR(e.contractValuePaise), e.status]),
        };
      case 'readiness':
        return {
          title: 'Event Readiness Report',
          headers: ['Ref #', 'Event Name', 'Date', 'Status', 'Readiness %'],
          rows: events.map((e) => [e.refNumber, e.name, formatDate(e.startDate), e.status, `${calculateEventReadiness(e)}%`]),
        };
      case 'sales':
        return {
          title: 'Enquiry & Pipeline Report',
          headers: ['ID', 'Organization', 'Event Title', 'Stage', 'Est. Value', 'Priority', 'Status'],
          rows: leads.map((l) => [l.refNumber, l.organization, l.eventTitle, l.pipelineStage, formatINR(l.estimatedValuePaise), l.priority, l.status]),
        };
      case 'equipment':
        return {
          title: 'Equipment Inventory Report',
          headers: ['ID', 'Name', 'Category', 'Total', 'Serviceable', 'Maint.', 'Rental Rate', 'Status'],
          rows: equipment.map((e) => [e.refNumber, e.name, e.category, e.totalQuantity, e.serviceableQuantity, e.maintenanceQuantity, formatINR(e.externalRentalRatePaise), e.status]),
        };
      case 'vendors':
        return {
          title: 'Vendor Performance Report',
          headers: ['ID', 'Vendor', 'Category', 'City', 'Demo Rating', 'Terms', 'Status'],
          rows: vendors.map((v) => [v.refNumber, v.name, v.categories.join(', '), v.city, v.internalRating, v.paymentTerms, v.status]),
        };
      case 'crew':
        return {
          title: 'Crew Allocation Report',
          headers: ['ID', 'Name', 'Type', 'Role', 'Shift Start', 'Rate', 'Status'],
          rows: crew.map((c) => [c.refNumber, c.personName, c.personType, c.roleTitle, formatDate(c.shiftStart), formatINR(c.rateSnapshotPaise), c.status]),
        };
      case 'guests':
        return {
          title: 'Guest Registration & RSVP Report',
          headers: ['Pass Ref', 'Name', 'Category', 'RSVP', 'Checked In', 'Meal'],
          rows: guests.map((g) => [g.invitationRef, g.name, g.category, g.rsvpStatus, g.checkedIn ? 'Yes' : 'No', g.mealPreference]),
        };
      case 'invoices':
        return {
          title: 'Sales Invoices & Receivables Report',
          headers: ['Invoice #', 'Type', 'Issue Date', 'Due Date', 'Total', 'Outstanding', 'Status'],
          rows: invoices.map((i) => [i.refNumber, i.invoiceType, formatDate(i.issueDate), formatDate(i.dueDate), formatINR(i.grandTotalPaise), formatINR(getInvoiceOutstandingPaise(i, payments)), i.status]),
        };
      case 'expenses':
        return {
          title: 'Event Expenses Breakdown',
          headers: ['ID', 'Category', 'Description', 'Date', 'Amount', 'Approval'],
          rows: expenses.map((ex) => [ex.refNumber, ex.category, ex.description, formatDate(ex.expenseDate), formatINR(ex.amountPaise), ex.approvalStatus]),
        };
    }
  }, [active, events, leads, equipment, vendors, crew, guests, invoices, payments, expenses]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        description="Dynamically calculated from live IndexedDB records with PDF, Excel and CSV exports."
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { downloadCSV(reportData.title, reportData.headers, reportData.rows); toast.success('CSV exported'); }} className={btnSecondary}>
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button type="button" onClick={async () => { await exportToExcel(reportData.title, reportData.title, reportData.headers, reportData.rows); toast.success('Excel exported'); }} className={btnSecondary}>
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </button>
            <button type="button" onClick={async () => { await generateBrandedPdf({ title: reportData.title, headers: reportData.headers, rows: reportData.rows.map((r) => r.map((c) => String(c).replace(/₹/g, 'Rs. '))) }); toast.success('PDF exported'); }} className={btnSecondary}>
              <FileText className="h-3.5 w-3.5" /> PDF
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-3 space-y-1">
          {REPORT_CATALOG.map((rep) => (
            <button
              key={rep.id}
              type="button"
              onClick={() => setActive(rep.id)}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                active === rep.id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground hover:bg-secondary'
              }`}
            >
              <span className="flex items-center gap-2"><BarChart3 className="h-3.5 w-3.5" /> {rep.label}</span>
              <span className="text-[10px] text-muted-foreground">{rep.group}</span>
            </button>
          ))}
        </div>

        <div className="lg:col-span-9">
          <SectionCard title={reportData.title} subtitle={`${reportData.rows.length} rows calculated from persistent local storage`}>
            <div className="overflow-x-auto max-h-[65vh]">
              <table className="w-full text-xs">
                <thead className="sticky top-0 border-b border-border bg-secondary text-left text-muted-foreground">
                  <tr>{reportData.headers.map((h) => <th key={h} className="whitespace-nowrap p-2.5">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reportData.rows.slice(0, 100).map((row, idx) => (
                    <tr key={idx} className="hover:bg-secondary/40">
                      {row.map((cell, ci) => <td key={ci} className="whitespace-nowrap p-2.5 tabular-nums">{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
