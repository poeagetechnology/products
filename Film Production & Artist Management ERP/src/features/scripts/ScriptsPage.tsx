import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/domain/services/referenceService';
import { generateId, formatDate } from '@/lib/utils';
import type { ScriptElement, ScriptElementType } from '@/database/schema';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader, StatusBadge } from '@/components/shared/Common';
import { generateBrandedPdf } from '@/lib/exporters';
import { toast } from 'sonner';
import { FileDown, Plus, Save, ScrollText, History } from 'lucide-react';

export function ScriptsPage() {
  const scripts = useLiveQuery(() => db.scripts.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeScript = scripts.find((s) => s.id === selectedId) || scripts[0];

  const versions =
    useLiveQuery(
      () => (activeScript ? db.scriptVersions.where('scriptId').equals(activeScript.id).toArray() : []),
      [activeScript?.id]
    ) || [];

  const latestVersion = [...versions].sort((a, b) => b.versionNumber - a.versionNumber)[0];
  const [draftElements, setDraftElements] = useState<ScriptElement[] | null>(null);
  const [newElType, setNewElType] = useState<ScriptElementType>('action');
  const [newElText, setNewElText] = useState('');
  const [changeNote, setChangeNote] = useState('');

  const elements = draftElements ?? latestVersion?.elements ?? [];

  const handleSelectScript = (id: string) => {
    setSelectedId(id);
    setDraftElements(null);
  };

  const handleAddElement = () => {
    if (!newElText.trim()) return;
    setDraftElements([
      ...elements,
      { id: generateId(), type: newElType, text: newElText.trim() },
    ]);
    setNewElText('');
  };

  const handleSaveRevision = async () => {
    if (!activeScript) return;
    const nextVer = (latestVersion?.versionNumber || 0) + 1;
    await db.scriptVersions.put({
      id: generateId(),
      scriptId: activeScript.id,
      projectId: activeScript.projectId,
      versionNumber: nextVer,
      label: `Rev ${nextVer} — Demo`,
      author: activeScript.writer,
      elements,
      changeSummary: changeNote || `Saved revision ${nextVer} via screenplay editor`,
      approved: false,
      createdAt: new Date().toISOString(),
    });
    await db.scripts.update(activeScript.id, {
      currentVersion: nextVer,
      revisionLabel: `Rev ${nextVer} — Demo`,
      updatedAt: new Date().toISOString(),
    });
    await logActivity('Scripts', 'Revision Saved', activeScript.ref, `Saved script revision ${nextVer}`);
    setChangeNote('');
    setDraftElements(null);
    toast.success(`Saved Revision ${nextVer} for "${activeScript.title}".`);
  };

  const handleNewScript = async () => {
    const p = projects[0];
    if (!p) return;
    const ref = await nextReference('script');
    const id = generateId();
    await db.scripts.put({
      id,
      ref,
      projectId: p.id,
      title: `New Original Script — ${ref}`,
      writer: 'Fictional Writer',
      language: 'Tamil / English',
      currentVersion: 1,
      revisionLabel: 'First Draft',
      status: 'Concept Draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    await db.scriptVersions.put({
      id: generateId(),
      scriptId: id,
      projectId: p.id,
      versionNumber: 1,
      label: 'First Draft',
      author: 'Fictional Writer',
      elements: [{ id: generateId(), type: 'scene_heading', text: '1. INT. STUDIO OFFICE - DAY', sceneNumber: '1' }],
      changeSummary: 'Created blank draft',
      approved: false,
      createdAt: new Date().toISOString(),
    });
    setSelectedId(id);
    toast.success(`Created screenplay ${ref}.`);
  };

  const handleExportPdf = () => {
    if (!activeScript) return;
    generateBrandedPdf({
      title: `Screenplay — ${activeScript.title}`,
      reference: activeScript.ref,
      subtitle: `Writer: ${activeScript.writer} • Version ${activeScript.currentVersion}`,
      headers: ['Element Type', 'Screenplay Text'],
      rows: elements.map((el) => [el.type.replace('_', ' ').toUpperCase(), el.text]),
      filename: `${activeScript.ref}-v${activeScript.currentVersion}`,
    });
  };

  const classFor = (t: ScriptElementType) => {
    switch (t) {
      case 'scene_heading': return 'screenplay-scene-heading text-gold';
      case 'action': return 'screenplay-action text-foreground/90';
      case 'character': return 'screenplay-character text-primary';
      case 'parenthetical': return 'screenplay-parenthetical text-muted-foreground';
      case 'dialogue': return 'screenplay-dialogue text-foreground';
      case 'transition': return 'screenplay-transition text-info';
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Screenplays & Script Editor"
        subtitle="Structured Courier Prime screenplay editor with immutable revision history and PDF export."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleNewScript}><Plus className="h-3.5 w-3.5" /> New Script</Button>
            <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={!activeScript}><FileDown className="h-3.5 w-3.5" /> Export PDF</Button>
            <Button size="sm" onClick={handleSaveRevision} disabled={!activeScript}><Save className="h-3.5 w-3.5" /> Save New Revision</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Script Library */}
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle className="flex items-center gap-2"><ScrollText className="h-4 w-4 text-gold" /> Library ({scripts.length})</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 max-h-[68vh] overflow-y-auto p-2.5">
            {scripts.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectScript(s.id)}
                className={`w-full text-left rounded-lg p-2.5 border transition-colors ${activeScript?.id === s.id ? 'bg-sidebar-active border-primary/40 text-foreground' : 'border-transparent hover:bg-accent'}`}
              >
                <div className="text-[10px] font-mono text-gold">{s.ref} • v{s.currentVersion}</div>
                <div className="text-xs font-semibold truncate mt-0.5">{s.title}</div>
                <div className="mt-1"><StatusBadge status={s.status} /></div>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Structured Editor */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>{activeScript?.title || 'Select a script'}</CardTitle>
                {activeScript && (
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {activeScript.ref} • Writer: {activeScript.writer} • Current: {activeScript.revisionLabel}
                  </p>
                )}
              </div>
              {draftElements && <span className="text-[11px] font-medium text-warning">Unsaved edits</span>}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border bg-background/80 p-5 min-h-[360px] max-h-[480px] overflow-y-auto screenplay-page">
              {elements.map((el) => (
                <div key={el.id} className={classFor(el.type)}>
                  {el.text}
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <Select className="sm:w-44 h-8 text-xs" value={newElType} onChange={(e) => setNewElType(e.target.value as ScriptElementType)}>
                  <option value="scene_heading">Scene Heading</option>
                  <option value="action">Action</option>
                  <option value="character">Character</option>
                  <option value="parenthetical">Parenthetical</option>
                  <option value="dialogue">Dialogue</option>
                  <option value="transition">Transition</option>
                </Select>
                <Textarea
                  value={newElText}
                  onChange={(e) => setNewElText(e.target.value)}
                  placeholder="Add structured screenplay element..."
                  className="min-h-[40px] flex-1 font-screenplay text-xs"
                />
                <Button type="button" size="sm" onClick={handleAddElement} className="shrink-0">Add</Button>
              </div>
              <div>
                <Label>Revision Summary (optional)</Label>
                <Input value={changeNote} onChange={(e) => setChangeNote(e.target.value)} placeholder="Describe changes before saving a new revision..." />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Version History */}
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-4 w-4 text-info" /> Version History</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {[...versions].sort((a, b) => b.versionNumber - a.versionNumber).map((v) => (
              <div key={v.id} className="rounded-lg border border-border/70 bg-secondary/30 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gold">v{v.versionNumber} — {v.label}</span>
                  {v.approved && <StatusBadge status="Approved" />}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">{v.changeSummary}</p>
                <div className="text-[10px] text-muted-foreground mt-1">{formatDate(v.createdAt)} • {v.elements.length} elements</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
