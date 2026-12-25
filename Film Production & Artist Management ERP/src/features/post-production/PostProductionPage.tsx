import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/domain/services/referenceService';
import { formatCompactCurrency, formatDate, generateId } from '@/lib/utils';
import type { PostTask } from '@/database/schema';
import { Badge, Button, Card, CardContent } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { toast } from 'sonner';
import { Upload } from 'lucide-react';

export function MediaLibraryPage() {
  const assets = useLiveQuery(() => db.mediaAssets.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const [catFilter, setCatFilter] = useState('all');
  const cats = Array.from(new Set(assets.map((a) => a.category)));
  const filtered = assets.filter((a) => catFilter === 'all' || a.category === catFilter);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Please import a small sample file under 5 MB (browser IndexedDB limit).');
      return;
    }
    const id = generateId();
    const ref = await nextReference('media');
    const url = URL.createObjectURL(file);
    await db.mediaBlobs.put({ id, blob: file, filename: file.name, mimeType: file.type });
    await db.mediaAssets.put({
      id,
      ref,
      projectId: projects[0]?.id || 'proj-1',
      category: 'Recorded Production Stills',
      title: file.name,
      filename: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      version: 1,
      thumbnailUrl: file.type.startsWith('image/') ? url : '',
      rightsNote: 'User-imported local demonstration sample file.',
      tags: ['imported', 'demo'],
      reviewStatus: 'Pending',
      createdAt: new Date().toISOString(),
    });
    await logActivity('Media Library', 'Imported', ref, `Imported local sample file "${file.name}"`);
    toast.success(`Imported ${file.name} into local browser storage.`);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Production Media Library"
        subtitle="Digital asset metadata and controlled IndexedDB Blob imports (max 5 MB demo files)."
        actions={
          <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover px-3 h-8 text-xs font-medium">
            <Upload className="h-3.5 w-3.5" /> Import Sample File
            <input type="file" accept="image/*,video/*" className="hidden" onChange={handleFileImport} />
          </label>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setCatFilter('all')} className={`px-2.5 py-1 rounded-md text-xs border ${catFilter === 'all' ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-accent'}`}>All ({assets.length})</button>
        {cats.map((c) => (
          <button key={c} type="button" onClick={() => setCatFilter(c)} className={`px-2.5 py-1 rounded-md text-xs border ${catFilter === c ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-accent'}`}>{c}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
        {filtered.slice(0, 25).map((m) => (
          <Card key={m.id} className="overflow-hidden">
            <div className="h-32 bg-[#111318] flex items-center justify-center overflow-hidden border-b border-border">
              {m.thumbnailUrl ? (
                <img src={m.thumbnailUrl} alt={m.title} className="h-full w-full object-cover" />
              ) : (
                <span className="text-[11px] text-muted-foreground">Sample Media</span>
              )}
            </div>
            <CardContent className="p-2.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-gold">{m.ref}</span>
                <StatusBadge status={m.reviewStatus} />
              </div>
              <div className="text-xs font-medium truncate">{m.title}</div>
              <div className="text-[10px] text-muted-foreground">{Math.round(m.sizeBytes / 1024)} KB • v{m.version}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function PostProductionPage({ discipline }: { discipline?: PostTask['discipline'] }) {
  const tasks = useLiveQuery(() => db.postTasks.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const filtered = discipline ? tasks.filter((t) => t.discipline === discipline) : tasks;

  const advanceStatus = async (t: PostTask) => {
    const next: PostTask['status'] =
      t.status === 'Draft' ? 'In Progress' :
      t.status === 'In Progress' ? 'Review Pending' :
      t.status === 'Review Pending' ? 'Approved — Demo' :
      t.status === 'Approved — Demo' ? 'Ready for Delivery' : 'Delivery Recorded';
    await db.postTasks.update(t.id, { status: next });
    toast.success(`Updated "${t.title}" to ${next}.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={discipline ? `${discipline} Tracker` : 'Post-production Pipeline'}
        subtitle="Administrative workflow tracking for editing, VFX, sound, music, colour grading, and master deliverables."
      />
      <SimpleDataTable
        rows={filtered}
        exportTitle={discipline ? `${discipline} Tracker` : 'Post-production Pipeline'}
        exportFilename={`poeage-post-${(discipline || 'all').toLowerCase()}`}
        searchFn={(r, q) => `${r.title} ${r.sequenceOrScene} ${r.assignee} ${r.stage}`.toLowerCase().includes(q)}
        columns={[
          { key: 'seq', label: 'Seq/Scn', render: (t) => <span className="font-mono text-gold">{t.sequenceOrScene}</span>, exportValue: (t) => t.sequenceOrScene },
          { key: 'title', label: 'Deliverable Task', render: (t) => <span className="font-medium">{t.title}</span>, exportValue: (t) => t.title },
          { key: 'proj', label: 'Project', render: (t) => projects.find((p) => p.id === t.projectId)?.title || '—', exportValue: (t) => projects.find((p) => p.id === t.projectId)?.title || '' },
          { key: 'disc', label: 'Discipline', render: (t) => <Badge tone="neutral">{t.discipline}</Badge>, exportValue: (t) => t.discipline },
          { key: 'stage', label: 'Stage', render: (t) => t.stage, exportValue: (t) => t.stage },
          { key: 'due', label: 'Due', render: (t) => formatDate(t.dueDate), exportValue: (t) => t.dueDate },
          { key: 'cost', label: 'Est Cost', render: (t) => formatCompactCurrency(t.estimatedCost), exportValue: (t) => t.estimatedCost },
          { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} />, exportValue: (t) => t.status },
          {
            key: 'act',
            label: 'Action',
            render: (t) => (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => advanceStatus(t)}>
                Advance
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}
