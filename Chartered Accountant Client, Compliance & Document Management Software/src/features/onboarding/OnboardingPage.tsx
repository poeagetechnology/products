import { useLiveQuery } from 'dexie-react-hooks';
import { CheckSquare, Square } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import type { OnboardingChecklist } from '@/types/models';

export function OnboardingPage() {
  const checklists = useLiveQuery(() => db.onboardingChecklists.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const toggleItem = async (checklist: OnboardingChecklist, itemId: string) => {
    const updatedItems = checklist.items.map((it) =>
      it.id === itemId ? { ...it, completed: !it.completed, completedAt: !it.completed ? new Date().toISOString() : undefined } : it,
    );
    const allDone = updatedItems.every((it) => it.completed);
    await db.onboardingChecklists.update(checklist.id, {
      items: updatedItems,
      status: allDone ? 'Completed' : 'In Progress',
      updatedAt: new Date().toISOString(),
    });
    if (allDone) {
      await db.clients.update(checklist.clientId, { status: 'Active' });
      toast.success('Onboarding completed — client marked Active');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Onboarding"
        description="Track onboarding checklists from initial intake to active compliance schedule creation."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {checklists.map((chk) => {
          const client = clientMap.get(chk.clientId);
          const done = chk.items.filter((i) => i.completed).length;
          const pct = chk.items.length > 0 ? Math.round((done / chk.items.length) * 100) : 0;
          return (
            <div key={chk.id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-heading text-sm font-bold">{client?.legalBusinessName || 'Unknown Client'}</div>
                  <div className="text-[11px] text-muted-foreground">{client?.clientCode} • {client?.entityType}</div>
                </div>
                <StatusBadge status={chk.status} />
              </div>
              <div className="mt-3 mb-2">
                <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                  <span>Progress</span>
                  <span className="tabular-nums font-medium">{done}/{chk.items.length} ({pct}%)</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {chk.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(chk, item.id)}
                    className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-xs hover:bg-muted transition-colors"
                  >
                    {item.completed ? (
                      <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Square className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className={item.completed ? 'line-through text-muted-foreground' : 'text-foreground'}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
