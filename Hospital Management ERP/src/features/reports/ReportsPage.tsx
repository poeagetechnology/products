import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { subDays, format } from 'date-fns';
import { Download } from 'lucide-react';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Select } from '@/components/ui/FormControls';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { exportRowsToCsv, exportRowsToExcel, exportRowsToPdf } from '@/utils/exporters';
import { formatINR } from '@/utils/money';
import { todayIsoDate } from '@/utils/format';

type ReportCategory =
  | 'patient'
  | 'appointment'
  | 'opd'
  | 'ipd'
  | 'diagnostic'
  | 'pharmacy'
  | 'financial'
  | 'hr'
  | 'operations';

export const ReportsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { selectedBranchId, branches, hospitalProfile, can } = useAppContext();

  const [category, setCategory] = useState<ReportCategory>(
    (searchParams.get('category') as ReportCategory) || 'financial'
  );
  const [startDate, setStartDate] = useState(() => format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(todayIsoDate());
  const [branchFilter, setBranchFilter] = useState(selectedBranchId);

  const data = useLiveQuery(async () => {
    const [
      patients,
      appointments,
      encounters,
      admissions,
      labRequests,
      imagingRequests,
      pharmacySales,
      invoices,
      payments,
      expenses,
      employees,
      payroll,
      assets,
      housekeeping,
    ] = await Promise.all([
      db.patients.toArray(),
      db.appointments.toArray(),
      db.encounters.toArray(),
      db.admissions.toArray(),
      db.labRequests.toArray(),
      db.imagingRequests.toArray(),
      db.pharmacySales.toArray(),
      db.invoices.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.employees.toArray(),
      db.payrollRecords.toArray(),
      db.assets.toArray(),
      db.housekeepingTasks.toArray(),
    ]);
    return {
      patients,
      appointments,
      encounters,
      admissions,
      labRequests,
      imagingRequests,
      pharmacySales,
      invoices,
      payments,
      expenses,
      employees,
      payroll,
      assets,
      housekeeping,
    };
  }, []);

  const reportData = useMemo(() => {
    if (!data) return { title: '', columns: [] as Array<{ header: string; key: string }>, rows: [] as Record<string, string | number>[], chart: [] as Array<{ name: string; value: number }> };

    const brMatch = <T extends { branchId?: string }>(items: T[]) =>
      branchFilter === 'all' ? items : items.filter((i) => i.branchId === branchFilter);
    const inRange = (d: string) => d >= startDate && d <= endDate;

    switch (category) {
      case 'patient': {
        const list = brMatch(data.patients).filter((p) => inRange(p.registrationDate));
        const byCity = new Map<string, number>();
        list.forEach((p) => byCity.set(p.city, (byCity.get(p.city) ?? 0) + 1));
        return {
          title: 'Patient Registrations & Demographics Report',
          columns: [
            { header: 'UHID', key: 'ref' },
            { header: 'Patient Name', key: 'name' },
            { header: 'Gender', key: 'gender' },
            { header: 'City', key: 'city' },
            { header: 'Reg Date', key: 'date' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((p) => ({
            ref: p.referenceNumber,
            name: p.fullName,
            gender: p.gender,
            city: p.city,
            date: p.registrationDate,
            status: p.status,
          })) as Record<string, string | number>[],
          chart: Array.from(byCity.entries()).map(([name, value]) => ({ name, value })),
        };
      }
      case 'appointment': {
        const list = brMatch(data.appointments).filter((a) => inRange(a.appointmentDate));
        const byStatus = new Map<string, number>();
        list.forEach((a) => byStatus.set(a.status, (byStatus.get(a.status) ?? 0) + 1));
        return {
          title: 'Appointment Analysis & Completion Report',
          columns: [
            { header: 'Appointment #', key: 'ref' },
            { header: 'Date', key: 'date' },
            { header: 'Time', key: 'time' },
            { header: 'Visit Type', key: 'type' },
            { header: 'Source', key: 'source' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((a) => ({
            ref: a.referenceNumber,
            date: a.appointmentDate,
            time: a.startTime,
            type: a.visitType,
            source: a.bookingSource,
            status: a.status,
          })),
          chart: Array.from(byStatus.entries()).map(([name, value]) => ({ name, value })),
        };
      }
      case 'opd': {
        const list = brMatch(data.encounters).filter((e) => inRange(e.visitDate));
        const byStatus = new Map<string, number>();
        list.forEach((e) => byStatus.set(e.status, (byStatus.get(e.status) ?? 0) + 1));
        return {
          title: 'OPD Encounters Register',
          columns: [
            { header: 'OPD #', key: 'ref' },
            { header: 'Token', key: 'token' },
            { header: 'Visit Date', key: 'date' },
            { header: 'Visit Type', key: 'type' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((e) => ({
            ref: e.referenceNumber,
            token: e.queueToken,
            date: e.visitDate,
            type: e.visitType,
            status: e.status,
          })),
          chart: Array.from(byStatus.entries()).map(([name, value]) => ({ name, value })),
        };
      }
      case 'ipd': {
        const list = brMatch(data.admissions).filter((a) => inRange(a.admissionDateTime.slice(0, 10)));
        const byStatus = new Map<string, number>();
        list.forEach((a) => byStatus.set(a.status, (byStatus.get(a.status) ?? 0) + 1));
        return {
          title: 'Inpatient Admissions & Utilization Report',
          columns: [
            { header: 'Admission #', key: 'ref' },
            { header: 'Admission Date', key: 'date' },
            { header: 'Type', key: 'type' },
            { header: 'Room Category', key: 'cat' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((a) => ({
            ref: a.referenceNumber,
            date: a.admissionDateTime.slice(0, 10),
            type: a.admissionType,
            cat: a.roomCategory,
            status: a.status,
          })),
          chart: Array.from(byStatus.entries()).map(([name, value]) => ({ name, value })),
        };
      }
      case 'diagnostic': {
        const list = brMatch(data.labRequests).filter((l) => inRange(l.requestDate));
        const byStatus = new Map<string, number>();
        list.forEach((l) => byStatus.set(l.status, (byStatus.get(l.status) ?? 0) + 1));
        return {
          title: 'Diagnostic Laboratory & Imaging Summary',
          columns: [
            { header: 'Lab Request #', key: 'ref' },
            { header: 'Sample ID', key: 'sample' },
            { header: 'Date', key: 'date' },
            { header: 'Priority', key: 'priority' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((l) => ({
            ref: l.referenceNumber,
            sample: l.sampleId,
            date: l.requestDate,
            priority: l.priorityLabel,
            status: l.status,
          })),
          chart: Array.from(byStatus.entries()).map(([name, value]) => ({ name, value })),
        };
      }
      case 'pharmacy': {
        const list = brMatch(data.pharmacySales).filter((s) => inRange(s.saleDate));
        return {
          title: 'Pharmacy Sales & Dispensing Summary',
          columns: [
            { header: 'Sale #', key: 'ref' },
            { header: 'Date', key: 'date' },
            { header: 'Payment Method', key: 'method' },
            { header: 'Net Amount (INR)', key: 'amount' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((s) => ({
            ref: s.referenceNumber,
            date: s.saleDate,
            method: s.paymentMethod,
            amount: formatINR(s.netAmountPaise),
            status: s.status,
          })),
          chart: [{ name: 'Completed Sales', value: list.length }],
        };
      }
      case 'hr': {
        const list = brMatch(data.payroll);
        return {
          title: 'HR & Payroll Summary Report',
          columns: [
            { header: 'Employee ID', key: 'emp' },
            { header: 'Pay Period', key: 'period' },
            { header: 'Payable Days', key: 'days' },
            { header: 'Gross Pay', key: 'gross' },
            { header: 'Net Pay', key: 'net' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((p) => ({
            emp: data.employees.find((e) => e.id === p.employeeId)?.name ?? p.employeeId,
            period: p.payPeriod,
            days: p.payableDays,
            gross: formatINR(p.grossPayPaise),
            net: formatINR(p.netPayPaise),
            status: p.status,
          })),
          chart: [{ name: 'Payroll Records', value: list.length }],
        };
      }
      case 'operations': {
        const list = brMatch(data.housekeeping);
        const byStatus = new Map<string, number>();
        list.forEach((h) => byStatus.set(h.status, (byStatus.get(h.status) ?? 0) + 1));
        return {
          title: 'Hospital Operations & Housekeeping Report',
          columns: [
            { header: 'Task ID', key: 'ref' },
            { header: 'Area / Bed', key: 'area' },
            { header: 'Task Type', key: 'type' },
            { header: 'Status', key: 'status' },
          ],
          rows: list.map((h) => ({
            ref: h.referenceNumber,
            area: h.roomLabel ?? 'Ward Area',
            type: h.taskType,
            status: h.status,
          })),
          chart: Array.from(byStatus.entries()).map(([name, value]) => ({ name, value })),
        };
      }
      case 'financial':
      default: {
        const invs = brMatch(data.invoices).filter((i) => inRange(i.invoiceDate) && i.status !== 'Cancelled');
        const byMethod = new Map<string, number>();
        brMatch(data.payments)
          .filter((p) => inRange(p.paymentDate) && p.status === 'Completed')
          .forEach((p) => byMethod.set(p.paymentMethod, (byMethod.get(p.paymentMethod) ?? 0) + Math.round(p.amountPaise / 100)));
        return {
          title: 'Financial Billing & Collection Register',
          columns: [
            { header: 'Invoice #', key: 'ref' },
            { header: 'Date', key: 'date' },
            { header: 'Category', key: 'cat' },
            { header: 'Net Amount', key: 'net' },
            { header: 'Paid', key: 'paid' },
            { header: 'Balance', key: 'bal' },
            { header: 'Status', key: 'status' },
          ],
          rows: invs.map((i) => ({
            ref: i.referenceNumber,
            date: i.invoiceDate,
            cat: i.category,
            net: formatINR(i.netAmountPaise),
            paid: formatINR(i.paidAmountPaise),
            bal: formatINR(i.balancePaise),
            status: i.status,
          })),
          chart: Array.from(byMethod.entries()).map(([name, value]) => ({ name, value })),
        };
      }
    }
  }, [data, category, branchFilter, startDate, endDate]);

  if (!data) return <LoadingSkeleton rows={6} />;

  const filterSummary = `Range: ${startDate} to ${endDate} | Branch: ${branchFilter === 'all' ? 'All' : branches.find((b) => b.id === branchFilter)?.name ?? branchFilter}`;
  const exportCols = reportData.columns.map((c) => ({
    header: c.header,
    accessor: (r: Record<string, string | number>) => r[c.key] ?? '',
  }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics Centre"
        description="Filter-aware administrative reports derived directly from stored IndexedDB demonstration records."
        actions={
          can('reports', 'export') && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => exportRowsToCsv(`poeage-report-${category}`, exportCols, reportData.rows)}>
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => exportRowsToExcel(`poeage-report-${category}`, reportData.title, hospitalProfile.name, exportCols, reportData.rows, filterSummary)}>
                <Download className="h-3.5 w-3.5" /> Excel
              </Button>
              <Button size="sm" onClick={() => exportRowsToPdf(`poeage-report-${category}`, reportData.title, hospitalProfile.name, exportCols, reportData.rows, filterSummary)}>
                <Download className="h-3.5 w-3.5" /> PDF
              </Button>
            </div>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 flex flex-wrap items-end gap-3 text-xs">
          <div>
            <p className="mb-1 font-medium">Report Category</p>
            <Select value={category} onChange={(e) => setCategory(e.target.value as ReportCategory)} className="w-48">
              <option value="financial">Financial Reports</option>
              <option value="patient">Patient Reports</option>
              <option value="appointment">Appointment Reports</option>
              <option value="opd">OPD Reports</option>
              <option value="ipd">IPD Reports</option>
              <option value="diagnostic">Diagnostic Reports</option>
              <option value="pharmacy">Pharmacy Reports</option>
              <option value="hr">HR Reports</option>
              <option value="operations">Operations Reports</option>
            </Select>
          </div>
          <div>
            <p className="mb-1 font-medium">Branch</p>
            <Select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="w-44">
              <option value="all">All Branches</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </div>
          <div>
            <p className="mb-1 font-medium">From Date</p>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-36" />
          </div>
          <div>
            <p className="mb-1 font-medium">To Date</p>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-36" />
          </div>
        </CardContent>
      </Card>

      {reportData.chart.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">{reportData.title} — Distribution</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData.chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#087F8C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">{reportData.title} ({reportData.rows.length} rows)</CardTitle>
          <span className="text-[11px] text-muted-foreground">{filterSummary}</span>
        </CardHeader>
        <CardContent className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border text-muted-foreground">
                {reportData.columns.map((c) => (
                  <th key={c.key} className="py-2 px-2 text-left font-medium">{c.header}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {reportData.rows.slice(0, 100).map((r, idx) => (
                <tr key={idx}>
                  {reportData.columns.map((c) => (
                    <td key={c.key} className="py-2 px-2">
                      {(r as Record<string, string | number>)[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
