import { useLiveQuery } from 'dexie-react-hooks';
import { Check } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/format';

export function PackagesPage() {
  const packages = useLiveQuery(() => db.coursePackages.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Course Packages & Learning Plans" description="Compare classroom, hybrid, and premium mentorship tiers across the course catalogue." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {packages.map((p) => (
          <div key={p.id} className="card-surface flex flex-col justify-between p-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--primary)]">{courses.find((c) => c.id === p.courseId)?.code ?? ''}</span>
                <StatusBadge status={p.status} />
              </div>
              <h3 className="mt-1 font-display text-sm font-bold text-[var(--text-primary)]">{p.name}</h3>
              <div className="font-num mt-2 text-xl font-bold text-[var(--text-primary)]">{formatINR(p.baseFeePaise)}</div>
              <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> {p.learningHours} planned learning hours</li>
                <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> {p.accessDurationDays} days access duration</li>
                {p.includesTestSeries && <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Includes Test Series</li>}
                {p.includesMaterial && <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Study Material Included</li>}
                {p.includesMentoring && <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> 1-on-1 Mentorship Sessions</li>}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
