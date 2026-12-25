import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { receivePurchaseOrderGoods } from '@/domain/services/pmsService';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';
import type {
  AttendanceRecord,
  Employee,
  GuestFeedback,
  InventoryItem,
  LeaveRequest,
  PayrollRecord,
  PurchaseOrder,
  StockMovement,
  Supplier,
} from '@/types/models';
import { toast } from 'sonner';

export function InventoryPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.inventoryItems.toArray() : db.inventoryItems.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<InventoryItem>[] = [
    { key: 'code', header: 'Item Code', className: 'font-mono text-[12px]' },
    { key: 'name', header: 'Item Name', className: 'font-medium' },
    { key: 'category', header: 'Category' },
    { key: 'location', header: 'Store' },
    { key: 'quantity', header: 'Qty', align: 'right', render: (i) => `${i.quantity} ${i.unit}` },
    { key: 'reorderLevel', header: 'Reorder At', align: 'right' },
    { key: 'unitCost', header: 'Unit Cost', align: 'right', render: (i) => formatINR(i.unitCost) },
    { key: 'value', header: 'Stock Value', align: 'right', render: (i) => formatINR(i.quantity * i.unitCost), exportValue: (i) => i.quantity * i.unitCost },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Inventory Management" description="Track toiletries, housekeeping supplies, kitchen stock, and reorder alerts." />
      <DataTable data={rows} columns={cols} exportTitle="Inventory Register" exportFilename="poeage-inventory" />
    </div>
  );
}

export function StockManagementPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.stockMovements.toArray() : await db.stockMovements.where('propertyId').equals(propertyId).toArray();
    return all.reverse();
  }, [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<StockMovement>[] = [
    { key: 'itemName', header: 'Item' },
    { key: 'movementType', header: 'Type', render: (m) => <StatusBadge status={m.movementType} /> },
    { key: 'quantityDelta', header: 'Delta', align: 'right', render: (m) => <span className={m.quantityDelta >= 0 ? 'text-success' : 'text-destructive'}>{m.quantityDelta >= 0 ? '+' : ''}{m.quantityDelta}</span> },
    { key: 'previousQty', header: 'Prev', align: 'right' },
    { key: 'newQty', header: 'New', align: 'right' },
    { key: 'reference', header: 'Reference', className: 'font-mono text-[12px]' },
    { key: 'reason', header: 'Reason' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Stock Movement Ledger" description="Immutable audit trail of receipts, issues, transfers, and adjustments." />
      <DataTable data={rows} columns={cols} exportTitle="Stock Movements" exportFilename="poeage-stock-ledger" />
    </div>
  );
}

export function SuppliersPage() {
  const rows = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const cols: SimpleColumn<Supplier>[] = [
    { key: 'code', header: 'Code', className: 'font-mono text-[12px]' },
    { key: 'companyName', header: 'Supplier', className: 'font-medium' },
    { key: 'category', header: 'Category' },
    { key: 'contactPerson', header: 'Contact' },
    { key: 'city', header: 'City' },
    { key: 'paymentTermsDays', header: 'Terms', render: (s) => `${s.paymentTermsDays} days` },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Directory" description="Approved demonstration vendors across food, toiletries, linen, and maintenance." />
      <DataTable data={rows} columns={cols} exportTitle="Suppliers" exportFilename="poeage-suppliers" />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.purchaseOrders.toArray() : await db.purchaseOrders.where('propertyId').equals(propertyId).toArray();
    return all.reverse();
  }, [propertyId, isAllProperties]) ?? [];

  const handleReceiveFull = async (po: PurchaseOrder) => {
    const qtys: Record<string, number> = {};
    for (const l of po.lines) {
      qtys[l.itemId] = Math.max(0, l.orderedQty - l.receivedQty);
    }
    try {
      await receivePurchaseOrderGoods(po.id, qtys);
      toast.success(`Goods received for ${po.referenceNumber}. Inventory increased!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Receipt failed.');
    }
  };

  const cols: SimpleColumn<PurchaseOrder>[] = [
    { key: 'referenceNumber', header: 'PO Ref', className: 'font-mono text-[12px]' },
    { key: 'supplierName', header: 'Supplier' },
    { key: 'orderDate', header: 'Order Date', render: (p) => formatDate(p.orderDate) },
    { key: 'totalAmount', header: 'Total', align: 'right', render: (p) => formatINR(p.totalAmount) },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    {
      key: 'actions',
      header: 'Goods Receipt',
      render: (p) => ['approved', 'submitted', 'ordered', 'partially_received'].includes(p.status) ? (
        <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => handleReceiveFull(p)}>
          Receive Goods
        </Button>
      ) : null,
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders & Goods Receipts" description="Stock increases strictly when goods receipt is confirmed." />
      <DataTable data={rows} columns={cols} exportTitle="Purchase Orders" exportFilename="poeage-purchase-orders" />
    </div>
  );
}

export function EmployeesPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.employees.toArray() : db.employees.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<Employee>[] = [
    { key: 'referenceNumber', header: 'Emp ID', className: 'font-mono text-[12px]' },
    { key: 'fullName', header: 'Name', className: 'font-medium' },
    { key: 'department', header: 'Department' },
    { key: 'designation', header: 'Designation' },
    { key: 'shiftCategory', header: 'Shift' },
    { key: 'basicSalary', header: 'Basic Salary', align: 'right', render: (e) => formatINR(e.basicSalary) },
    { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Employee Directory" description="Fictional hotel staff across Front Office, Housekeeping, F&B, Maintenance, and Finance." />
      <DataTable data={rows} columns={cols} exportTitle="Employees" exportFilename="poeage-employees" />
    </div>
  );
}

export function AttendancePage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.attendance.toArray() : db.attendance.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<AttendanceRecord>[] = [
    { key: 'employeeName', header: 'Employee', className: 'font-medium' },
    { key: 'date', header: 'Date', render: (a) => formatDate(a.date) },
    { key: 'shiftCategory', header: 'Shift' },
    { key: 'checkInTime', header: 'Check-in', render: (a) => a.checkInTime ?? '—' },
    { key: 'hoursWorked', header: 'Hours', align: 'right' },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Staff Attendance" description="Daily shift attendance log (demonstration simulation)." />
      <DataTable data={rows} columns={cols} exportTitle="Attendance" exportFilename="poeage-attendance" />
    </div>
  );
}

export function LeaveManagementPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.leaveRequests.toArray() : db.leaveRequests.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<LeaveRequest>[] = [
    { key: 'employeeName', header: 'Employee', className: 'font-medium' },
    { key: 'leaveType', header: 'Type' },
    { key: 'startDate', header: 'From', render: (l) => formatDate(l.startDate) },
    { key: 'endDate', header: 'To', render: (l) => formatDate(l.endDate) },
    { key: 'daysCount', header: 'Days', align: 'right' },
    { key: 'status', header: 'Status', render: (l) => <StatusBadge status={l.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (l) => l.status === 'pending' ? (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={async () => {
            await db.leaveRequests.update(l.id, { status: 'approved', updatedAt: new Date().toISOString() });
            toast.success(`Approved leave for ${l.employeeName}`);
          }}>Approve</Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] text-destructive" onClick={async () => {
            await db.leaveRequests.update(l.id, { status: 'rejected', updatedAt: new Date().toISOString() });
            toast.info(`Rejected leave for ${l.employeeName}`);
          }}>Reject</Button>
        </div>
      ) : null,
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Leave Management" description="Review, approve, or reject employee leave requests." />
      <DataTable data={rows} columns={cols} exportTitle="Leave Requests" exportFilename="poeage-leave" />
    </div>
  );
}

export function PayrollPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.payroll.toArray() : db.payroll.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<PayrollRecord>[] = [
    { key: 'referenceNumber', header: 'Payslip Ref', className: 'font-mono text-[12px]' },
    { key: 'employeeName', header: 'Employee', className: 'font-medium' },
    { key: 'department', header: 'Department' },
    { key: 'payPeriod', header: 'Period', className: 'tabular-nums' },
    { key: 'grossPay', header: 'Gross Pay', align: 'right', render: (p) => formatINR(p.grossPay) },
    { key: 'otherDeductions', header: 'Deductions', align: 'right', render: (p) => formatINR(p.otherDeductions) },
    { key: 'netPay', header: 'Net Pay', align: 'right', render: (p) => <span className="font-semibold">{formatINR(p.netPay)}</span> },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Payroll Simulation" description="Monthly gross-to-net salary register (demonstration only — not statutory compliant)." />
      <DataTable data={rows} columns={cols} exportTitle="Payroll Register" exportFilename="poeage-payroll" />
    </div>
  );
}

export function FeedbackPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.guestFeedback.toArray() : db.guestFeedback.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const avg = rows.length > 0 ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1) : '0.0';
  const cols: SimpleColumn<GuestFeedback>[] = [
    { key: 'referenceNumber', header: 'Ref', className: 'font-mono text-[12px]' },
    { key: 'guestName', header: 'Guest' },
    { key: 'category', header: 'Category' },
    { key: 'rating', header: 'Rating', align: 'center', render: (f) => <span className="font-semibold text-champagne">{'★'.repeat(f.rating)}</span> },
    { key: 'comment', header: 'Feedback (Demo)', className: 'max-w-[300px] truncate' },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge status={f.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Guest Feedback & Service Recovery" description={`Average fictional rating: ${avg} / 5.0 across ${rows.length} record(s).`} />
      <DataTable data={rows} columns={cols} exportTitle="Guest Feedback" exportFilename="poeage-feedback" />
    </div>
  );
}
