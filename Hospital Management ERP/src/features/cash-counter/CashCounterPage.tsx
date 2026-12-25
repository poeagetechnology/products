import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR, toPaise } from '@/utils/money';

export const CashCounterPage: React.FC = () => {
  const { actor, can, effectiveBranchId } = useAppContext();
  const [counterId, setCounterId] = useState('ctr-1');
  const [openingRupees, setOpeningRupees] = useState(5000);
  const [countedRupees, setCountedRupees] = useState('');

  const data = useLiveQuery(async () => {
    const [counters, sessions] = await Promise.all([
      db.cashCounters.toArray(),
      db.cashCounterSessions.orderBy('openedAt').reverse().toArray(),
    ]);
    return { counters, sessions };
  }, []);

  if (!data) return <LoadingSkeleton rows={4} />;

  const counterMap = new Map(data.counters.map((c) => [c.id, c.name]));
  const openSession = data.sessions.find((s) => s.status === 'Open');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Cash Counter Management"
        description="Session opening, cash receipt tracking, and reconciliation closing."
      />

      {openSession ? (
        <Card>
          <CardHeader><CardTitle>Active Counter Session — {counterMap.get(openSession.counterId)}</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
              <div><p className="text-muted-foreground">Opening Balance</p><p className="font-bold text-base">{formatINR(openSession.openingBalancePaise)}</p></div>
              <div><p className="text-muted-foreground">Cash Receipts</p><p className="font-bold text-base text-success">{formatINR(openSession.cashReceiptsPaise)}</p></div>
              <div><p className="text-muted-foreground">Cash Expenses</p><p className="font-bold text-base">{formatINR(openSession.cashExpensesPaise)}</p></div>
              <div><p className="text-muted-foreground">Cash Refunds</p><p className="font-bold text-base text-danger">{formatINR(openSession.cashRefundsPaise)}</p></div>
              <div><p className="text-muted-foreground">Expected Closing</p><p className="font-bold text-base text-primary">{formatINR(openSession.expectedClosingPaise)}</p></div>
            </div>
            {can('cash_counter', 'edit') && (
              <div className="flex flex-wrap items-end gap-2 border-t pt-3">
                <div>
                  <Label>Counted Closing Cash (INR)</Label>
                  <Input
                    type="number"
                    value={countedRupees}
                    onChange={(e) => setCountedRupees(e.target.value)}
                    placeholder={String(openSession.expectedClosingPaise / 100)}
                  />
                </div>
                <Button
                  size="sm"
                  onClick={async () => {
                    const countedPaise = toPaise(Number(countedRupees || openSession.expectedClosingPaise / 100));
                    await db.cashCounterSessions.update(openSession.id, {
                      countedClosingPaise: countedPaise,
                      differencePaise: countedPaise - openSession.expectedClosingPaise,
                      closedBy: actor.name,
                      closedAt: new Date().toISOString(),
                      status: 'Closed',
                    });
                    toast.success('Closed cash counter session.');
                  }}
                >
                  Close Counter Session
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader><CardTitle>Open Cash Counter Session</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3 text-xs">
            <div>
              <Label>Counter</Label>
              <Select value={counterId} onChange={(e) => setCounterId(e.target.value)}>
                {data.counters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Opening Float (INR)</Label>
              <Input type="number" value={openingRupees} onChange={(e) => setOpeningRupees(Number(e.target.value))} />
            </div>
            <Button
              size="sm"
              onClick={async () => {
                const now = new Date().toISOString();
                const openPaise = toPaise(openingRupees);
                await db.cashCounterSessions.add({
                  id: crypto.randomUUID(),
                  counterId,
                  openedBy: actor.name,
                  openedAt: now,
                  openingBalancePaise: openPaise,
                  cashReceiptsPaise: 0,
                  cashExpensesPaise: 0,
                  cashRefundsPaise: 0,
                  expectedClosingPaise: openPaise,
                  branchId: effectiveBranchId,
                  status: 'Open',
                  createdAt: now,
                  updatedAt: now,
                  createdBy: actor.name,
                  updatedBy: actor.name,
                  archivedAt: null,
                  revision: 1,
                });
                toast.success('Opened cash counter session.');
              }}
            >
              Open Session
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Historical Counter Sessions</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Counter</th><th className="py-2 text-left">Opened</th><th className="py-2 text-right">Opening</th><th className="py-2 text-right">Expected</th><th className="py-2 text-right">Counted</th><th className="py-2 text-right">Diff</th><th className="py-2 text-left">Status</th></tr></thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {data.sessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-2">{counterMap.get(s.counterId)}</td>
                  <td className="py-2">{s.openedAt.slice(0, 16).replace('T', ' ')}</td>
                  <td className="py-2 text-right">{formatINR(s.openingBalancePaise)}</td>
                  <td className="py-2 text-right">{formatINR(s.expectedClosingPaise)}</td>
                  <td className="py-2 text-right">{s.countedClosingPaise !== undefined ? formatINR(s.countedClosingPaise) : '—'}</td>
                  <td className="py-2 text-right">{s.differencePaise !== undefined ? formatINR(s.differencePaise) : '—'}</td>
                  <td className="py-2"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
