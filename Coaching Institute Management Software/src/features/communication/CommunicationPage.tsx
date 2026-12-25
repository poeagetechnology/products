import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Megaphone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls, textareaCls } from '@/components/common/Button';
import { formatDate } from '@/utils/format';
import { makeId } from '@/utils/id';

export function CommunicationPage() {
  const announcements = useLiveQuery(() => db.announcements.reverse().toArray(), []) ?? [];
  const messages = useLiveQuery(() => db.simulatedMessages.reverse().toArray(), []) ?? [];
  const [form, setForm] = useState({ channel: 'WhatsApp' as 'Email' | 'SMS' | 'WhatsApp', recipient: '', templateName: 'Fee Installment Reminder', body: '' });

  const sendSimulated = async () => {
    if (!form.recipient.trim() || !form.body.trim()) return toast.error('Recipient and message body are required.');
    const now = new Date().toISOString();
    await db.simulatedMessages.put({
      id: makeId('msg'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      channel: form.channel,
      recipient: form.recipient.trim(),
      templateName: form.templateName,
      body: form.body.trim(),
      sentAt: now,
      status: 'Simulated Sent',
    });
    toast.success('Simulated message recorded in local history (no external message sent).');
    setForm({ ...form, recipient: '', body: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Communication & Notice Board" description="Institute announcements and simulated Email/SMS/WhatsApp message history." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface space-y-3 p-4">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold"><Megaphone className="h-4 w-4 text-[var(--primary)]" /> Published Notices</h2>
          {announcements.map((a) => (
            <div key={a.id} className="rounded-lg border border-[var(--border-color)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">{a.title}</span>
                <StatusBadge status={a.priority} />
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{a.body}</p>
              <div className="mt-1.5 text-[10px] text-[var(--text-secondary)]">{a.audience} • {formatDate(a.publishedDate)} • {a.authorName}</div>
            </div>
          ))}
        </div>

        <div className="card-surface space-y-3 p-4">
          <h2 className="font-display text-sm font-bold">Simulated Message Composer (Demo Only)</h2>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Channel"><select className={selectCls} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as any })}><option>WhatsApp</option><option>SMS</option><option>Email</option></select></Field>
            <Field label="Recipient" required><input className={inputCls} value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })} placeholder="+91 98400 00000" /></Field>
          </div>
          <Field label="Message Body" required><textarea rows={3} className={textareaCls} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Compose reminder message…" /></Field>
          <Button size="sm" onClick={sendSimulated}><Send className="h-3.5 w-3.5" /> Record Simulated Send</Button>
          <div className="border-t border-[var(--border-color)] pt-3 space-y-2">
            <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Simulated History</div>
            {messages.slice(0, 5).map((m) => (
              <div key={m.id} className="rounded bg-[var(--bg)] p-2 text-[11px]">
                <span className="font-semibold text-[var(--primary)]">[{m.channel}]</span> to {m.recipient}: {m.body}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
