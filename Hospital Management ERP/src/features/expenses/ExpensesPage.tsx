import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import type { Expense, PaymentMethod } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR, toPaise } from '@/utils/money';

export const ExpensesPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);
  const [category, setCategory] = useState<Expense['category']>('Administrative Expenses');
  const [desc, setDesc] = useState('');
  const [amountRupees, setAmountRupees] = useState(2500);
  const [payee, setPayee] = useState('Demo Utility / Payee');
  const [method, setMethod] = useState<PaymentMethod>('Bank Transfer — Simulated');

  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []);
  if (!expenses) return <LoadingSkeleton rows={5} />;

  const rows = expenses
    .filter((e) => selectedBranchId === 'all' || e.branchId === selectedBranchId)
    .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));

  const paidTotal = rows.filter((e) => e.status === 'Paid').reduce((s, e) => s + e.amountPaise, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) return;
    const now = new Date().toISOString();
    const ref = await generateNextReference('expense');
    await db.expenses.add({
      id: crypto.randomUUID(),
      referenceNumber: ref,
      category,
      description: desc.trim(),
      expenseDate: now.slice(0, 10),
      amountPaise: toPaise(amountRupees),
      payee,
      paymentMethod: method,
      branchId: effectiveBranchId,
      status: 'Pending Approval',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    });
    toast.success(`Submitted expense ${ref}`);
    setNewOpen(false);
    setDesc('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expense Management"
        description={`Only Paid expenses enter cash-outflow summaries. Total Paid Outflow: ${formatINR(paidTotal)}.`}
        actions={
          can('expenses', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Expense
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Expense #</th><th className="py-2 text-left">Category</th><th className="py-2 text-left">Description</th><th className="py-2 text-left">Date</th><th className="py-2 text-right">Amount</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Actions</th></tr></thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((e) => (
                <tr key={e.id}>
                  <td className="py-2 font-mono">{e.referenceNumber}</td>
                  <td className="py-2">{e.category}</td>
                  <td className="py-2">{e.description}</td>
                  <td className="py-2">{e.expenseDate}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(e.amountPaise)}</td>
                  <td className="py-2"><StatusBadge status={e.status} /></td>
                  <td className="py-2 flex gap-1">
                    {e.status === 'Pending Approval' && can('expenses', 'approve') && (
                      <Button size="sm" variant="outline" onClick={() => db.expenses.update(e.id, { status: 'Approved', approvedBy: actor.name })}>
                        Approve
                      </Button>
                    )}
                    {e.status === 'Approved' && can('expenses', 'edit') && (
                      <Button size="sm" onClick={() => db.expenses.update(e.id, { status: 'Paid', paidAt: new Date().toISOString() })}>
                        Mark Paid
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Demo Expense</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as Expense['category'])}>
                {['Salaries', 'Rent', 'Electricity', 'Water', 'Maintenance', 'Medical Supplies', 'General Supplies', 'Equipment', 'Housekeeping', 'Transportation', 'Administrative Expenses'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div><Label required>Description</Label><Input value={desc} onChange={(e) => setDesc(e.target.value)} required /></div>
            <div><Label required>Amount (INR)</Label><Input type="number" min="1" value={amountRupees} onChange={(e) => setAmountRupees(Number(e.target.value))} required /></div>
            <div><Label>Payee</Label><Input value={payee} onChange={(e) => setPayee(e.target.value)} /></div>
            <div>
              <Label>Method</Label>
              <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer — Simulated">Bank Transfer — Simulated</option>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Submit Expense</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
