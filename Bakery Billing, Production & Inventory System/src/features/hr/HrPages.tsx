import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { AttendanceRecord, Branch, Employee, Equipment, LeaveRequest, PayrollRecord } from '@/types/models';
import { formatCurrency, formatDate } from '@/utils/format';

export const BranchesPage: React.FC = () => {
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const columns: ColumnDef<Branch, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'name', header: 'Branch Name' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'state', header: 'State' },
    { id: 'type', header: 'Facility Type', cell: ({ row }) => row.original.isCentralKitchen ? 'Central Kitchen + Retail' : 'Retail Outlet' },
    { accessorKey: 'workingHours', header: 'Hours' },
    { accessorKey: 'active', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Active' : 'Closed'} /> },
  ];
  return (
    <div>
      <PageHeader title="Branch Management" description="Central production kitchen and multi-branch retail outlet locations." />
      <DataTable data={branches} columns={columns} exportTitle="Branches" />
    </div>
  );
};

import { db } from '@/database/db';

export const EmployeesPage: React.FC = () => {
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const columns: ColumnDef<Employee, any>[] = [
    { accessorKey: 'empId', header: 'Emp ID' },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'shift', header: 'Assigned Shift' },
    { accessorKey: 'basicSalary', header: 'Basic Pay', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'active', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Active' : 'Closed'} /> },
  ];
  return (
    <div>
      <PageHeader title="Employee Directory" description="Fictional bakery staff records across production, decoration, POS, inventory, delivery, and administration." />
      <DataTable data={employees} columns={columns} exportTitle="Employees" />
    </div>
  );
};

export const AttendancePage: React.FC = () => {
  const rows = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const columns: ColumnDef<AttendanceRecord, any>[] = [
    { accessorKey: 'date', header: 'Date' },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'checkIn', header: 'Check In', cell: ({ getValue }) => getValue() || '—' },
    { accessorKey: 'checkOut', header: 'Check Out', cell: ({ getValue }) => getValue() || '—' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div>
      <PageHeader title="Attendance" description="Daily shift attendance log including early-morning central kitchen crews." />
      <DataTable data={rows} columns={columns} exportTitle="Attendance" />
    </div>
  );
};

export const LeavePage: React.FC = () => {
  const rows = useLiveQuery(() => db.leaveRequests.toArray(), []) ?? [];
  const columns: ColumnDef<LeaveRequest, any>[] = [
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'leaveType', header: 'Type' },
    { accessorKey: 'startDate', header: 'From' },
    { accessorKey: 'endDate', header: 'To' },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div>
      <PageHeader title="Leave Management" description="Track leave requests and approval status for bakery staff." />
      <DataTable data={rows} columns={columns} exportTitle="Leave Requests" />
    </div>
  );
};

export const PayrollPage: React.FC = () => {
  const rows = useLiveQuery(() => db.payroll.toArray(), []) ?? [];
  const columns: ColumnDef<PayrollRecord, any>[] = [
    { accessorKey: 'payrollRef', header: 'Ref #' },
    { accessorKey: 'month', header: 'Month' },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'grossPay', header: 'Gross Pay', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'deductions', header: 'Deductions', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'netPay', header: 'Net Pay', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div>
      <PageHeader title="Payroll (Demonstration)" description="Simulated monthly salary calculations. Does not claim statutory payroll compliance." />
      <DataTable data={rows} columns={columns} exportTitle="Payroll" />
    </div>
  );
};

export const EquipmentPage: React.FC = () => {
  const rows = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const columns: ColumnDef<Equipment, any>[] = [
    { accessorKey: 'assetId', header: 'Asset ID' },
    { accessorKey: 'name', header: 'Equipment Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'modelRef', header: 'Model' },
    { accessorKey: 'maintenanceDueDate', header: 'Maintenance Due', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'purchaseCost', header: 'Asset Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div>
      <PageHeader title="Equipment & Maintenance" description="Administrative asset registry and maintenance reminder schedule." />
      <DataTable data={rows} columns={columns} exportTitle="Equipment" />
    </div>
  );
};
