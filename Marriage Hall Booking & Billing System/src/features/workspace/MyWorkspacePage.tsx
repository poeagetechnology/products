import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Briefcase, Clock, History, PhoneCall, Sparkles } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatDate } from '@/utils/format';

export const MyWorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const { recentRecords } = useAppStore();

  const data = useLiveQuery(async () => {
    const [followUps, duties, hkTasks, holds] = await Promise.all([
      db.followUps.filter((f) => f.status === 'Scheduled' || f.status === 'Overdue').limit(6).toArray(),
      db.dutyAssignments.filter((d) => d.status === 'Scheduled').limit(6).toArray(),
      db.housekeepingTasks.filter((t) => t.status !== 'Completed').limit(6).toArray(),
      db.bookingHolds.filter((h) => h.status === 'Active Hold').limit(5).toArray(),
    ]);
    return { followUps, duties, hkTasks, holds };
  }, []);

  if (!data) return null;

  return (
    <div className="space-y-5">
      <PageHeader title="My Workspace" description="Your assigned duties, upcoming follow-ups, holds and recently viewed records." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-3"><PhoneCall className="w-4 h-4 text-primary" /> Follow-Ups Pending</h3>
          <div className="space-y-2">
            {data.followUps.map((f) => (
              <div key={f.id} onClick={() => navigate('/follow-ups')} className="p-3 rounded border border-border flex justify-between items-center text-xs hover:bg-surface-secondary/50 cursor-pointer">
                <div>
                  <div className="font-semibold">{f.customerName}</div>
                  <div className="text-muted">{f.type} • {formatDate(f.scheduledDate)}</div>
                </div>
                <StatusBadge status={f.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-3"><Briefcase className="w-4 h-4 text-gold" /> Scheduled Duties</h3>
          <div className="space-y-2">
            {data.duties.map((d) => (
              <div key={d.id} onClick={() => navigate('/employees/duties')} className="p-3 rounded border border-border flex justify-between items-center text-xs hover:bg-surface-secondary/50 cursor-pointer">
                <div>
                  <div className="font-semibold">{d.employeeName} — {d.dutyCategory}</div>
                  <div className="text-muted">{formatDate(d.shiftDate)} • {d.shiftStart}–{d.shiftEnd}</div>
                </div>
                <StatusBadge status={d.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-3"><Sparkles className="w-4 h-4 text-info" /> Active Housekeeping</h3>
          <div className="space-y-2">
            {data.hkTasks.map((t) => (
              <div key={t.id} onClick={() => navigate('/resources/housekeeping')} className="p-3 rounded border border-border flex justify-between items-center text-xs hover:bg-surface-secondary/50 cursor-pointer">
                <div>
                  <div className="font-semibold">{t.targetName}</div>
                  <div className="text-muted">{t.category} • {t.assignedStaff}</div>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-3"><Clock className="w-4 h-4 text-warning" /> Active Tentative Holds</h3>
          <div className="space-y-2">
            {data.holds.map((h) => (
              <div key={h.id} onClick={() => navigate('/bookings/tentative')} className="p-3 rounded border border-border flex justify-between items-center text-xs hover:bg-surface-secondary/50 cursor-pointer">
                <div>
                  <div className="font-semibold">{h.customerName}</div>
                  <div className="text-muted">{h.refNo} • {formatDate(h.functionDate)}</div>
                </div>
                <StatusBadge status={h.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {recentRecords.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-3"><History className="w-4 h-4" /> Recently Viewed</h3>
          <div className="flex flex-wrap gap-2">
            {recentRecords.map((r) => (
              <button key={r.path} type="button" onClick={() => navigate(r.path)} className="px-3 py-1.5 rounded-full border border-border bg-surface-secondary text-xs hover:border-primary">
                {r.label}
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
