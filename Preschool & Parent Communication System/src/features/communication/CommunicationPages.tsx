import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Send, Plus, Image, ShieldCheck } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { canPublishMediaForChildren } from '@/services/business.service';
import { formatDate, makeId, todayISO } from '@/utils/format';
import type { Announcement, ParentRequest } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, FormField, Modal, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

/* ================= PARENT MESSAGES ================= */
export function MessagesPage() {
  const { activeUserName } = useAppStore();
  const messages = useLiveQuery(() => db.messages.toArray(), []) ?? [];
  const [activeConv, setActiveConv] = useState('CONV-CH-001');
  const [draft, setDraft] = useState('');

  const conversations = useMemo(() => {
    const map = new Map<string, typeof messages>();
    for (const m of messages) {
      const list = map.get(m.conversationId) ?? [];
      list.push(m);
      map.set(m.conversationId, list);
    }
    return Array.from(map.entries());
  }, [messages]);

  const activeThread = (messages.filter((m) => m.conversationId === activeConv) ?? []).sort((a, b) =>
    a.sentAt.localeCompare(b.sentAt)
  );

  const sendReply = async () => {
    if (!draft.trim()) return;
    const now = new Date().toISOString();
    await db.messages.add({
      id: makeId('MSG'),
      conversationId: activeConv,
      childId: activeThread[0]?.childId,
      senderRole: 'teacher',
      senderName: activeUserName,
      recipientName: activeThread[0]?.senderName ?? 'Linked Parent',
      text: draft.trim(),
      sentAt: now,
      read: true,
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    setDraft('');
    toast.success('Local demonstration message added.');
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Parent Messaging"
        description="Locally stored demonstration message threads. Not synchronized across devices."
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-[480px]">
        <Card className="p-2 space-y-1 overflow-y-auto">
          {conversations.map(([convId, msgs]) => (
            <button
              key={convId}
              onClick={() => setActiveConv(convId)}
              className={`w-full text-left p-3 rounded-lg transition-colors ${
                convId === activeConv ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
              }`}
            >
              <p className="text-xs font-bold">{convId}</p>
              <p className="text-[11px] text-muted-foreground truncate">{msgs[msgs.length - 1]?.text}</p>
            </button>
          ))}
        </Card>
        <Card className="md:col-span-2 flex flex-col">
          <div className="px-4 py-3 border-b font-bold text-sm font-heading">{activeConv}</div>
          <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
            {activeThread.map((m) => (
              <div
                key={m.id}
                className={`max-w-[80%] p-3 rounded-xl text-xs ${
                  m.senderRole === 'parent'
                    ? 'bg-muted text-foreground mr-auto'
                    : 'bg-primary text-primary-foreground ml-auto'
                }`}
              >
                <p className="font-semibold text-[10px] opacity-80 mb-0.5">{m.senderName}</p>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
          <div className="p-3 border-t flex gap-2">
            <input
              className={inputCls}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendReply()}
              placeholder="Write a local message reply..."
            />
            <Button onClick={sendReply}>
              <Send className="w-4 h-4" /> Send
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ================= ANNOUNCEMENTS ================= */
export function AnnouncementsPage() {
  const { activeUserName } = useAppStore();
  const announcements = useLiveQuery(() => db.announcements.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', category: 'General notice' as Announcement['category'] });

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error('Title is required.'); return; }
    const now = new Date().toISOString();
    await db.announcements.add({
      id: makeId('ANN'),
      title: form.title.trim(),
      description: form.description.trim() || 'Local demonstration notice.',
      category: form.category,
      branchId: 'all',
      audience: 'All parents',
      publishDate: todayISO(),
      expiryDate: todayISO(),
      priority: 'normal',
      pinned: false,
      acknowledgmentRequired: false,
      acknowledgedCount: 0,
      status: 'published',
      createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
    });
    toast.success('Announcement published locally.');
    setOpen(false);
    setForm({ title: '', description: '', category: 'General notice' });
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Announcements & Digital Notice Board"
        description="Local notice board demonstration."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New Notice</Button>}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {announcements.map((a) => (
          <Card key={a.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold text-sm font-heading">{a.title}</h3>
              <StatusBadge status={a.status} label={a.category} />
            </div>
            <p className="text-xs text-muted-foreground">{a.description}</p>
            <p className="text-[11px] text-muted-foreground pt-1 border-t">
              Published {formatDate(a.publishDate)} · {a.acknowledgedCount} local acknowledgments
            </p>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Publish Announcement">
        <div className="space-y-3">
          <FormField label="Title" required><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <FormField label="Category">
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>
              <option>General notice</option>
              <option>Holiday</option>
              <option>Event</option>
              <option>Parent meeting</option>
              <option>Meal menu update</option>
            </select>
          </FormField>
          <FormField label="Description"><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Publish</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================= MEDIA ALBUMS (Consent-Checked) ================= */
export function MediaAlbumsPage() {
  const albums = useLiveQuery(() => db.mediaAlbums.toArray(), []) ?? [];
  const consents = useLiveQuery(() => db.consentRecords.toArray(), []) ?? [];
  const today = todayISO();

  const tryPublish = async (albumId: string, childIds: string[]) => {
    const check = canPublishMediaForChildren(consents, childIds, today);
    if (!check.allowed) {
      toast.error(`Cannot publish: ${check.missingChildIds.length} linked child(ren) lack active media consent.`);
      return;
    }
    await db.mediaAlbums.update(albumId, { status: 'published', consentCheckPassed: true });
    toast.success('Consent verified — album published in local demo.');
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Media Albums (Consent-Aware)"
        description="Uses non-identifying educational artwork placeholders only. No real child photographs are seeded."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {albums.map((alb) => (
          <Card key={alb.id} className="overflow-hidden">
            <div className="h-28 flex items-center justify-center text-white" style={{ backgroundColor: alb.accentColor }}>
              <Image className="w-9 h-9 opacity-85" />
            </div>
            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-xs">{alb.name}</p>
                <StatusBadge status={alb.status} />
              </div>
              <p className="text-[11px] text-muted-foreground">{alb.itemCount} demo items · {formatDate(alb.date)}</p>
              {alb.status !== 'published' && (
                <Button size="sm" variant="outline" className="w-full" onClick={() => tryPublish(alb.id, alb.childIds)}>
                  <ShieldCheck className="w-3.5 h-3.5" /> Verify Consent & Publish
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ================= PARENT REQUESTS ================= */
export function ParentRequestsPage() {
  const requests = useLiveQuery(() => db.parentRequests.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];

  const columns: ColumnDef<ParentRequest>[] = [
    { accessorKey: 'requestCode', header: 'ID' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'requestType', header: 'Type' },
    { accessorKey: 'requestedDate', header: 'Date', cell: ({ row }) => formatDate(row.original.requestedDate) },
    { accessorKey: 'description', header: 'Details', cell: ({ row }) => <span className="text-xs line-clamp-1 max-w-[200px]">{row.original.description}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'act',
      header: 'Review',
      cell: ({ row }) =>
        row.original.status === 'submitted' || row.original.status === 'under_review' ? (
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" onClick={async () => { await db.parentRequests.update(row.original.id, { status: 'approved', response: 'Approved in local demo.' }); toast.success('Request approved.'); }}>
              Approve
            </Button>
            <Button size="sm" variant="ghost" onClick={async () => { await db.parentRequests.update(row.original.id, { status: 'rejected' }); toast.info('Request rejected.'); }}>
              Reject
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Parent Requests & Support"
        description="Review submitted leave notices, pickup authorization requests, and appointments."
      />
      <DataTable data={requests} columns={columns} searchPlaceholder="Search parent requests..." />
    </div>
  );
}
