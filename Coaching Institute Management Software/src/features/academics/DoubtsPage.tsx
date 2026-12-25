import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { MessageSquareReply } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, textareaCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { makeId } from '@/utils/id';
import type { StudentDoubt } from '@/types/entities';

export function DoubtsPage() {
  const [selected, setSelected] = useState<StudentDoubt | null>(null);
  const [replyText, setReplyText] = useState('');

  const doubts = useLiveQuery(() => db.doubts.reverse().toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) ?? [];

  const handleResolve = async () => {
    if (!selected || !replyText.trim()) return toast.error('Enter a faculty response.');
    const nextReplies = [
      ...selected.replies,
      { id: makeId('rep'), author: 'Prof. Senthil Kumar', role: 'Faculty', text: replyText.trim(), createdAt: new Date().toISOString() },
    ];
    await db.doubts.update(selected.id, { replies: nextReplies, resolution: replyText.trim(), status: 'Resolved' });
    toast.success('Doubt answered and resolved.');
    setReplyText('');
    setSelected(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Doubt-Clearing Workspace" description="Review student questions, post faculty explanations, and resolve doubts." />
      <div className="space-y-3">
        {doubts.map((d) => (
          <div key={d.id} className="card-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-num text-xs font-semibold text-[var(--primary)]">{d.doubtCode}</span>
                  <StatusBadge status={d.status} />
                  <StatusBadge status={d.priority} />
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{d.question}</h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Asked by {students.find((s) => s.id === d.studentId)?.name ?? 'Student'} • {subjects.find((s) => s.id === d.subjectId)?.name ?? 'Subject'}
                </p>
              </div>
              {d.status !== 'Resolved' && (
                <Button variant="outline" size="sm" onClick={() => setSelected(d)}>
                  <MessageSquareReply className="h-3.5 w-3.5" /> Reply & Resolve
                </Button>
              )}
            </div>
            {d.replies.length > 0 && (
              <div className="mt-3 rounded-lg bg-[var(--bg)] p-3 text-xs">
                <div className="font-semibold text-[var(--primary)]">{d.replies[d.replies.length - 1].author}</div>
                <div className="mt-0.5 text-[var(--text-primary)]">{d.replies[d.replies.length - 1].text}</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal open={!!selected} onOpenChange={(o) => !o && setSelected(null)} title="Respond to Student Doubt">
        <p className="mb-3 rounded-lg bg-[var(--bg)] p-3 text-xs text-[var(--text-primary)]">{selected?.question}</p>
        <textarea rows={4} className={textareaCls} placeholder="Write clear step-by-step explanation…" value={replyText} onChange={(e) => setReplyText(e.target.value)} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
          <Button onClick={handleResolve}>Send & Mark Resolved</Button>
        </div>
      </Modal>
    </div>
  );
}
