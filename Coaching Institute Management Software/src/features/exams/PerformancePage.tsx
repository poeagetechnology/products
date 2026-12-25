import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { identifyWeakTopics } from '@/services/business.service';
import { formatPercent } from '@/utils/format';

export function PerformancePage() {
  const attempts = useLiveQuery(() => db.testAttempts.toArray(), []) ?? [];
  const tests = useLiveQuery(() => db.tests.toArray(), []) ?? [];

  const trend = useMemo(() => {
    return tests.slice(0, 10).map((t) => {
      const list = attempts.filter((a) => a.testId === t.id && typeof a.scorePercent === 'number');
      const avg = list.length ? Number((list.reduce((s, a) => s + (a.scorePercent ?? 0), 0) / list.length).toFixed(1)) : 0;
      const acc = list.length ? Number((list.reduce((s, a) => s + (a.accuracyPercent ?? 0), 0) / list.length).toFixed(1)) : 0;
      return { test: t.code, score: avg, accuracy: acc };
    });
  }, [tests, attempts]);

  const weakTopics = useMemo(() => {
    const allSnaps = tests.flatMap((t) => t.questionSnapshots);
    return identifyWeakTopics(attempts, allSnaps, 75).slice(0, 8);
  }, [tests, attempts]);

  return (
    <div className="space-y-4">
      <PageHeader title="Student Performance Analytics" description="Deterministic score trends and weak-topic identification derived from evaluated test responses." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-4">
          <h2 className="mb-3 font-display text-sm font-bold">Score % & Accuracy Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="test" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="score" name="Score %" stroke="#6D28D9" strokeWidth={2.5} />
                <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#10B981" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card-surface p-4">
          <h2 className="mb-3 font-display text-sm font-bold">Weak Topics Requiring Revision</h2>
          <div className="space-y-2.5">
            {weakTopics.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">All evaluated topics meet the accuracy threshold.</p>
            ) : (
              weakTopics.map((w) => (
                <div key={w.topic} className="rounded-lg border border-[var(--border-color)] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">{w.topic}</span>
                    <span className="font-num font-bold text-[#DC2626]">{formatPercent(w.accuracyPercent)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg)]">
                    <div className="h-full rounded-full bg-[#F97360]" style={{ width: `${w.accuracyPercent}%` }} />
                  </div>
                  <div className="mt-1 text-[10px] text-[var(--text-secondary)]">{w.correct}/{w.attempted} correct • Recommend revision worksheet & doubt session</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
