import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '@/database/db';
import { countUniqueBeneficiaries } from '@/services/business.service';
import { formatDate } from '@/utils/format';
import { DataTable } from '@/components/tables/DataTable';
import { Card, KpiCard, PageHeader, StatusBadge } from '@/components/common/ui';

export function ImpactDashboardPage() {
  const indicators = useLiveQuery(() => db.impactIndicators.filter((i) => !i.archived).toArray(), [], []);
  const assistance = useLiveQuery(() => db.assistanceRecords.toArray(), [], []);
  const surveys = useLiveQuery(() => db.surveys.filter((s) => !s.archived).toArray(), [], []);
  const stories = useLiveQuery(() => db.successStories.filter((s) => !s.archived).toArray(), [], []);

  const uniqueBen = countUniqueBeneficiaries(assistance);
  const achieved = indicators.filter((i) => i.status === 'Achieved').length;
  const chartData = indicators.slice(0, 8).map((i) => ({
    name: i.ref,
    target: i.targetValue,
    actual: i.currentValue,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Impact & Monitoring Dashboard"
        subtitle="Outputs and documented outcomes derived from deduplicated delivery & measurement records"
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Unique Beneficiaries Assisted" value={uniqueBen} sublabel="Deduplicated delivered records" accent="green" />
        <KpiCard label="Tracked Indicators" value={indicators.length} sublabel={`${achieved} achieved`} accent="teal" />
        <KpiCard label="Active Surveys" value={surveys.length} sublabel="Community feedback loops" accent="sky" />
        <KpiCard label="Documented Stories (Demo)" value={stories.length} sublabel="Anonymized & fictional" accent="amber" />
      </div>
      <Card className="p-4">
        <h2 className="mb-3 font-heading text-sm font-bold">Target vs Actual (Sample Indicators)</h2>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', borderRadius: '8px', fontSize: '12px' }} />
              <Bar dataKey="target" name="Target" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" name="Current Measured" fill="#166534" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function ImpactIndicatorsPage() {
  const rows = useLiveQuery(() => db.impactIndicators.filter((i) => !i.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Impact Indicators" subtitle="Baseline, target, and measured progress tracked per program" />
      <DataTable
        data={rows}
        exportTitle="Impact Indicators"
        exportHeaders={['Ref', 'Indicator', 'Category', 'Baseline', 'Current', 'Target', 'Unit', 'Status']}
        exportRow={(i) => [i.ref, i.name, i.category, i.baselineValue, i.currentValue, i.targetValue, i.unit, i.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Indicator' },
          { accessorKey: 'category', header: 'Type' },
          { id: 'progress', header: 'Measured / Target', accessorFn: (i) => `${i.currentValue} / ${i.targetValue} ${i.unit}` },
          { accessorKey: 'frequency', header: 'Frequency' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function ImpactOutcomesPage() {
  const rows = useLiveQuery(() => db.impactMeasurements.orderBy('date').reverse().toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Outcome Tracking" subtitle="Periodic measurements showing counting method and evaluation period" />
      <DataTable
        data={rows}
        exportTitle="Outcome Measurements"
        exportHeaders={['Ref', 'Period', 'Value', 'Date', 'Method']}
        exportRow={(m) => [m.ref, m.period, m.measuredValue, m.date, m.countingMethod]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'period', header: 'Period' },
          { accessorKey: 'measuredValue', header: 'Measured Value', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{String(getValue())}</span> },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'countingMethod', header: 'Counting Method' },
        ]}
      />
    </div>
  );
}

export function SurveysPage() {
  const rows = useLiveQuery(() => db.surveys.filter((s) => !s.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Surveys & Community Assessments" subtitle="Feedback loops with synthetic demonstration responses" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {rows.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex justify-between gap-2">
              <span className="font-mono text-xs text-[var(--text-secondary)]">{s.ref} • {s.type}</span>
              <StatusBadge status={s.status} />
            </div>
            <h3 className="mt-2 font-heading text-base font-bold">{s.title}</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {s.questionCount} questions • <strong className="text-[var(--text-primary)]">{s.responseCount}</strong> synthetic responses • Ends {formatDate(s.endDate)}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SuccessStoriesPage() {
  const rows = useLiveQuery(() => db.successStories.filter((s) => !s.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Success Stories (Fictional Demo)" subtitle="Anonymized community milestones with explicit consent flags" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex justify-between gap-2">
              <span className="font-mono text-xs text-teal-700 dark:text-teal-300">{s.anonymizedRef}</span>
              <StatusBadge status={s.status} />
            </div>
            <h3 className="mt-2 font-heading text-sm font-bold">{s.title}</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">{s.assistanceProvided}</p>
            <p className="mt-2 text-xs text-[var(--text-primary)]"><strong>Outcome:</strong> {s.documentedOutcome}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
