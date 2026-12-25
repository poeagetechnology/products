import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Award, Database, FileText, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { Button } from '@/components/common/Button';
import { formatPercent } from '@/utils/format';

export function ExamDashboardPage() {
  const tests = useLiveQuery(() => db.tests.toArray(), []) ?? [];
  const questions = useLiveQuery(() => db.questions.toArray(), []) ?? [];
  const attempts = useLiveQuery(() => db.testAttempts.toArray(), []) ?? [];

  const avgScore =
    attempts.length > 0
      ? Number((attempts.reduce((s, a) => s + (a.scorePercent ?? 0), 0) / attempts.length).toFixed(1))
      : null;
  const avgAcc =
    attempts.length > 0
      ? Number((attempts.reduce((s, a) => s + (a.accuracyPercent ?? 0), 0) / attempts.length).toFixed(1))
      : null;

  const chartData = tests.slice(0, 8).map((t) => {
    const tAtt = attempts.filter((a) => a.testId === t.id);
    const avg = tAtt.length > 0 ? Number((tAtt.reduce((s, a) => s + (a.scorePercent ?? 0), 0) / tAtt.length).toFixed(1)) : 0;
    return { name: t.code, avgScore: avg };
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Examination & Test Dashboard"
        description="Question banks, mock test series, online test attempts, and result analytics."
        actions={
          <>
            <Link to="/exams/question-bank"><Button variant="outline" size="sm">Question Bank</Button></Link>
            <Link to="/exams/tests"><Button size="sm">Launch / Build Test</Button></Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Questions" value={questions.length} sublabel="Approved bank items" icon={Database} tone="primary" to="/exams/question-bank" />
        <KpiCard label="Tests Created" value={tests.length} sublabel={`${tests.filter((t) => t.status === 'Published').length} published`} icon={FileText} tone="indigo" to="/exams/tests" />
        <KpiCard label="Average Score" value={formatPercent(avgScore)} sublabel={`${attempts.length} evaluated attempts`} icon={Award} tone="mint" to="/exams/results" />
        <KpiCard label="Average Accuracy" value={formatPercent(avgAcc)} sublabel="Objective questions" icon={TrendingUp} tone="info" to="/performance" />
      </div>

      <div className="card-surface p-4">
        <h2 className="mb-3 font-display text-sm font-bold">Average Score % by Test</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="avgScore" name="Avg Score %" fill="#6D28D9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
