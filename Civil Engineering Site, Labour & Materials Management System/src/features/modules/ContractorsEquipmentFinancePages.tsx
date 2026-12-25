import { type ColumnDef } from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import { IndianRupee, TrendingUp, Wallet } from 'lucide-react';
import { CrudModulePage } from '../../components/common/CrudModulePage';
import { KpiCard } from '../../components/ui/KpiCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { db } from '../../database/db';
import type {
  ClientInvoice,
  Contractor,
  ContractorBill,
  Equipment,
  EquipmentUsageLog,
  FuelLog,
  MaintenanceRecord,
  PettyCashTransaction,
  SiteBudget,
  SiteExpense,
  SupplierBill,
  ToolRecord,
  WorkOrder,
} from '../../types/models';
import { formatDate, formatINR, formatINRCompact } from '../../utils/format';

export function ContractorsPage() {
  const data = useLiveQuery(() => db.contractors.toArray(), []) ?? [];
  const columns: ColumnDef<Contractor, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Contractor' },
    { accessorKey: 'tradeCategory', header: 'Trade' },
    { accessorKey: 'workOrderValue', header: 'WO Value', cell: ({ getValue }) => <span className="tabular-nums">{formatINRCompact(Number(getValue()))}</span> },
    { accessorKey: 'certifiedValue', header: 'Certified', cell: ({ getValue }) => <span className="tabular-nums">{formatINRCompact(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Outstanding', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-amber-600">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<Contractor>
      title="Contractors & Subcontractors"
      description="Manage labour, masonry, shuttering, reinforcement, MEP, and finishing subcontractors."
      entityName="Contractor"
      refPrefix="CON"
      table={db.contractors}
      data={data}
      columns={columns}
      hasSiteFilter={false}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Name', key: 'name' }, { header: 'Trade', key: 'trade' }, { header: 'WO Value', key: 'wo' }, { header: 'Outstanding', key: 'out' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, trade: r.tradeCategory, wo: r.workOrderValue, out: r.outstandingAmount })}
      fields={[
        { name: 'name', label: 'Contractor Name', type: 'text', required: true },
        { name: 'contractorType', label: 'Type', type: 'text', defaultValue: 'Civil contractor' },
        { name: 'tradeCategory', label: 'Trade Category', type: 'text', required: true },
        { name: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
        { name: 'mobile', label: 'Mobile', type: 'text', required: true },
        { name: 'retentionPct', label: 'Retention %', type: 'number', defaultValue: 5 },
      ]}
      beforeSave={(v) => ({ ...v, companyName: v.name, email: 'contractor@demo.example', gstin: '33AABCC0000D1Z0', paymentTerms: 'RA Bill · Net 15 Days', assignedSiteIds: [], workOrderValue: 0, certifiedValue: 0, paidAmount: 0, outstandingAmount: 0, status: 'active' })}
    />
  );
}

export function WorkOrdersPage() {
  const data = useLiveQuery(() => db.workOrders.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const contractors = useLiveQuery(() => db.contractors.toArray(), []) ?? [];
  const cName = (id: string) => contractors.find((c) => c.id === id)?.name ?? '—';
  const columns: ColumnDef<WorkOrder, unknown>[] = [
    { accessorKey: 'code', header: 'WO No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'contractorId', header: 'Contractor', cell: ({ row }) => cName(row.original.contractorId) },
    { accessorKey: 'scopeDescription', header: 'Scope' },
    { id: 'qty', header: 'Cert / Ord', cell: ({ row }) => <span className="font-mono-tech">{row.original.certifiedQty}/{row.original.orderedQty} {row.original.unit}</span> },
    { accessorKey: 'totalValue', header: 'Value', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<WorkOrder>
      title="Contractor Work Orders"
      description="Track approved scope, executed quantities, and certified quantities separately."
      entityName="Work Order"
      refPrefix="WO"
      table={db.workOrders}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      exportColumns={[{ header: 'WO No', key: 'code' }, { header: 'Contractor', key: 'con' }, { header: 'Value', key: 'val' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, con: cName(r.contractorId), val: r.totalValue, status: r.status })}
      disableCreate
    />
  );
}

export function ContractorBillsPage() {
  const data = useLiveQuery(() => db.contractorBills.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const contractors = useLiveQuery(() => db.contractors.toArray(), []) ?? [];
  const cName = (id: string) => contractors.find((c) => c.id === id)?.name ?? '—';
  const columns: ColumnDef<ContractorBill, unknown>[] = [
    { accessorKey: 'code', header: 'Bill No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'contractorId', header: 'Contractor', cell: ({ row }) => cName(row.original.contractorId) },
    { accessorKey: 'periodLabel', header: 'Period' },
    { accessorKey: 'grossAmount', header: 'Gross', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'retentionAmount', header: 'Retention', cell: ({ getValue }) => <span className="tabular-nums text-amber-600">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'netPayable', header: 'Net Payable', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Outstanding', cell: ({ getValue }) => <span className="tabular-nums text-red-600 font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<ContractorBill>
      title="Contractor Bills & Payments"
      description="RA bills linked to certified quantities with retention, advance recovery, and tax calculations."
      entityName="Contractor Bill"
      refPrefix="CB"
      table={db.contractorBills}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      exportColumns={[{ header: 'Bill No', key: 'code' }, { header: 'Contractor', key: 'con' }, { header: 'Net Payable', key: 'net' }, { header: 'Outstanding', key: 'out' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, con: cName(r.contractorId), net: r.netPayable, out: r.outstandingAmount, status: r.status })}
      disableCreate
    />
  );
}

export function EquipmentPage() {
  const data = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<Equipment, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Equipment', cell: ({ row }) => <div><p className="font-semibold text-text">{row.original.name}</p><p className="text-[11px] text-text-secondary">{row.original.brandModel}</p></div> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'ownershipType', header: 'Ownership', cell: ({ getValue }) => <span className="capitalize">{String(getValue())}</span> },
    { accessorKey: 'operatorName', header: 'Operator' },
    { accessorKey: 'currentMeterHours', header: 'Meter (hrs)', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}h</span> },
    { accessorKey: 'nextMaintenanceDate', header: 'Next Maint.', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<Equipment>
      title="Equipment & Machinery Master"
      description="Track owned and rented construction plant, assigned operators, meter readings, and maintenance dates."
      entityName="Equipment"
      refPrefix="EQP"
      table={db.equipment}
      data={data}
      columns={columns}
      sites={sites}
      statusOptions={['available', 'allocated', 'operating', 'idle', 'under_maintenance', 'breakdown']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Name', key: 'name' }, { header: 'Category', key: 'cat' }, { header: 'Ownership', key: 'own' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, cat: r.category, own: r.ownershipType, status: r.status })}
      fields={[
        { name: 'name', label: 'Equipment Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        { name: 'brandModel', label: 'Brand / Model', type: 'text', required: true },
        { name: 'ownershipType', label: 'Ownership', type: 'select', defaultValue: 'owned', options: ['owned', 'rented'].map((v) => ({ value: v, label: v })) },
        { name: 'siteId', label: 'Assigned Site', type: 'select' },
        { name: 'operatorName', label: 'Operator Name', type: 'text' },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'available', options: ['available', 'allocated', 'operating', 'under_maintenance'].map((v) => ({ value: v, label: v })) },
      ]}
      beforeSave={(v) => ({ ...v, fuelType: 'Diesel', currentMeterHours: 0, nextMaintenanceDate: new Date().toISOString().slice(0, 10), usageHoursTotal: 0 })}
    />
  );
}

export function EquipmentUsagePage() {
  const data = useLiveQuery(() => db.equipmentUsage.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const eqp = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const eName = (id: string) => eqp.find((e) => e.id === id)?.name ?? '—';
  const columns: ColumnDef<EquipmentUsageLog, unknown>[] = [
    { accessorKey: 'code', header: 'Log No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'usageDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'equipmentId', header: 'Equipment', cell: ({ row }) => eName(row.original.equipmentId) },
    { accessorKey: 'operatingHours', header: 'Op. Hrs', cell: ({ getValue }) => <span className="font-mono-tech font-semibold">{String(getValue())}h</span> },
    { accessorKey: 'idleHours', header: 'Idle Hrs', cell: ({ getValue }) => <span className="font-mono-tech text-text-secondary">{String(getValue())}h</span> },
    { accessorKey: 'rentalCost', header: 'Rental Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
  ];
  return (
    <CrudModulePage<EquipmentUsageLog>
      title="Equipment Usage Logs"
      description="Meter-based operating hours, idle hours, and rental cost tracking."
      entityName="Usage Log"
      refPrefix="EQU"
      table={db.equipmentUsage}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Equipment', key: 'eqp' }, { header: 'Op Hrs', key: 'op' }, { header: 'Rental', key: 'rent' }]}
      getExportRow={(r) => ({ code: r.code, date: r.usageDate, eqp: eName(r.equipmentId), op: r.operatingHours, rent: r.rentalCost })}
      disableCreate
    />
  );
}

export function ToolsPage() {
  const data = useLiveQuery(() => db.tools.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<ToolRecord, unknown>[] = [
    { accessorKey: 'code', header: 'Tool Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Tool Name' },
    { accessorKey: 'totalQty', header: 'Total', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'availableQty', header: 'Available', cell: ({ getValue }) => <span className="font-mono-tech text-emerald-700 font-semibold">{String(getValue())}</span> },
    { accessorKey: 'issuedQty', header: 'Issued', cell: ({ getValue }) => <span className="font-mono-tech text-sky-700">{String(getValue())}</span> },
    { accessorKey: 'damagedQty', header: 'Damaged', cell: ({ getValue }) => <span className="font-mono-tech text-red-600">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<ToolRecord>
      title="Reusable Tools Issue Register"
      description="Track returnable hand tools and power tools separately from consumable materials."
      entityName="Tool"
      refPrefix="TOOL"
      table={db.tools}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Tool', key: 'name' }, { header: 'Total', key: 'tot' }, { header: 'Available', key: 'avail' }, { header: 'Issued', key: 'iss' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, tot: r.totalQty, avail: r.availableQty, iss: r.issuedQty, status: r.status })}
      disableCreate
    />
  );
}

export function FuelLogsPage() {
  const data = useLiveQuery(() => db.fuelLogs.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const eqp = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const eName = (id: string) => eqp.find((e) => e.id === id)?.name ?? '—';
  const columns: ColumnDef<FuelLog, unknown>[] = [
    { accessorKey: 'code', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'logDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'equipmentId', header: 'Equipment', cell: ({ row }) => eName(row.original.equipmentId) },
    { accessorKey: 'quantityLitres', header: 'Litres', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())} L</span> },
    { accessorKey: 'totalCost', header: 'Total Cost', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'meterReading', header: 'Meter', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}h</span> },
  ];
  return (
    <CrudModulePage<FuelLog>
      title="Equipment Fuel Logs"
      description="Track diesel consumption, fuel cost, and meter readings across site machinery."
      entityName="Fuel Log"
      refPrefix="FUEL"
      table={db.fuelLogs}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Equipment', key: 'eqp' }, { header: 'Litres', key: 'l' }, { header: 'Cost', key: 'cost' }]}
      getExportRow={(r) => ({ code: r.code, date: r.logDate, eqp: eName(r.equipmentId), l: r.quantityLitres, cost: r.totalCost })}
      disableCreate
    />
  );
}

export function MaintenancePage() {
  const data = useLiveQuery(() => db.maintenance.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const eqp = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const eName = (id: string) => eqp.find((e) => e.id === id)?.name ?? '—';
  const columns: ColumnDef<MaintenanceRecord, unknown>[] = [
    { accessorKey: 'code', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'equipmentId', header: 'Equipment', cell: ({ row }) => eName(row.original.equipmentId) },
    { accessorKey: 'maintenanceType', header: 'Type' },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalCost', header: 'Cost', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<MaintenanceRecord>
      title="Equipment Maintenance"
      description="Preventive and breakdown service schedules with spare parts and labour costs."
      entityName="Maintenance"
      refPrefix="MNT"
      table={db.maintenance}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      approveStatus="completed"
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Equipment', key: 'eqp' }, { header: 'Type', key: 'type' }, { header: 'Cost', key: 'cost' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, eqp: eName(r.equipmentId), type: r.maintenanceType, cost: r.totalCost, status: r.status })}
      disableCreate
    />
  );
}

export function FinancialOverviewPage() {
  const budgets = useLiveQuery(() => db.siteBudgets.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.siteExpenses.toArray(), []) ?? [];
  const wages = useLiveQuery(() => db.wageSettlements.toArray(), []) ?? [];
  const cons = useLiveQuery(() => db.materialConsumptions.toArray(), []) ?? [];
  const supplierBills = useLiveQuery(() => db.supplierBills.toArray(), []) ?? [];
  const contractorBills = useLiveQuery(() => db.contractorBills.toArray(), []) ?? [];
  const clientInvoices = useLiveQuery(() => db.clientInvoices.toArray(), []) ?? [];

  const totalBudget = budgets.reduce((s, b) => s + b.revisedBudget, 0);
  const actualRecognized = budgets.reduce((s, b) => s + b.recognizedActual, 0);
  const totalLabour = wages.reduce((s, w) => s + w.netPayable, 0);
  const totalMat = cons.reduce((s, c) => s + c.totalCost, 0);
  const totalExp = expenses.reduce((s, e) => s + e.totalAmount, 0);
  const supPayable = supplierBills.reduce((s, b) => s + b.outstandingAmount, 0);
  const conPayable = contractorBills.reduce((s, b) => s + b.outstandingAmount, 0);
  const cliCollected = clientInvoices.reduce((s, i) => s + i.collectedAmount, 0);

  return (
    <div className="space-y-4">
      <PageHeader title="Site Financial Overview & Cost Analysis" description="Distinguishes approved budget, recognized cost, open commitments, payables, and cash collections." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Total Revised Budget" value={formatINRCompact(totalBudget)} icon={Wallet} tone="teal" />
        <KpiCard label="Recognized Actual Cost" value={formatINRCompact(actualRecognized)} icon={TrendingUp} tone="orange" />
        <KpiCard label="Direct Labour Wages" value={formatINRCompact(totalLabour)} icon={IndianRupee} tone="sky" />
        <KpiCard label="Material Consumed" value={formatINRCompact(totalMat)} icon={IndianRupee} tone="emerald" />
        <KpiCard label="Site Overhead Exp." value={formatINRCompact(totalExp)} icon={IndianRupee} tone="slate" />
        <KpiCard label="Supplier Payables" value={formatINRCompact(supPayable)} icon={IndianRupee} tone="red" />
        <KpiCard label="Contractor Payables" value={formatINRCompact(conPayable)} icon={IndianRupee} tone="amber" />
        <KpiCard label="Client Collections" value={formatINRCompact(cliCollected)} icon={IndianRupee} tone="emerald" />
      </div>
      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface-muted/80 border-b border-border text-[11px] uppercase text-text-secondary">
            <tr>
              <th className="px-3.5 py-2.5">Budget Category</th>
              <th className="px-3 py-2.5 text-right">Revised Budget</th>
              <th className="px-3 py-2.5 text-right">Actual Cost</th>
              <th className="px-3 py-2.5 text-right">Commitments</th>
              <th className="px-3.5 py-2.5 text-right">Remaining</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {budgets.slice(0, 15).map((b) => (
              <tr key={b.id} className="hover:bg-surface-muted/40">
                <td className="px-3.5 py-2.5 font-medium text-text">{b.category} <span className="text-[10px] text-text-secondary font-mono-tech">({b.code})</span></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(b.revisedBudget)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{formatINR(b.recognizedActual)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-amber-600">{formatINR(b.openCommitments)}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums font-bold text-emerald-700 dark:text-emerald-400">{formatINR(b.revisedBudget - b.recognizedActual)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SiteBudgetsPage() {
  const data = useLiveQuery(() => db.siteBudgets.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const sName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';
  const columns: ColumnDef<SiteBudget, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'siteId', header: 'Site', cell: ({ row }) => sName(row.original.siteId) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'revisedBudget', header: 'Revised Budget', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'recognizedActual', header: 'Actual Cost', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { id: 'rem', header: 'Remaining', cell: ({ row }) => <span className="tabular-nums text-emerald-700 font-semibold">{formatINR(row.original.revisedBudget - row.original.recognizedActual)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SiteBudget>
      title="Site Budgets & Revisions"
      description="Category-level site budgets with approved revisions, actuals, and commitments."
      entityName="Budget"
      refPrefix="BDG"
      table={db.siteBudgets}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Site', key: 'site' }, { header: 'Category', key: 'cat' }, { header: 'Budget', key: 'bdg' }, { header: 'Actual', key: 'act' }]}
      getExportRow={(r) => ({ code: r.code, site: sName(r.siteId), cat: r.category, bdg: r.revisedBudget, act: r.recognizedActual })}
      disableCreate
    />
  );
}

export function SiteExpensesPage() {
  const data = useLiveQuery(() => db.siteExpenses.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<SiteExpense, unknown>[] = [
    { accessorKey: 'code', header: 'Voucher', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'expenseDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'paymentMethod', header: 'Method' },
    { accessorKey: 'totalAmount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SiteExpense>
      title="Daily Site Expenses"
      description="Record transportation, electricity, water tankers, accommodation, testing, and site overheads."
      entityName="Expense"
      refPrefix="EXP"
      table={db.siteExpenses}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      exportColumns={[{ header: 'Voucher', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Category', key: 'cat' }, { header: 'Description', key: 'desc' }, { header: 'Amount', key: 'amt' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, date: r.expenseDate, cat: r.category, desc: r.description, amt: r.totalAmount, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'expenseDate', label: 'Date', type: 'date', required: true },
        { name: 'category', label: 'Category', type: 'select', required: true, options: ['Transportation', 'Site electricity', 'Water supply', 'Labour accommodation', 'Food allowance', 'Safety supplies', 'Quality testing', 'Site cleaning', 'Miscellaneous'].map((v) => ({ value: v, label: v })) },
        { name: 'amount', label: 'Amount (INR)', type: 'number', required: true, min: 1 },
        { name: 'paymentMethod', label: 'Payment Method', type: 'select', defaultValue: 'Petty Cash', options: ['Petty Cash', 'Cash', 'UPI', 'Bank Transfer', 'Cheque'].map((v) => ({ value: v, label: v })) },
        { name: 'description', label: 'Description', type: 'textarea', required: true },
      ]}
      beforeSave={(v) => ({ ...v, taxAmount: 0, totalAmount: Number(v.amount || 0), recordedBy: 'Site Engineer', status: 'submitted' })}
    />
  );
}

export function PettyCashPage() {
  const data = useLiveQuery(() => db.pettyCash.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const columns: ColumnDef<PettyCashTransaction, unknown>[] = [
    { accessorKey: 'code', header: 'Ref', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'txDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'txType', header: 'Type', cell: ({ getValue }) => <StatusBadge status="planned" label={String(getValue()).replace(/_/g, ' ')} /> },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'cashIn', header: 'Cash In', cell: ({ getValue }) => <span className="tabular-nums text-emerald-700">{Number(getValue()) > 0 ? formatINR(Number(getValue())) : '—'}</span> },
    { accessorKey: 'cashOut', header: 'Cash Out', cell: ({ getValue }) => <span className="tabular-nums text-red-600">{Number(getValue()) > 0 ? formatINR(Number(getValue())) : '—'}</span> },
    { accessorKey: 'runningBalance', header: 'Balance', cell: ({ getValue }) => <span className="tabular-nums font-bold">{formatINR(Number(getValue()))}</span> },
  ];
  return (
    <CrudModulePage<PettyCashTransaction>
      title="Site Petty Cash Book"
      description="Opening float, replenishments (not counted as expenses), and daily cash disbursements."
      entityName="Petty Cash"
      refPrefix="PC"
      table={db.pettyCash}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Ref', key: 'code' }, { header: 'Date', key: 'date' }, { header: 'Type', key: 'type' }, { header: 'In', key: 'in' }, { header: 'Out', key: 'out' }, { header: 'Balance', key: 'bal' }]}
      getExportRow={(r) => ({ code: r.code, date: r.txDate, type: r.txType, in: r.cashIn, out: r.cashOut, bal: r.runningBalance })}
      disableCreate
    />
  );
}

export function SupplierBillsPage() {
  const data = useLiveQuery(() => db.supplierBills.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const sName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? '—';
  const columns: ColumnDef<SupplierBill, unknown>[] = [
    { accessorKey: 'code', header: 'Bill No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'invoiceRef', header: 'Invoice Ref' },
    { accessorKey: 'supplierId', header: 'Supplier', cell: ({ row }) => sName(row.original.supplierId) },
    { accessorKey: 'billedAmount', header: 'Billed', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Payable', cell: ({ getValue }) => <span className="tabular-nums text-red-600 font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'matchStatus', header: '3-Way Match', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<SupplierBill>
      title="Supplier Bills & 3-Way Match"
      description="Compare PO, GRN, and Supplier Invoice amounts to catch billing exceptions before payment."
      entityName="Supplier Bill"
      refPrefix="SB"
      table={db.supplierBills}
      data={data}
      columns={columns}
      sites={sites}
      canApprove
      exportColumns={[{ header: 'Bill', key: 'code' }, { header: 'Invoice', key: 'inv' }, { header: 'Supplier', key: 'sup' }, { header: 'Billed', key: 'amt' }, { header: 'Match', key: 'match' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, inv: r.invoiceRef, sup: sName(r.supplierId), amt: r.billedAmount, match: r.matchStatus, status: r.status })}
      disableCreate
    />
  );
}

export function ClientPaymentsPage() {
  const data = useLiveQuery(() => db.clientInvoices.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cName = (id: string) => clients.find((c) => c.id === id)?.name ?? '—';
  const columns: ColumnDef<ClientInvoice, unknown>[] = [
    { accessorKey: 'code', header: 'Invoice No.', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => cName(row.original.clientId) },
    { accessorKey: 'milestoneLabel', header: 'Milestone' },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'collectedAmount', header: 'Collected', cell: ({ getValue }) => <span className="tabular-nums text-emerald-700">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Due', cell: ({ getValue }) => <span className="tabular-nums text-amber-600 font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <CrudModulePage<ClientInvoice>
      title="Client Invoices & Payment Records"
      description="Milestone billing statements, recorded collections, and outstanding client receivables."
      entityName="Client Invoice"
      refPrefix="CINV"
      table={db.clientInvoices}
      data={data}
      columns={columns}
      sites={sites}
      exportColumns={[{ header: 'Invoice', key: 'code' }, { header: 'Client', key: 'cli' }, { header: 'Total', key: 'tot' }, { header: 'Collected', key: 'col' }, { header: 'Due', key: 'due' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, cli: cName(r.clientId), tot: r.totalAmount, col: r.collectedAmount, due: r.outstandingAmount, status: r.status })}
      disableCreate
    />
  );
}
