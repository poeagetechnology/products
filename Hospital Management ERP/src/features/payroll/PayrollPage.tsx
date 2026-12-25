import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { generateEmployeePayroll } from '@/domain/services/hrService';
import type { PayrollRecord } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { formatINR } from '@/utils/money';

export const PayrollPage: React.FC = () => {
  const { selectedBranchId, actor, can } = useAppContext();
  const [genOpen, setGenOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [payPeriod, setPayPeriod] = useState(() => format(new Date(), 'yyyy-MM'));
  const [unpaidDays, setUnpaidDays] = useState(0);
  const [printRec, setPrintRec] = useState<PayrollRecord | null>(null);

  const data = useLiveQuery(async () => {
    const [records, employees, departments] = await Promise.all([
      db.payrollRecords.toArray(),
      db.employees.toArray(),
      db.departments.toArray(),
    ]);
    return { records, employees, departments };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const empMap = new Map(data.employees.map((e) => [e.id, e]));
  const deptMap = new Map(data.departments.map((d) => [d.id, d.name]));

  const rows = data.records
    .filter((r) => selectedBranchId === 'all' || r.branchId === selectedBranchId)
    .sort((a, b) => b.payPeriod.localeCompare(a.payPeriod));

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return;
    try {
      const rec = await generateEmployeePayroll(
        { employeeId, payPeriod, unpaidLeaveDays: unpaidDays, finalize: false },
        actor
      );
      toast.success(`Generated demo payroll for ${rec.payPeriod}`);
      setGenOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payroll generation failed');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payroll Management (Demonstration)"
        description="Fictional salary calculation and payslips. Does not represent statutory PF, ESI, or tax compliance."
        actions={
          can('payroll', 'create') && (
            <Button size="sm" onClick={() => setGenOpen(true)}>
              <Plus className="h-4 w-4" /> Generate Demo Payroll
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Emp ID</th>
                <th className="py-2 text-left">Employee</th>
                <th className="py-2 text-left">Period</th>
                <th className="py-2 text-right">Basic</th>
                <th className="py-2 text-right">Allowances</th>
                <th className="py-2 text-right">Deductions</th>
                <th className="py-2 text-right">Net Pay</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((r) => {
                const emp = empMap.get(r.employeeId);
                return (
                  <tr key={r.id}>
                    <td className="py-2 font-mono">{emp?.referenceNumber ?? '—'}</td>
                    <td className="py-2 font-medium">{emp?.name ?? r.employeeId}</td>
                    <td className="py-2">{r.payPeriod}</td>
                    <td className="py-2 text-right">{formatINR(r.basicSalaryPaise)}</td>
                    <td className="py-2 text-right">{formatINR(r.allowancesPaise)}</td>
                    <td className="py-2 text-right">{formatINR(r.deductionsPaise)}</td>
                    <td className="py-2 text-right font-semibold">{formatINR(r.netPayPaise)}</td>
                    <td className="py-2"><StatusBadge status={r.status} /></td>
                    <td className="py-2 flex gap-1">
                      {r.status === 'Generated' && can('payroll', 'approve') && (
                        <Button size="sm" variant="outline" onClick={() => db.payrollRecords.update(r.id, { status: 'Approved' })}>
                          Approve
                        </Button>
                      )}
                      {r.status === 'Approved' && can('payroll', 'edit') && (
                        <Button size="sm" onClick={() => db.payrollRecords.update(r.id, { status: 'Marked Paid', paidAt: new Date().toISOString() })}>
                          Mark Paid
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setPrintRec(r)}>
                        <Printer className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Generate Demo Payroll</DialogTitle></DialogHeader>
          <form onSubmit={handleGenerate} className="space-y-3">
            <div>
              <Label required>Employee</Label>
              <Select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
                <option value="">Select employee...</option>
                {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.referenceNumber})</option>)}
              </Select>
            </div>
            <div><Label required>Pay Period (YYYY-MM)</Label><Input type="month" value={payPeriod} onChange={(e) => setPayPeriod(e.target.value)} required /></div>
            <div><Label>Unpaid Leave Days</Label><Input type="number" min={0} max={31} value={unpaidDays} onChange={(e) => setUnpaidDays(Number(e.target.value))} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setGenOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Generate</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {printRec && (
        <PrintDocumentDialog
          open={Boolean(printRec)}
          onOpenChange={(o) => !o && setPrintRec(null)}
          title="Demonstration Salary Payslip"
          referenceNumber={`${empMap.get(printRec.employeeId)?.referenceNumber ?? 'EMP'}-${printRec.payPeriod}`}
          watermarkText="DEMONSTRATION PAYSLIP — NOT A STATUTORY PAYROLL DOCUMENT"
        >
          <div className="space-y-2 text-xs">
            <p><strong>Employee:</strong> {empMap.get(printRec.employeeId)?.name} ({deptMap.get(empMap.get(printRec.employeeId)?.departmentId ?? '')})</p>
            <p><strong>Pay Period:</strong> {printRec.payPeriod} • Payable Days: {printRec.payableDays}</p>
            <div className="border-t pt-2 space-y-1 tabular-nums">
              <p>Basic Pay: {formatINR(printRec.basicSalaryPaise)}</p>
              <p>Allowances: {formatINR(printRec.allowancesPaise)}</p>
              <p>Gross Pay: {formatINR(printRec.grossPayPaise)}</p>
              <p>Deductions (Demo): {formatINR(printRec.deductionsPaise)}</p>
              <p className="text-sm font-bold pt-1">Net Pay: {formatINR(printRec.netPayPaise)}</p>
            </div>
          </div>
        </PrintDocumentDialog>
      )}
    </div>
  );
};
