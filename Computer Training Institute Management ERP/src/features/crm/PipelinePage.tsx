import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { nowISO } from '@/utils/format';
import type { LeadStage } from '@/types/models';

const STAGES: LeadStage[] = [
  'New Enquiry',
  'Contacted',
  'Counselling Scheduled',
  'Demo Scheduled',
  'Interested',
  'Fee Discussion',
  'Admission Pending',
  'Admission Confirmed',
];

export function PipelinePage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  const filtered = enquiries.filter((e) => activeBranchId === 'ALL' || e.branchId === activeBranchId);

  const moveStage = async (id: string, nextStage: LeadStage) => {
    if (nextStage === 'Admission Confirmed') {
      toast.info('To confirm admission, create a linked student enrollment first.');
      navigate(`/students/new?enquiryId=${id}`);
      return;
    }
    await db.enquiries.update(id, { status: nextStage, updatedAt: nowISO() });
    toast.success(`Lead moved to "${nextStage}".`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Admission CRM Pipeline"
        subtitle="Kanban view of active leads. Admission Confirmed requires creating a linked student enrollment."
      />

      <div className="flex gap-3 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const items = filtered.filter((e) => e.status === stage);
          return (
            <div key={stage} className="surface-card flex w-72 shrink-0 flex-col max-h-[72vh]">
              <div className="flex items-center justify-between border-b px-3 py-2.5 bg-[var(--bg-elevated)] rounded-t-xl">
                <span className="text-xs font-bold text-[var(--text-primary)]">{stage}</span>
                <span className="font-mono-num rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 dark:bg-blue-950 dark:text-sky-300">
                  {items.length}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {items.slice(0, 18).map((item) => (
                  <div key={item.id} className="surface-elevated p-2.5 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">{item.studentName}</p>
                      <StatusBadge status={item.priority} />
                    </div>
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">
                      {courses.find((c) => c.id === item.interestedCourseId)?.name ?? item.interestedCourseId}
                    </p>
                    <p className="font-mono-num text-[10px] text-[var(--text-secondary)]">{item.enquiryNo} • {item.leadSource}</p>
                    {stage !== 'Admission Confirmed' && (
                      <select
                        value={item.status}
                        onChange={(e) => moveStage(item.id, e.target.value as LeadStage)}
                        className="mt-1 w-full rounded border bg-[var(--bg-surface)] px-1.5 py-1 text-[10px]"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>Move → {st}</option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
                {items.length === 0 && (
                  <p className="py-6 text-center text-[11px] text-[var(--text-secondary)]">No leads in this stage</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
