import { useLiveQuery } from 'dexie-react-hooks';
import { QRCodeSVG } from 'qrcode.react';
import { Printer } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/common/Button';
import { toInitials } from '@/utils/format';

export function IdCardsPage() {
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const students = useLiveQuery(() => db.students.limit(12).toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const enrolments = useLiveQuery(() => db.enrolments.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Student ID Cards"
        description="Printable demonstration student identity cards with QR references."
        actions={<Button onClick={() => window.print()}><Printer className="h-4 w-4" />Print Cards</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {students.map((s) => {
          const enr = enrolments.find((e) => e.studentId === s.id);
          const crs = courses.find((c) => c.id === enr?.courseId);
          const bat = batches.find((b) => b.id === enr?.batchId);
          const br = branches.find((b) => b.id === s.branchId);
          return (
            <div key={s.id} className="card-surface overflow-hidden">
              <div className="bg-[#31204F] px-4 py-2.5 text-white">
                <div className="font-display text-xs font-bold">{settings?.instituteName ?? 'Poeage Aspire Coaching Academy'}</div>
                <div className="text-[10px] opacity-80">{br?.name ?? 'Main Campus'} • STUDENT ID CARD</div>
              </div>
              <div className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/15 font-display text-sm font-extrabold text-[var(--primary)]">
                    {toInitials(s.name)}
                  </div>
                  <div className="min-w-0 text-xs">
                    <div className="truncate font-bold text-[var(--text-primary)]">{s.name}</div>
                    <div className="font-num text-[11px] font-semibold text-[var(--primary)]">{s.studentNo}</div>
                    <div className="truncate text-[10px] text-[var(--text-secondary)]">{crs?.code ?? 'Course'} • {bat?.code ?? 'Batch'}</div>
                    <div className="text-[10px] text-[var(--text-secondary)]">Valid: AY {settings?.academicSession ?? '2026-2027'}</div>
                  </div>
                </div>
                <div className="rounded bg-white p-1">
                  <QRCodeSVG value={`POEAGE-STU:${s.studentNo}`} size={52} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
