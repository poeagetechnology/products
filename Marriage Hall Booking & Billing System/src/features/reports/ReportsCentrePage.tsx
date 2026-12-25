import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart3, Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { Button, Card, PageHeader } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';
import { exportTableCSV, exportTableExcel, exportTablePDF } from '@/utils/export';

interface ReportDef {
  id: string;
  category: string;
  name: string;
  table: string;
  columns: Array<{ label: string; key: string; format?: 'date' | 'currency' }>;
}

const REPORT_DEFS: ReportDef[] = [
  { id: 'bkg-register', category: 'Booking', name: 'Monthly Booking Register', table: 'bookings', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Function', key: 'functionName' }, { label: 'Customer', key: 'customerName' }, { label: 'Date', key: 'functionDate', format: 'date' }, { label: 'Total', key: 'totalPaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'bkg-holds', category: 'Booking', name: 'Tentative Hold Report', table: 'bookingHolds', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Customer', key: 'customerName' }, { label: 'Date', key: 'functionDate', format: 'date' }, { label: 'Value', key: 'quotationValuePaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'bkg-cancel', category: 'Booking', name: 'Cancellation Register', table: 'bookingCancellations', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Customer', key: 'customerName' }, { label: 'Requested', key: 'requestedDate', format: 'date' }, { label: 'Fee', key: 'cancellationFeePaise', format: 'currency' }, { label: 'Refundable', key: 'refundableAmountPaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'sales-enq', category: 'Sales', name: 'Enquiry Lead Report', table: 'enquiries', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Customer', key: 'customerName' }, { label: 'Function', key: 'functionType' }, { label: 'Source', key: 'source' }, { label: 'Date', key: 'proposedDate', format: 'date' }, { label: 'Status', key: 'status' }] },
  { id: 'sales-qtn', category: 'Sales', name: 'Quotation Status Report', table: 'quotations', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Customer', key: 'customerName' }, { label: 'Date', key: 'functionDate', format: 'date' }, { label: 'Total', key: 'totalPaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'fin-inv', category: 'Financial', name: 'Sales Invoice Register', table: 'invoices', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Customer', key: 'customerName' }, { label: 'Issued', key: 'issueDate', format: 'date' }, { label: 'Total', key: 'totalPaise', format: 'currency' }, { label: 'Balance', key: 'balancePaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'fin-pmt', category: 'Financial', name: 'Customer Payment Register', table: 'customerPayments', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Customer', key: 'customerName' }, { label: 'Type', key: 'paymentType' }, { label: 'Date', key: 'paymentDate', format: 'date' }, { label: 'Amount', key: 'amountPaise', format: 'currency' }, { label: 'Method', key: 'method' }] },
  { id: 'fin-dep', category: 'Financial', name: 'Security Deposit Register', table: 'securityDeposits', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Customer', key: 'customerName' }, { label: 'Received', key: 'receivedPaise', format: 'currency' }, { label: 'Refunded', key: 'refundedPaise', format: 'currency' }, { label: 'Balance', key: 'balancePaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'fin-exp', category: 'Financial', name: 'Expense Register', table: 'expenses', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Category', key: 'category' }, { label: 'Payee', key: 'payeeName' }, { label: 'Date', key: 'expenseDate', format: 'date' }, { label: 'Amount', key: 'amountPaise', format: 'currency' }, { label: 'Payment', key: 'paymentStatus' }] },
  { id: 'fin-vbl', category: 'Financial', name: 'Vendor Outstanding Report', table: 'vendorBills', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Vendor', key: 'vendorName' }, { label: 'Due', key: 'dueDate', format: 'date' }, { label: 'Total', key: 'totalPaise', format: 'currency' }, { label: 'Balance', key: 'balancePaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'ops-rooms', category: 'Occupancy', name: 'Guest Room Reservations', table: 'roomReservations', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Group', key: 'guestGroupName' }, { label: 'Occupants', key: 'occupants' }, { label: 'Rate', key: 'ratePaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'ops-eqp', category: 'Operations', name: 'Equipment Inventory Report', table: 'equipment', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Equipment', key: 'name' }, { label: 'Category', key: 'category' }, { label: 'Total Qty', key: 'totalQty' }, { label: 'Issued', key: 'issuedQty' }, { label: 'Status', key: 'status' }] },
  { id: 'ops-util', category: 'Operations', name: 'Utility Consumption Report', table: 'utilityReadings', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Meter', key: 'meterType' }, { label: 'Consumed', key: 'consumedUnits' }, { label: 'Chargeable', key: 'chargeableUnits' }, { label: 'Charge', key: 'totalChargePaise', format: 'currency' }] },
  { id: 'ops-hk', category: 'Operations', name: 'Housekeeping Task Report', table: 'housekeepingTasks', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Target', key: 'targetName' }, { label: 'Staff', key: 'assignedStaff' }, { label: 'Date', key: 'scheduledDate', format: 'date' }, { label: 'Status', key: 'status' }] },
  { id: 'ops-mnt', category: 'Operations', name: 'Maintenance Schedule Report', table: 'maintenanceRecords', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Target', key: 'targetName' }, { label: 'Category', key: 'category' }, { label: 'Date', key: 'scheduledDate', format: 'date' }, { label: 'Est. Cost', key: 'estimatedCostPaise', format: 'currency' }, { label: 'Status', key: 'status' }] },
  { id: 'ops-att', category: 'Workforce', name: 'Staff Attendance Report', table: 'attendance', columns: [{ label: 'Ref', key: 'refNo' }, { label: 'Employee', key: 'employeeName' }, { label: 'Date', key: 'date', format: 'date' }, { label: 'Hours', key: 'workingHours' }, { label: 'Status', key: 'status' }] },
];

export const ReportsCentrePage: React.FC = () => {
  const [selectedId, setSelectedId] = useState(REPORT_DEFS[0].id);
  const def = REPORT_DEFS.find((r) => r.id === selectedId) ?? REPORT_DEFS[0];

  const rows = useLiveQuery(async () => {
    const tbl = (db as unknown as Record<string, { toArray: () => Promise<Record<string, any>[]> }>)[def.table];
    return tbl ? tbl.toArray() : [];
  }, [def.table]) ?? [];

  const formatCell = (val: any, fmt?: 'date' | 'currency', forExport = false) => {
    if (fmt === 'date') return formatDate(String(val ?? ''));
    if (fmt === 'currency') return forExport ? (Number(val) || 0) / 100 : formatINR(Number(val) || 0);
    return String(val ?? '—');
  };

  const getExportData = () => ({
    columns: def.columns.map((c) => c.label),
    rows: rows.map((r) => def.columns.map((c) => formatCell(r[c.key], c.format, true))),
  });

  const categories = Array.from(new Set(REPORT_DEFS.map((r) => r.category)));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics Centre"
        description="Dynamic operational, occupancy, sales and financial reports powered directly by local database records."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => { const e = getExportData(); exportTableCSV({ ...e, fileName: def.id }); toast.success('CSV exported'); }}>
              <Download className="w-3.5 h-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={async () => { const e = getExportData(); await exportTableExcel({ ...e, sheetName: def.name, title: def.name, fileName: def.id }); toast.success('Excel exported'); }}>
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </Button>
            <Button variant="outline" size="sm" onClick={async () => { const e = getExportData(); await exportTablePDF({ ...e, title: def.name, subtitle: `Total records: ${rows.length}`, fileName: def.id }); toast.success('PDF exported'); }}>
              <FileText className="w-3.5 h-3.5" /> PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="no-print">
              <Printer className="w-3.5 h-3.5" /> Print
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <Card className="p-3 space-y-4 h-fit">
          {categories.map((cat) => (
            <div key={cat}>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted px-2 mb-1">{cat} Reports</div>
              <div className="space-y-0.5">
                {REPORT_DEFS.filter((r) => r.category === cat).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-[6px] text-xs font-medium flex items-center gap-2 transition-colors ${
                      r.id === selectedId ? 'bg-primary text-primary-foreground' : 'hover:bg-surface-secondary text-foreground'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{r.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </Card>

        <Card className="lg:col-span-3 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">{def.name}</h2>
              <p className="text-xs text-muted">{rows.length} record(s) from IndexedDB</p>
            </div>
          </div>
          <div className="overflow-x-auto max-h-[540px]">
            <table className="w-full text-xs">
              <thead className="bg-surface-secondary sticky top-0 border-b border-border">
                <tr>
                  {def.columns.map((c) => (
                    <th key={c.key} className="px-4 py-2.5 text-left font-semibold text-foreground-secondary whitespace-nowrap">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.slice(0, 100).map((r, i) => (
                  <tr key={r.id ?? i} className="hover:bg-surface-secondary/40">
                    {def.columns.map((c) => (
                      <td key={c.key} className="px-4 py-2.5 whitespace-nowrap">
                        {formatCell(r[c.key], c.format)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
