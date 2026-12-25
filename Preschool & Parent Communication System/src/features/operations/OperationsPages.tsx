import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, CheckCircle2, FileText } from 'lucide-react';
import { db } from '@/database/db';
import { generateOperationsTablePDF, generatePayslipPDF } from '@/services/pdf.service';
import { exportToCSV, exportToExcel } from '@/services/export.service';
import { formatDate, formatINRFromPaise } from '@/utils/format';
import type {
  StaffMember, PayrollRecord, MealPlanItem, TransportRoute, SchoolEvent,
  InventoryItem, MaintenanceTask, VisitorRecord, ApprovalRequest,
} from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, PageHeader, StatusBadge } from '@/components/common/UIPrimitives';

export function StaffDirectoryPage() {
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const columns: ColumnDef<StaffMember>[] = [
    { accessorKey: 'staffCode', header: 'ID' },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'role', header: 'Role' },
    { accessorKey: 'shiftName', header: 'Shift' },
    { accessorKey: 'qualificationRef', header: 'Qualification Ref' },
    { accessorKey: 'attendanceToday', header: 'Today', cell: ({ row }) => <StatusBadge status={row.original.attendanceToday} /> },
    { accessorKey: 'employmentStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.employmentStatus} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Staff Directory" description="Fictional staff records and qualification references. No real background verification is performed." />
      <DataTable data={staff} columns={columns} searchPlaceholder="Search staff..." exportFilename="staff-directory" />
    </div>
  );
}

export function StaffShiftsPage() {
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const columns: ColumnDef<StaffMember>[] = [
    { accessorKey: 'name', header: 'Staff Member' },
    { accessorKey: 'role', header: 'Role' },
    { accessorKey: 'shiftName', header: 'Shift' },
    { accessorKey: 'shiftStart', header: 'Start' },
    { accessorKey: 'shiftEnd', header: 'End' },
    { accessorKey: 'attendanceToday', header: 'Recorded Status', cell: ({ row }) => <StatusBadge status={row.original.attendanceToday} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Staff Attendance & Shift Scheduling" description="Recorded shift status only (no live employee tracking)." />
      <DataTable data={staff} columns={columns} searchPlaceholder="Search shifts..." />
    </div>
  );
}

export function PayrollPage() {
  const payroll = useLiveQuery(() => db.payroll.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const columns: ColumnDef<PayrollRecord>[] = [
    { accessorKey: 'staffId', header: 'Staff', cell: ({ row }) => staff.find((s) => s.id === row.original.staffId)?.name ?? row.original.staffId },
    { accessorKey: 'monthLabel', header: 'Month' },
    { accessorKey: 'basicPaise', header: 'Basic', cell: ({ row }) => formatINRFromPaise(row.original.basicPaise) },
    { accessorKey: 'allowancesPaise', header: 'Allowances', cell: ({ row }) => formatINRFromPaise(row.original.allowancesPaise) },
    { accessorKey: 'deductionsPaise', header: 'Deductions', cell: ({ row }) => formatINRFromPaise(row.original.deductionsPaise) },
    { accessorKey: 'netPayPaise', header: 'Net Pay', cell: ({ row }) => formatINRFromPaise(row.original.netPayPaise) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'pdf',
      header: 'Payslip',
      cell: ({ row }) => {
        const stf = staff.find((s) => s.id === row.original.staffId);
        return stf ? (
          <Button size="sm" variant="outline" onClick={() => generatePayslipPDF(stf, row.original)}>
            <Download className="w-3.5 h-3.5" /> PDF
          </Button>
        ) : null;
      },
    },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Staff Payroll & Payslips" description="Configurable demonstration deductions. Does not assert statutory payroll rates." />
      <DataTable data={payroll} columns={columns} searchPlaceholder="Search payroll..." exportFilename="payroll" />
    </div>
  );
}

export function MealsMenuPage() {
  const menu = useLiveQuery(() => db.mealPlanItems.toArray(), []) ?? [];
  const columns: ColumnDef<MealPlanItem>[] = [
    { accessorKey: 'dayOfWeek', header: 'Day' },
    { accessorKey: 'mealType', header: 'Meal' },
    { accessorKey: 'foodItems', header: 'Food Items' },
    { accessorKey: 'potentialAllergens', header: 'Potential Allergens (Reminder)' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Weekly Meal Plan & Menu" description="Allergen tags are reminders only and do not guarantee cross-contamination prevention." />
      <DataTable data={menu} columns={columns} searchPlaceholder="Search menu items..." exportFilename="weekly-menu" />
    </div>
  );
}

export function TransportPage() {
  const routes = useLiveQuery(() => db.transportRoutes.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.transportEvents.toArray(), []) ?? [];
  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader title="Transport Routes & Handover" description="Manual boarding and drop-off records only. No live GPS tracking or vehicle location." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {routes.map((r) => (
          <Card key={r.id} className="p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-bold text-sm">{r.routeName}</p>
                <p className="text-xs text-muted-foreground">{r.routeCode} · {r.vehicleRef}</p>
              </div>
              <StatusBadge status={r.status} />
            </div>
            <p className="text-xs">Driver: {r.driverName} · Attendant: {r.attendantName}</p>
            <p className="text-[11px] text-muted-foreground">Seats: {r.allocatedChildrenCount} / {r.capacity}</p>
          </Card>
        ))}
      </div>
      <DataTable
        data={events}
        columns={[
          { accessorKey: 'eventTime', header: 'Time' },
          { accessorKey: 'boardingPoint', header: 'Boarding Point (Fictional)' },
          { accessorKey: 'eventType', header: 'Recorded Event' },
          { accessorKey: 'recordedBy', header: 'Staff' },
        ]}
        searchPlaceholder="Search boarding records..."
      />
    </div>
  );
}

export function EventsPage() {
  const events = useLiveQuery(() => db.schoolEvents.toArray(), []) ?? [];
  const columns: ColumnDef<SchoolEvent>[] = [
    { accessorKey: 'eventCode', header: 'Code' },
    { accessorKey: 'title', header: 'Event' },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'venue', header: 'Venue' },
    { accessorKey: 'participantCount', header: 'Participants' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="School Events & Calendar" description="Celebrations, workshops, and permission-tracked activities." />
      <DataTable data={events} columns={columns} searchPlaceholder="Search events..." />
    </div>
  );
}

export function InventoryPage() {
  const items = useLiveQuery(() => db.inventory.toArray(), []) ?? [];
  const columns: ColumnDef<InventoryItem>[] = [
    { accessorKey: 'itemCode', header: 'Code' },
    { accessorKey: 'name', header: 'Item' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'quantity', header: 'Stock' },
    { accessorKey: 'minStock', header: 'Min Stock' },
    { accessorKey: 'condition', header: 'Condition' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Toys & Learning Resource Inventory" description="Low-stock tracking and classroom resource condition logs." />
      <DataTable data={items} columns={columns} searchPlaceholder="Search inventory..." exportFilename="inventory" />
    </div>
  );
}

export function MaintenancePage() {
  const tasks = useLiveQuery(() => db.maintenanceTasks.toArray(), []) ?? [];
  const columns: ColumnDef<MaintenanceTask>[] = [
    { accessorKey: 'taskCode', header: 'Code' },
    { accessorKey: 'facility', header: 'Facility' },
    { accessorKey: 'taskType', header: 'Task Type' },
    { accessorKey: 'assignedTo', header: 'Assigned To' },
    { accessorKey: 'scheduledDate', header: 'Date', cell: ({ row }) => formatDate(row.original.scheduledDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Complete',
      cell: ({ row }) =>
        row.original.status !== 'completed' ? (
          <Button size="sm" variant="outline" onClick={async () => { await db.maintenanceTasks.update(row.original.id, { status: 'completed', completedDate: new Date().toISOString().slice(0, 10) }); toast.success('Checklist marked completed.'); }}>
            <CheckCircle2 className="w-3.5 h-3.5" /> Done
          </Button>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Cleaning & Maintenance Checklists" description="Operational checklist records (not independent safety certifications)." />
      <DataTable data={tasks} columns={columns} searchPlaceholder="Search tasks..." />
    </div>
  );
}

export function VisitorsPage() {
  const visitors = useLiveQuery(() => db.visitors.toArray(), []) ?? [];
  const columns: ColumnDef<VisitorRecord>[] = [
    { accessorKey: 'visitorCode', header: 'ID' },
    { accessorKey: 'visitorName', header: 'Visitor' },
    { accessorKey: 'purpose', header: 'Purpose' },
    { accessorKey: 'hostStaff', header: 'Host Staff' },
    { accessorKey: 'arrivalTime', header: 'Arrival' },
    { accessorKey: 'departureTime', header: 'Departure', cell: ({ row }) => row.original.departureTime ?? '—' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'on_site' ? (
          <Button size="sm" variant="outline" onClick={async () => { await db.visitors.update(row.original.id, { status: 'checked_out', departureTime: new Date().toTimeString().slice(0, 5) }); toast.success('Visitor checked out.'); }}>
            Check Out
          </Button>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Visitor Register" description="Visitors are never automatically authorized for child pickup." />
      <DataTable data={visitors} columns={columns} searchPlaceholder="Search visitors..." />
    </div>
  );
}

export function ApprovalsPage() {
  const approvals = useLiveQuery(() => db.approvals.toArray(), []) ?? [];
  const columns: ColumnDef<ApprovalRequest>[] = [
    { accessorKey: 'requestCode', header: 'Ref' },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'title', header: 'Request' },
    { accessorKey: 'requestedBy', header: 'Requested By' },
    { accessorKey: 'requestDate', header: 'Date', cell: ({ row }) => formatDate(row.original.requestDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Decision',
      cell: ({ row }) =>
        row.original.status === 'pending' ? (
          <div className="flex gap-1.5">
            <Button size="sm" onClick={async () => { await db.approvals.update(row.original.id, { status: 'approved' }); toast.success('Approved locally.'); }}>Approve</Button>
            <Button size="sm" variant="outline" onClick={async () => { await db.approvals.update(row.original.id, { status: 'rejected' }); toast.info('Rejected.'); }}>Reject</Button>
          </div>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Central Approvals Queue" description="Review pending operational, financial, media, and pickup authorization requests." />
      <DataTable data={approvals} columns={columns} searchPlaceholder="Search approvals..." />
    </div>
  );
}

export function ReportsHubPage() {
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendanceSessions.toArray(), []) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];

  const cards = [
    {
      title: 'Child Directory Report',
      count: `${children.length} records`,
      onPDF: () =>
        generateOperationsTablePDF(
          'Child Directory Report',
          ['Child ID', 'Name', 'Schedule', 'Status'],
          children.map((c) => [c.childCode, c.displayName, c.careSchedule, c.enrollmentStatus]),
          'child-directory.pdf'
        ),
      onCSV: () => exportToCSV(children.map((c) => ({ code: c.childCode, name: c.displayName, schedule: c.careSchedule, status: c.enrollmentStatus })), 'child-directory'),
      onExcel: () => exportToExcel(children.map((c) => ({ code: c.childCode, name: c.displayName, schedule: c.careSchedule, status: c.enrollmentStatus })), 'Children', 'child-directory'),
    },
    {
      title: 'Attendance Summary Report',
      count: `${attendance.length} sessions`,
      onPDF: () =>
        generateOperationsTablePDF(
          'Attendance Summary Report',
          ['Date', 'Child ID', 'In', 'Out', 'Status'],
          attendance.slice(0, 150).map((a) => [a.date, a.childId, a.checkInTime ?? '—', a.checkOutTime ?? '—', a.status]),
          'attendance-report.pdf'
        ),
      onCSV: () => exportToCSV(attendance.slice(0, 300).map((a) => ({ date: a.date, childId: a.childId, in: a.checkInTime, out: a.checkOutTime, status: a.status })), 'attendance-report'),
      onExcel: () => exportToExcel(attendance.slice(0, 300).map((a) => ({ date: a.date, childId: a.childId, in: a.checkInTime, out: a.checkOutTime, status: a.status })), 'Attendance', 'attendance-report'),
    },
    {
      title: 'Financial Fee Demands Report',
      count: `${demands.length} invoices`,
      onPDF: () =>
        generateOperationsTablePDF(
          'Fee Demands Report',
          ['Invoice', 'Child ID', 'Gross (INR)', 'Paid (INR)', 'Status'],
          demands.map((d) => [d.invoiceNumber, d.childId, d.grossAmountPaise / 100, d.paidAmountPaise / 100, d.status]),
          'finance-report.pdf'
        ),
      onCSV: () => exportToCSV(demands.map((d) => ({ invoice: d.invoiceNumber, childId: d.childId, gross: d.grossAmountPaise / 100, paid: d.paidAmountPaise / 100, status: d.status })), 'finance-report'),
      onExcel: () => exportToExcel(demands.map((d) => ({ invoice: d.invoiceNumber, childId: d.childId, gross: d.grossAmountPaise / 100, paid: d.paidAmountPaise / 100, status: d.status })), 'Finance', 'finance-report'),
    },
    {
      title: 'Staff Roster Report',
      count: `${staff.length} staff`,
      onPDF: () =>
        generateOperationsTablePDF(
          'Staff Roster Report',
          ['Code', 'Name', 'Role', 'Shift', 'Today'],
          staff.map((s) => [s.staffCode, s.name, s.role, s.shiftName, s.attendanceToday]),
          'staff-report.pdf'
        ),
      onCSV: () => exportToCSV(staff.map((s) => ({ code: s.staffCode, name: s.name, role: s.role, shift: s.shiftName, today: s.attendanceToday })), 'staff-report'),
      onExcel: () => exportToExcel(staff.map((s) => ({ code: s.staffCode, name: s.name, role: s.role, shift: s.shiftName, today: s.attendanceToday })), 'Staff', 'staff-report'),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Reports & Analytics Hub" description="Export real local IndexedDB records as PDF, CSV, or Excel." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((r) => (
          <Card key={r.title} className="p-5 space-y-3">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <h3 className="font-bold font-heading text-sm">{r.title}</h3>
                <p className="text-xs text-muted-foreground">{r.count}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={r.onPDF}><Download className="w-3.5 h-3.5" /> PDF</Button>
              <Button size="sm" variant="outline" onClick={r.onCSV}>CSV</Button>
              <Button size="sm" variant="outline" onClick={r.onExcel}>Excel</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
