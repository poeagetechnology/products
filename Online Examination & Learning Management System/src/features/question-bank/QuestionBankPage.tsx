import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CheckCircle2, Plus, Upload } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { logActivity } from '@/services/activity.service';

export const QuestionBankPage: React.FC = () => {
  const navigate = useNavigate();
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const questions = useLiveQuery(() => db.questions.toArray(), []) ?? [];
  const subjects = useMemo(() => Array.from(new Set(questions.map((q) => q.subject))).sort(), [questions]);

  const rows = useMemo(
    () =>
      questions
        .filter((q) => (subjectFilter === 'all' ? true : q.subject === subjectFilter))
        .filter((q) => (typeFilter === 'all' ? true : q.type === typeFilter))
        .filter((q) => (statusFilter === 'all' ? true : q.status === statusFilter)),
    [questions, subjectFilter, typeFilter, statusFilter]
  );

  const approveQuestion = async (id: string, code: string) => {
    await db.questions.update(id, {
      reviewStatus: 'Approved',
      status: 'Published',
      updatedAt: new Date().toISOString(),
    });
    await logActivity('Question Bank', 'Approved', code, `Approved and published question ${code}.`);
    toast.success(`Question ${code} approved and published.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Question Bank"
        description={`${rows.length} of ${questions.length} reusable versioned questions across ${subjects.length} subjects.`}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/question-bank/import"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted"
            >
              <Upload className="h-3.5 w-3.5" /> Import CSV
            </Link>
            <Link
              to="/question-bank/new"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> New Question
            </Link>
          </div>
        }
      />

      <DataTable
        data={rows}
        searchPlaceholder="Search by code, title, topic, or subject..."
        exportFilename="poeage-question-bank"
        onRowClick={(row) => navigate(`/question-bank/${row.id}/edit`)}
        toolbarExtra={
          <div className="flex items-center gap-2 flex-wrap">
            <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="h-8 rounded-md border bg-background px-2 text-xs">
              <option value="all">All Subjects</option>
              {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-8 rounded-md border bg-background px-2 text-xs">
              <option value="all">All Types</option>
              <option value="single_mcq">Single MCQ</option>
              <option value="multiple_mcq">Multiple MCQ</option>
              <option value="true_false">True / False</option>
              <option value="numerical">Numerical</option>
              <option value="fill_blank">Fill Blank</option>
              <option value="short_answer">Short Answer</option>
              <option value="descriptive">Descriptive</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 rounded-md border bg-background px-2 text-xs">
              <option value="all">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Under Review">Under Review</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
        }
        columns={[
          { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Question Title', cell: ({ row }) => <div className="max-w-xs"><p className="font-medium truncate">{row.original.title}</p><p className="text-[11px] text-muted-foreground truncate">{row.original.topic}</p></div> },
          { accessorKey: 'subject', header: 'Subject' },
          { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <span className="font-mono text-[11px] uppercase">{String(getValue()).replace('_', ' ')}</span> },
          { accessorKey: 'difficulty', header: 'Difficulty', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          { accessorKey: 'positiveMarks', header: 'Marks', cell: ({ row }) => <span className="font-mono text-xs">+{row.original.positiveMarks} / -{row.original.negativeMarks}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'actions',
            header: 'Action',
            cell: ({ row }) =>
              row.original.status !== 'Published' ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    approveQuestion(row.original.id, row.original.code);
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded bg-emerald-600 px-2 text-[11px] font-medium text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3 w-3" /> Approve
                </button>
              ) : (
                <span className="text-[11px] text-muted-foreground">Published</span>
              ),
          },
        ]}
      />
    </div>
  );
};
