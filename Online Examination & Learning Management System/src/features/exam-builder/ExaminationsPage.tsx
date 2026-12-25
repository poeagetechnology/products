import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Play, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, generateId } from '@/utils';
import { useAppStore } from '@/store/useAppStore';
import { toast } from 'sonner';

export const ExaminationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeLearnerId } = useAppStore();
  const [filter, setFilter] = useState<'all' | 'formal' | 'practice'>('all');

  const exams = useLiveQuery(() => db.examinations.toArray(), []) ?? [];
  const regs = useLiveQuery(() => db.candidateRegistrations.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const counts = new Map<string, number>();
    regs.forEach((r) => counts.set(r.examId, (counts.get(r.examId) ?? 0) + 1));
    return exams
      .filter((e) => (filter === 'all' ? true : filter === 'practice' ? e.isPractice : !e.isPractice))
      .map((e) => ({
        ...e,
        questionCount: e.questionSnapshots?.length ?? 0,
        registeredCount: counts.get(e.id) ?? 0,
      }));
  }, [exams, regs, filter]);

  const launchExamForDemo = async (examId: string) => {
    const existing = regs.find((r) => r.examId === examId && r.learnerId === activeLearnerId);
    if (existing) {
      navigate(`/exam/instructions/${existing.id}`);
      return;
    }
    const exam = exams.find((e) => e.id === examId);
    if (!exam) return;
    const now = new Date().toISOString();
    const regId = generateId('reg');
    await db.candidateRegistrations.put({
      id: regId,
      candidateCode: `CND-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      learnerId: activeLearnerId,
      examId: exam.id,
      examVersion: exam.version,
      institutionId: exam.institutionId,
      groupId: 'grp_1',
      registrationDate: now.slice(0, 10),
      eligibilityStatus: 'Eligible',
      approvedAttemptLimit: exam.attemptLimit,
      extraTimeMinutes: 0,
      registrationStatus: 'Approved',
      createdAt: now,
      updatedAt: now,
      createdBy: activeLearnerId,
      updatedBy: activeLearnerId,
    });
    toast.success('Demo candidate registered.');
    navigate(`/exam/instructions/${regId}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Examination Management"
        description={`${rows.length} formal examinations and practice quizzes with immutable published question snapshots.`}
        actions={
          <Link
            to="/examinations/new"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" /> Create Examination
          </Link>
        }
      />

      <DataTable
        data={rows}
        searchPlaceholder="Search examinations..."
        exportFilename="poeage-examinations"
        toolbarExtra={
          <select value={filter} onChange={(e) => setFilter(e.target.value as any)} className="h-8 rounded-md border bg-background px-2 text-xs">
            <option value="all">All Assessments</option>
            <option value="formal">Formal Examinations</option>
            <option value="practice">Practice Quizzes</option>
          </select>
        }
        columns={[
          { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Examination Title', cell: ({ row }) => <div><p className="font-medium">{row.original.title}</p><p className="text-[11px] text-muted-foreground">{row.original.examType}</p></div> },
          { accessorKey: 'durationMinutes', header: 'Duration', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}m</span> },
          { accessorKey: 'questionCount', header: 'Qs', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'maxMarks', header: 'Marks', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'registeredCount', header: 'Candidates', cell: ({ getValue }) => <span className="font-mono">{String(getValue())}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'actions',
            header: 'Start Demo',
            cell: ({ row }) =>
              row.original.status === 'Published' && row.original.questionCount > 0 ? (
                <button
                  onClick={(e) => { e.stopPropagation(); launchExamForDemo(row.original.id); }}
                  className="inline-flex h-7 items-center gap-1 rounded bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Play className="h-3 w-3" /> Take Exam
                </button>
              ) : (
                <span className="text-[11px] text-muted-foreground">—</span>
              ),
          },
        ]}
      />
    </div>
  );
};

export const ExamTemplatesPage: React.FC = () => {
  const templates = useLiveQuery(() => db.examTemplates.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Examination Templates" description="Reusable blueprints for MCQ, negative marking, descriptive, and training assessments." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((t) => (
          <div key={t.id} className="rounded-lg border bg-card p-4 space-y-2">
            <h3 className="text-sm font-semibold">{t.name}</h3>
            <p className="text-xs text-muted-foreground">{t.description}</p>
            <div className="flex flex-wrap gap-2 pt-2 border-t text-[11px] font-mono text-muted-foreground">
              <span>{t.durationMinutes}m</span>
              <span>• {t.totalMarks} marks</span>
              <span>• Pass {t.passingPct}%</span>
              <span>• {t.negativeMarking ? 'Neg. Marking' : 'No Penalty'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const CandidatesPage: React.FC = () => {
  const navigate = useNavigate();
  const regs = useLiveQuery(() => db.candidateRegistrations.toArray(), []) ?? [];
  const learners = useLiveQuery(() => db.learners.toArray(), []) ?? [];
  const exams = useLiveQuery(() => db.examinations.toArray(), []) ?? [];

  const rows = useMemo(() => {
    const lMap = new Map(learners.map((l) => [l.id, l.name]));
    const eMap = new Map(exams.map((e) => [e.id, e.title]));
    return regs.slice(0, 400).map((r) => ({
      ...r,
      learnerName: lMap.get(r.learnerId) ?? r.learnerId,
      examTitle: eMap.get(r.examId) ?? r.examId,
    }));
  }, [regs, learners, exams]);

  return (
    <div className="space-y-5">
      <PageHeader title="Candidate Registrations & Hall Tickets" description="Registered candidates, eligibility status, seat allocations, and exam launch links." />
      <DataTable
        data={rows}
        exportFilename="poeage-candidates"
        onRowClick={(row) => navigate(`/exam/instructions/${row.id}`)}
        columns={[
          { accessorKey: 'candidateCode', header: 'Candidate ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'learnerName', header: 'Learner' },
          { accessorKey: 'examTitle', header: 'Examination' },
          { accessorKey: 'centreName', header: 'Centre / Room', cell: ({ row }) => <span className="text-xs">{row.original.centreName ?? 'Online'} ({row.original.roomNumber ?? '—'})</span> },
          { accessorKey: 'extraTimeMinutes', header: 'Extra Time', cell: ({ getValue }) => <span className="font-mono text-xs">{Number(getValue()) > 0 ? `+${getValue()}m` : '—'}</span> },
          { accessorKey: 'registrationDate', header: 'Registered', cell: ({ getValue }) => <span className="font-mono text-xs">{formatDate(String(getValue()))}</span> },
          { accessorKey: 'registrationStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};
