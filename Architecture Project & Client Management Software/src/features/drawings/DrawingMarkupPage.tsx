import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, GitBranch, MessageSquarePlus, ZoomIn, ZoomOut } from 'lucide-react';
import { db } from '@/database/db';
import { getNextRevision } from '@/services/calculations/architecture';
import { logActivity } from '@/services/activity';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatDate, generateId } from '@/utils/format';

export const DrawingMarkupPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const drawing = useLiveQuery(() => (id ? db.drawings.get(id) : undefined), [id]);
  const revisions = useLiveQuery(() => (id ? db.drawingRevisions.where('drawingId').equals(id).toArray() : []), [id]) ?? [];
  const markups = useLiveQuery(() => (id ? db.drawingMarkups.where('drawingId').equals(id).toArray() : []), [id]) ?? [];

  const [zoom, setZoom] = useState(1);
  const [selectedTool, setSelectedTool] = useState<'marker' | 'rect' | 'circle'>('marker');
  const [markupComment, setMarkupComment] = useState('');
  const [markupColor, setMarkupColor] = useState('#b54545');
  const [revModalOpen, setRevModalOpen] = useState(false);
  const [revReason, setRevReason] = useState('');
  const [revDesc, setRevDesc] = useState('');

  if (!drawing) {
    return (
      <Card className="p-8 text-center space-y-3">
        <h2 className="text-lg font-semibold">Drawing Not Found</h2>
        <Button variant="primary" onClick={() => navigate('/drawings')}>Back to Drawing Register</Button>
      </Card>
    );
  }

  async function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!drawing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
    const yPct = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));
    const comment = markupComment.trim() || `Review annotation at (${xPct}%, ${yPct}%)`;
    const now = new Date().toISOString();
    const mkpId = generateId();

    await db.drawingMarkups.add({
      id: mkpId,
      drawingId: drawing.id,
      drawingNumber: drawing.drawingNumber,
      revision: drawing.currentRevision,
      shape: selectedTool,
      xPct,
      yPct,
      wPct: 12,
      hPct: 10,
      color: markupColor,
      comment,
      category: 'Drawing Review',
      assignedTo: drawing.preparedBy,
      priority: 'Medium',
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    });
    setMarkupComment('');
    toast.success('Markup annotation saved relative to drawing dimensions.');
  }

  async function createNewRevision(e: React.FormEvent) {
    e.preventDefault();
    if (!drawing) return;
    const nextRev = getNextRevision(drawing.currentRevision);
    const now = new Date().toISOString();

    await db.transaction('rw', db.drawings, db.drawingRevisions, async () => {
      await db.drawingRevisions.add({
        id: generateId(),
        drawingId: drawing.id,
        drawingNumber: drawing.drawingNumber,
        projectId: drawing.projectId,
        projectName: drawing.projectName,
        previousRevision: drawing.currentRevision,
        revision: nextRev,
        description: revDesc || 'Revised drawing sheet.',
        reason: revReason || 'Design update',
        preparedBy: drawing.preparedBy,
        checkedBy: drawing.checkedBy,
        revisionDate: now.slice(0, 10),
        isIssued: false,
        status: 'Draft',
        createdAt: now,
        updatedAt: now,
      });
      await db.drawings.update(drawing.id, {
        currentRevision: nextRev,
        status: 'Work in progress',
        updatedAt: now,
      });
    });

    await logActivity({
      action: 'Drawing Revised',
      entityType: 'Drawing',
      entityId: drawing.id,
      entityRef: `${drawing.drawingNumber} (${nextRev})`,
      projectId: drawing.projectId,
      projectName: drawing.projectName,
      description: `Created immutable revision ${nextRev} from ${drawing.currentRevision}. Previous revisions preserved.`,
    });

    setRevModalOpen(false);
    setRevDesc('');
    setRevReason('');
    toast.success(`Revision ${nextRev} created. Historical revisions remain preserved.`);
  }

  async function resolveMarkup(mkpId: string) {
    await db.drawingMarkups.update(mkpId, { status: 'Resolved', updatedAt: new Date().toISOString() });
    toast.success('Markup marked resolved.');
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/drawings')}>
        <ArrowLeft className="h-4 w-4" /> Back to Drawing Register
      </Button>

      <PageHeader
        title={`${drawing.drawingNumber} — ${drawing.title}`}
        subtitle={`${drawing.projectName} · ${drawing.discipline} · Sheet ${drawing.sheetSize} · Scale ${drawing.scaleRef}`}
        badge={`Rev ${drawing.currentRevision}`}
        actions={
          <>
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))} title="Zoom out">
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="font-mono-tech text-xs px-1">{Math.round(zoom * 100)}%</span>
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.min(2, z + 0.15))} title="Zoom in">
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button variant="primary" size="sm" onClick={() => setRevModalOpen(true)}>
              <GitBranch className="h-3.5 w-3.5" /> New Revision
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Sheet Preview & Click-to-Annotate */}
        <Card className="xl:col-span-2 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[var(--border)] pb-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Select
                value={selectedTool}
                onChange={(e) => setSelectedTool(e.target.value as any)}
                className="h-8 text-xs w-36"
              >
                <option value="marker">Issue Marker</option>
                <option value="rect">Rectangle Callout</option>
                <option value="circle">Cloud / Circle</option>
              </Select>
              <input
                type="color"
                value={markupColor}
                onChange={(e) => setMarkupColor(e.target.value)}
                className="h-8 w-10 rounded border border-[var(--border)] cursor-pointer"
                title="Annotation colour"
              />
              <Input
                value={markupComment}
                onChange={(e) => setMarkupComment(e.target.value)}
                placeholder="Type comment, then click drawing..."
                className="h-8 text-xs w-56"
              />
            </div>
            <Badge variant="status">{drawing.status}</Badge>
          </div>

          <div className="overflow-auto blueprint-grid rounded border border-[var(--border)] p-4 flex justify-center">
            <div
              onClick={handleCanvasClick}
              style={{ width: `${Math.round(640 * zoom)}px`, transition: 'width 150ms' }}
              className="relative shrink-0 border-2 border-[#243b53] bg-white shadow-md cursor-crosshair select-none"
            >
              <img
                src={drawing.previewImage || '/images/project-1.svg'}
                alt={drawing.title}
                className="w-full h-auto block pointer-events-none"
              />
              {markups.map((m, idx) => (
                <div
                  key={m.id}
                  title={`${m.comment} (${m.status})`}
                  style={{
                    position: 'absolute',
                    left: `${m.xPct}%`,
                    top: `${m.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                    borderColor: m.color,
                    backgroundColor: m.shape === 'marker' ? m.color : 'transparent',
                    width: m.shape === 'marker' ? 24 : `${m.wPct}%`,
                    height: m.shape === 'marker' ? 24 : `${m.hPct}%`,
                  }}
                  className={`flex items-center justify-center border-2 ${
                    m.shape === 'rect' ? 'rounded-sm' : 'rounded-full'
                  } text-white text-[10px] font-bold shadow`}
                >
                  {m.shape === 'marker' ? idx + 1 : ''}
                </div>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Click anywhere on the sheet preview to pin a percentage-anchored review markup. Original drawing files are never modified.
          </p>
        </Card>

        {/* Markups & Revision History */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <MessageSquarePlus className="h-4 w-4 text-[#b85c38]" /> Markups ({markups.length})
              </h3>
            </div>
            <div className="divide-y divide-[var(--border)] max-h-[260px] overflow-y-auto">
              {markups.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-3">No markups yet. Click the sheet to add one.</p>
              ) : (
                markups.map((m, idx) => (
                  <div key={m.id} className="py-2 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        #{idx + 1} · Rev {m.revision}
                      </span>
                      <Badge variant="status">{m.status}</Badge>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">{m.comment}</p>
                    {m.status === 'Open' && (
                      <Button variant="ghost" size="sm" onClick={() => resolveMarkup(m.id)} className="h-6 px-2 text-[10px]">
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-semibold mb-2">Immutable Revision History</h3>
            <div className="divide-y divide-[var(--border)]">
              {revisions.map((r) => (
                <div key={r.id} className="py-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="mono">{r.revision}</Badge>
                    <Badge variant="status">{r.status}</Badge>
                  </div>
                  <p className="text-[11px] text-[var(--text-primary)] mt-1">{r.description}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">
                    {formatDate(r.revisionDate)} · {r.preparedBy}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={revModalOpen} onClose={() => setRevModalOpen(false)} title={`Create New Revision (${getNextRevision(drawing.currentRevision)})`}>
        <form onSubmit={createNewRevision} className="space-y-3">
          <div>
            <Label required>Revision Description</Label>
            <Textarea value={revDesc} onChange={(e) => setRevDesc(e.target.value)} required placeholder="Describe drawing modifications..." />
          </div>
          <div>
            <Label required>Reason for Revision</Label>
            <Input value={revReason} onChange={(e) => setRevReason(e.target.value)} required placeholder="e.g., Client comment / RFI response / Structural coordination" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRevModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Revision {getNextRevision(drawing.currentRevision)}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
