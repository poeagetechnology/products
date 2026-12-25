import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { computeRanks, resolveGrade } from '@/services/grading.service';

export const GradebookPage: React.FC = () => {
  const results = useLiveQuery(() => db.testResults.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.enrollments.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const lMap = new Map(learners.map((l) => [l.id, l]));
    const byLearner = new Map<string, { examSum: number; examCount: number; maxSum: number; progressSum: number; enrCount: number }>();

    results.filter((r) => r.passStatus !== 'Pending').forEach((r) => {
      const cur = byLearner.get(r.learnerId) ?? { examSum: 0, examCount: 0, maxSum: 0, progressSum: 0, enrCount: 0 };
      cur.examSum += r.obtainedMarks;
      cur.maxSum += r.maxMarks;
      cur.examCount++;
      byLearner.set(r.learnerId, cur);
    });

    enrollments.forEach((e) => {
      const cur = byLearner.get(e.learnerId) ?? { examSum: 0, examCount: 0, maxSum: 0, progressSum: 0, enrCount: 0 };
      cur.progressSum += e.progressPct;
      cur.enrCount++;
      byLearner.set(e.learnerId, cur);
    });

    return Array.from(byLearner.entries()).map(([lid, v]) => {
      const l = lMap.get(lid);
      const examPct = v.maxSum > 0 ? Math.max(0, Math.round((v.examSum / v.maxSum) * 1000) / 10) : 0;
      const coursePct = v.enrCount > 0 ? Math.round(v.progressSum / v.enrCount) : 0;
      const overallPct = v.examCount > 0 ? Math.round(examPct * 0.7 + coursePct * 0.3) : coursePct;
      const g = resolveGrade(overallPct);
      return {
        learnerId: lid,
        learnerCode: l?.learnerCode ?? lid,
        learnerName: l?.name ?? lid,
        examsTaken: v.examCount,
        examPct,
        coursePct,
        overallPct,
        grade: g.label,
        passStatus: g.passStatus,
      };
    });
  }, [results, learners, enrollments]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Course Gradebook"
        description="Weighted calculation: 70% finalized assessments + 30% learning progress (demonstration model)."
      />
      <DataTable
        data={rows}
        exportFilename="poeage-gradebook"
        columns={[
          { accessorKey: 'learnerCode', header: 'ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'learnerName', header: 'Learner' },
          { accessorKey: 'examsTaken', header: 'Exams', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'coursePct', header: 'Learning %', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}%</span> },
          { accessorKey: 'examPct', header: 'Assessment %', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}%</span> },
          { accessorKey: 'overallPct', header: 'Weighted %', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{String(getValue())}%</span> },
          { accessorKey: 'grade', header: 'Grade', cell: ({ getValue }) => <span className="font-mono font-semibold">{String(getValue())}</span> },
          { accessorKey: 'passStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};

export const RankingsPage: React.FC = () => {
  const [policy, setPolicy] = useState<'competition' | 'dense'>('competition');
  const results = useLiveQuery(() => db.testResults.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const lMap = new Map(learners.map((l) => [l.id, l.name]));
    const byLearner = new Map<string, { totalPct: number; count: number }>();
    results.filter((r) => r.status === 'Published' || r.status === 'Evaluated').forEach((r) => {
      const c = byLearner.get(r.learnerId) ?? { totalPct: 0, count: 0 };
      c.totalPct += r.percentage;
      c.count++;
      byLearner.set(r.learnerId, c);
    });
    const list = Array.from(byLearner.entries()).map(([lid, v]) => ({
      learnerId: lid,
      learnerName: lMap.get(lid) ?? lid,
      avgPct: Math.round((v.totalPct / v.count) * 10) / 10,
      count: v.count,
    }));
    return computeRanks(list, (x) => x.avgPct, policy).map((e) => ({ ...e.item, rank: e.rank }));
  }, [results, learners, policy]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rank Lists & Merit (Demo)"
        description="Internal platform demonstration rankings computed from finalized results."
        actions={
          <select value={policy} onChange={(e) => setPolicy(e.target.value as any)} className="h-8 rounded-md border bg-card px-2.5 text-xs">
            <option value="competition">Competition Ranking (1,1,3)</option>
            <option value="dense">Dense Ranking (1,1,2)</option>
          </select>
        }
      />
      <DataTable
        data={rows}
        exportFilename="poeage-rankings"
        columns={[
          { accessorKey: 'rank', header: 'Rank', cell: ({ getValue }) => <span className="font-mono font-bold text-primary">#{String(getValue())}</span> },
          { accessorKey: 'learnerName', header: 'Learner' },
          { accessorKey: 'count', header: 'Finalized Exams', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'avgPct', header: 'Average %', cell: ({ getValue }) => <span className="font-mono font-semibold">{String(getValue())}%</span> },
        ]}
      />
    </div>
  );
};

export const CompetenciesPage: React.FC = () => {
  const outcomes = useLiveQuery(() => db.learningOutcomes.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Learning Outcomes & Competency Attainment" description="Outcome attainment tracked against configured target thresholds." />
      <DataTable
        data={outcomes}
        exportFilename="poeage-competencies"
        columns={[
          { accessorKey: 'code', header: 'Outcome Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'competencyCategory', header: 'Category' },
          { accessorKey: 'description', header: 'Description' },
          { accessorKey: 'targetAttainmentPct', header: 'Target %', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}%</span> },
          { accessorKey: 'achievedPct', header: 'Achieved %', cell: ({ getValue }) => <span className="font-mono font-semibold">{String(getValue())}%</span> },
          { accessorKey: 'evidenceCount', header: 'Evidence (n)', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
        ]}
      />
    </div>
  );
};
