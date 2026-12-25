import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { calculateRanks } from '@/services/business.service';
import { formatPercent } from '@/utils/format';
import type { TestAttempt } from '@/types/entities';

export function ResultsPage() {
  const [testFilter, setTestFilter] = useState('all');
  const attempts = useLiveQuery(() => db.testAttempts.toArray(), []) ?? [];
  const tests = useLiveQuery(() => db.tests.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const filtered = attempts.filter((a) => testFilter === 'all' || a.testId === testFilter);
    const ranks = calculateRanks(filtered, 'competition');
    return filtered
      .map((a) => ({ ...a, rank: ranks.get(a.id) }))
      .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  }, [attempts, testFilter]);

  const columns = useMemo<ColumnDef<TestAttempt, any>[]>(
    () => [
      { accessorKey: 'rank', header: 'Demo Rank', cell: ({ getValue }) => <span className="font-num font-bold text-[var(--primary)]">#{getValue() ?? '—'}</span> },
      { accessorKey: 'studentId', header: 'Student', cell: ({ getValue }) => students.find((s) => s.id === getValue())?.name ?? getValue() },
      { accessorKey: 'testId', header: 'Test', cell: ({ getValue }) => tests.find((t) => t.id === getValue())?.name ?? '—' },
      { accessorKey: 'obtainedMarks', header: 'Marks', cell: ({ row }) => <span className="font-num font-semibold">{row.original.obtainedMarks ?? '—'} / {row.original.maxMarks}</span> },
      { accessorKey: 'scorePercent', header: 'Score %', cell: ({ getValue }) => <span className="font-num">{formatPercent(getValue())}</span> },
      { accessorKey: 'accuracyPercent', header: 'Accuracy', cell: ({ getValue }) => <span className="font-num">{formatPercent(getValue())}</span> },
      { accessorKey: 'resultStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [students, tests]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Test Results & Merit Lists"
        description="Internal institute demonstration ranks using competition tie-breaking policy."
      />
      <DataTable
        data={rows}
        columns={columns}
        exportTitle="Merit List (Demo)"
        exportFilename="poeage-merit-list"
        filterSlot={
          <select value={testFilter} onChange={(e) => setTestFilter(e.target.value)} className="h-8 rounded-lg border border-[var(--border-color)] bg-[var(--bg)] px-2 text-xs">
            <option value="all">All Tests</option>
            {tests.map((t) => <option key={t.id} value={t.id}>{t.code} – {t.name}</option>)}
          </select>
        }
      />
    </div>
  );
}
