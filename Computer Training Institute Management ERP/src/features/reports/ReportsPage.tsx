import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileSpreadsheet } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { downloadTableReportPDF } from '@/services/pdf';
import { exportToCSV, formatINR } from '@/utils/format';

export function ReportsPage() {
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const computers = useLiveQuery(() => db.computers.toArray(), []) ?? [];
  const feeDemands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const tickets = useLiveQuery(() => db.maintenanceTickets.toArray(), []) ?? [];
  const offers = useLiveQuery(() => db.placementOffers.toArray(), []) ?? [];
  const inventory = useLiveQuery(() => db.inventoryItems.toArray(), []) ?? [];

  const reports = [
    {
      title: 'Admission & Enquiry Summary',
      category: 'Admissions',
      count: `${enquiries.length} records`,
      onPDF: () =>
        downloadTableReportPDF(
          'Admission Enquiry Summary',
          ['Enquiry No', 'Student', 'Source', 'Status'],
          enquiries.slice(0, 60).map((e) => [e.enquiryNo, e.studentName, e.leadSource, e.status])
        ),
      onCSV: () =>
        exportToCSV('admission-summary', enquiries.map((e) => ({ EnquiryNo: e.enquiryNo, Name: e.studentName, Source: e.leadSource, Status: e.status }))),
    },
    {
      title: 'Student Directory & Career Status',
      category: 'Students',
      count: `${students.length} records`,
      onPDF: () =>
        downloadTableReportPDF(
          'Student Directory Report',
          ['Student ID', 'Name', 'Qualification', 'Academic', 'Career'],
          students.slice(0, 60).map((s) => [s.studentId, s.name, s.qualification, s.academicStatus, s.careerStatus])
        ),
      onCSV: () =>
        exportToCSV('student-report', students.map((s) => ({ StudentID: s.studentId, Name: s.name, Academic: s.academicStatus, Career: s.careerStatus }))),
    },
    {
      title: 'Computer Asset & Availability Report',
      category: 'Computer Labs',
      count: `${computers.length} assets`,
      onPDF: () =>
        downloadTableReportPDF(
          'Computer Asset Inventory Report',
          ['Asset ID', 'Code', 'Processor', 'RAM', 'Condition', 'Status'],
          computers.slice(0, 80).map((c) => [c.assetId, c.code, c.processor, `${c.ramGB}GB`, c.condition, c.status])
        ),
      onCSV: () =>
        exportToCSV('computer-assets-report', computers.map((c) => ({ AssetID: c.assetId, Code: c.code, Processor: c.processor, RAM: c.ramGB, Status: c.status }))),
    },
    {
      title: 'Maintenance Ticket History',
      category: 'Computer Labs',
      count: `${tickets.length} tickets`,
      onPDF: () =>
        downloadTableReportPDF(
          'Maintenance Ticket Report',
          ['Ticket', 'Category', 'Priority', 'Technician', 'Cost', 'Status'],
          tickets.map((t) => [t.ticketNo, t.category, t.priority, t.assignedTechnician, formatINR(t.costPaise), t.status])
        ),
      onCSV: () =>
        exportToCSV('maintenance-report', tickets.map((t) => ({ Ticket: t.ticketNo, Category: t.category, Priority: t.priority, Status: t.status }))),
    },
    {
      title: 'Fee Collections & Outstanding Dues',
      category: 'Finance',
      count: `${payments.length} receipts / ${feeDemands.length} demands`,
      onPDF: () =>
        downloadTableReportPDF(
          'Fee Collection Report',
          ['Receipt No', 'Date', 'Method', 'Amount', 'Status'],
          payments.slice(0, 80).map((p) => [p.receiptNo, p.paymentDate, p.method, formatINR(p.amountPaise), p.status])
        ),
      onCSV: () =>
        exportToCSV('fee-collections-report', payments.map((p) => ({ Receipt: p.receiptNo, Date: p.paymentDate, Method: p.method, AmountINR: p.amountPaise / 100, Status: p.status }))),
    },
    {
      title: 'Placement Offers & Stage Report',
      category: 'Career',
      count: `${offers.length} records`,
      onPDF: () =>
        downloadTableReportPDF(
          'Placement Offers Report',
          ['Company', 'Role', 'Stage', 'Date'],
          offers.map((o) => [o.companyName, o.roleTitle, o.stage, o.offerDate])
        ),
      onCSV: () =>
        exportToCSV('placement-report', offers.map((o) => ({ Company: o.companyName, Role: o.roleTitle, Stage: o.stage, Date: o.offerDate }))),
    },
    {
      title: 'Hardware Inventory Stock Report',
      category: 'Inventory',
      count: `${inventory.length} items`,
      onPDF: () =>
        downloadTableReportPDF(
          'Inventory Stock Report',
          ['SKU', 'Item', 'Category', 'Qty', 'Status'],
          inventory.map((i) => [i.sku, i.name, i.category, `${i.quantity} ${i.unit}`, i.status])
        ),
      onCSV: () =>
        exportToCSV('inventory-report', inventory.map((i) => ({ SKU: i.sku, Name: i.name, Qty: i.quantity, Status: i.status }))),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Reports & Analytics Center" subtitle="All exports are generated dynamically from live IndexedDB records." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reports.map((r) => (
          <div key={r.title} className="surface-card p-4 flex flex-col justify-between gap-3">
            <div>
              <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-sky-300">
                {r.category}
              </span>
              <h3 className="font-heading mt-2 text-sm font-bold">{r.title}</h3>
              <p className="font-mono-num mt-0.5 text-xs text-[var(--text-secondary)]">{r.count}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={r.onPDF} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800">
                <Download className="h-3.5 w-3.5" /> PDF
              </button>
              <button onClick={r.onCSV} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-blue-400">
                <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
