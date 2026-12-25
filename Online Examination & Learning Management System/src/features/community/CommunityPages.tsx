import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CheckCircle2, MessageSquare, Plus, XCircle } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime, generateId } from '@/utils';
import { logActivity } from '@/services/activity.service';

export const DiscussionsPage: React.FC = () => {
  const threads = useLiveQuery(() => db.discussionThreads.toArray(), []) ?? [];
  const doubts = useLiveQuery(() => db.studentDoubts.toArray(), []) ?? [];
  const [tab, setTab] = useState<'discussions' | 'doubts'>('discussions');

  return (
    <div className="space-y-5">
      <PageHeader title="Discussions & Learner Doubts" description="Local demonstration discussion threads and doubt resolution queue." />
      <div className="flex gap-2 border-b">
        <button onClick={() => setTab('discussions')} className={`px-3 py-2 text-xs font-medium border-b-2 ${tab === 'discussions' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'}`}>
          Course Discussions ({threads.length})
        </button>
        <button onClick={() => setTab('doubts')} className={`px-3 py-2 text-xs font-medium border-b-2 ${tab === 'doubts' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'}`}>
          Doubts Queue ({doubts.length})
        </button>
      </div>
      {tab === 'discussions' ? (
        <div className="space-y-2.5">
          {threads.slice(0, 30).map((t) => (
            <div key={t.id} className="rounded-lg border bg-card p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <MessageSquare className="h-3.5 w-3.5 text-primary" /> {t.title}
                </h3>
                <StatusBadge status={t.status} />
              </div>
              <p className="text-xs text-muted-foreground">{t.content}</p>
              <p className="text-[11px] text-muted-foreground font-mono">By {t.authorName} • {t.replyCount} replies</p>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          data={doubts}
          columns={[
            { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
            { accessorKey: 'topic', header: 'Topic' },
            { accessorKey: 'question', header: 'Question' },
            { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          ]}
        />
      )}
    </div>
  );
};

export const AnnouncementsPage: React.FC = () => {
  const announcements = useLiveQuery(() => db.announcements.orderBy('publishedAt').reverse().toArray(), []) ?? [];
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    await db.announcements.put({
      id: generateId('ann'),
      title: title.trim(),
      body: body.trim() || 'Institutional notice published in local demonstration mode.',
      institutionId: 'inst_1',
      audience: 'All Learners',
      publishedAt: now,
      channel: 'In-App',
      status: 'Published',
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    });
    setTitle('');
    setBody('');
    toast.success('Announcement published locally.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Announcements & Notices" description="In-app institutional notices. External email/SMS/WhatsApp delivery is simulated only." />
      <form onSubmit={publish} className="rounded-lg border bg-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title..." className="h-9 rounded-md border bg-background px-3 text-sm" required />
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message content..." className="h-9 rounded-md border bg-background px-3 text-sm" />
        <button type="submit" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary text-xs font-medium text-primary-foreground">
          <Plus className="h-3.5 w-3.5" /> Publish Notice
        </button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {announcements.map((a) => (
          <div key={a.id} className="rounded-lg border bg-card p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono bg-muted px-2 py-0.5 rounded">{a.audience} • {a.channel}</span>
              <span className="text-[10px] font-mono text-muted-foreground">{formatDate(a.publishedAt)}</span>
            </div>
            <h3 className="text-sm font-semibold">{a.title}</h3>
            <p className="text-xs text-muted-foreground">{a.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SupportPage: React.FC = () => {
  const tickets = useLiveQuery(() => db.supportTickets.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Student Support Tickets" description={`${tickets.length} learner support inquiries across categories and priorities.`} />
      <DataTable
        data={tickets}
        exportFilename="poeage-support-tickets"
        columns={[
          { accessorKey: 'ticketCode', header: 'Ticket ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'subject', header: 'Subject' },
          { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          { accessorKey: 'assignedAgent', header: 'Assigned To' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
};

export const ApprovalsPage: React.FC = () => {
  const approvals = useLiveQuery(() => db.approvalRequests.toArray(), []) ?? [];

  const decide = async (id: string, decision: 'Approved' | 'Rejected') => {
    const now = new Date().toISOString();
    await db.approvalRequests.update(id, { status: decision, decision, decisionDate: now, updatedAt: now });
    await logActivity('Approvals', decision, id, `Approval request ${decision.toLowerCase()}.`);
    toast.success(`Request ${decision}.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Centralized Approval Queue" description="Review course publication, question bank approvals, results, and marks corrections." />
      <div className="space-y-3">
        {approvals.map((a) => (
          <div key={a.id} className="rounded-lg border bg-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold text-primary">{a.code}</span>
                <span className="text-[11px] bg-muted px-2 py-0.5 rounded">{a.module}</span>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-sm font-semibold mt-1">{a.sourceTitle}</p>
              <p className="text-xs text-muted-foreground">Requested by {a.requestedBy} • {formatDate(a.requestDate)}</p>
            </div>
            {a.status === 'Pending' && (
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => decide(a.id, 'Approved')} className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </button>
                <button onClick={() => decide(a.id, 'Rejected')} className="inline-flex h-8 items-center gap-1 rounded-md border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50">
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History" description="Local audit log of demonstration workspace actions (not tamper-proof)." />
      <DataTable
        data={logs}
        exportFilename="poeage-activity-logs"
        columns={[
          { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ getValue }) => <span className="font-mono text-xs">{formatDateTime(String(getValue()))}</span> },
          { accessorKey: 'module', header: 'Module' },
          { accessorKey: 'action', header: 'Action' },
          { accessorKey: 'userName', header: 'User' },
          { accessorKey: 'recordRef', header: 'Reference', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'description', header: 'Description' },
        ]}
      />
    </div>
  );
};
