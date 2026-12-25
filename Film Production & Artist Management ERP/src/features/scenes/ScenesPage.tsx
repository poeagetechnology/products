import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { generateId } from '@/lib/utils';
import { formatEighths } from '@/domain/validators/scheduling';
import type { Scene } from '@/database/schema';
import { Button, Dialog, DialogContent, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';

export function ScenesPage() {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const scenes = useLiveQuery(() => db.scenes.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const [statusFilter, setStatusFilter] = useState('all');
  const [openAdd, setOpenAdd] = useState(false);

  const filtered = scenes.filter((s) => {
    if (activeProjectId !== 'all' && s.projectId !== activeProjectId) return false;
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Scene Breakdown"
        subtitle="Departmental breakdown records linked to script versions, locations, props, costumes, and estimated screen eighths."
        actions={
          <Button size="sm" onClick={() => setOpenAdd(true)}><Plus className="h-3.5 w-3.5" /> Add Scene</Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Select className="w-52 h-8 text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Scene Statuses</option>
          {['Not Scheduled', 'Breakdown In Progress', 'Breakdown Completed', 'Scheduled', 'Shooting Recorded', 'Partially Recorded', 'Completed', 'Reshoot Required'].map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </Select>
      </div>

      <SimpleDataTable
        rows={filtered}
        exportTitle="Scene Breakdown Report"
        exportFilename="poeage-scene-breakdown"
        searchPlaceholder="Search scene number, heading, location..."
        searchFn={(r, q) => `${r.sceneNumber} ${r.heading} ${r.storyLocation} ${r.propNames.join(' ')}`.toLowerCase().includes(q)}
        columns={[
          { key: 'num', label: 'Scene', render: (s) => <span className="font-mono font-bold text-gold">{s.sceneNumber}</span>, exportValue: (s) => s.sceneNumber },
          { key: 'proj', label: 'Project', render: (s) => projects.find((p) => p.id === s.projectId)?.title || '—', exportValue: (s) => projects.find((p) => p.id === s.projectId)?.title || '' },
          { key: 'heading', label: 'Scene Heading', render: (s) => <span className="font-screenplay text-xs">{s.heading}</span>, exportValue: (s) => s.heading },
          { key: 'ie', label: 'Class', render: (s) => `${s.intExt} / ${s.dayNight}`, exportValue: (s) => `${s.intExt} / ${s.dayNight}` },
          { key: 'pages', label: 'Pages', render: (s) => formatEighths(s.pageCountEighths), exportValue: (s) => formatEighths(s.pageCountEighths) },
          { key: 'props', label: 'Props', render: (s) => <span className="text-xs text-muted-foreground">{s.propNames.join(', ') || '—'}</span>, exportValue: (s) => s.propNames.join('; ') },
          { key: 'min', label: 'Est Min', render: (s) => `${s.estimatedMinutes}m`, exportValue: (s) => s.estimatedMinutes },
          { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} />, exportValue: (s) => s.status },
        ]}
      />

      <AddSceneDialog open={openAdd} onOpenChange={setOpenAdd} projects={projects} />
    </div>
  );
}

function AddSceneDialog({ open, onOpenChange, projects }: { open: boolean; onOpenChange: (v: boolean) => void; projects: { id: string; title: string }[] }) {
  const [projectId, setProjectId] = useState(projects[0]?.id || 'proj-1');
  const [sceneNumber, setSceneNumber] = useState('17');
  const [intExt, setIntExt] = useState<Scene['intExt']>('INT');
  const [dayNight, setDayNight] = useState<Scene['dayNight']>('DAY');
  const [storyLocation, setStoryLocation] = useState('');
  const [description, setDescription] = useState('');
  const [minutes, setMinutes] = useState('60');
  const [propsText, setPropsText] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyLocation.trim()) {
      toast.error('Please enter a story location.');
      return;
    }
    const id = generateId();
    const heading = `${intExt}. ${storyLocation.trim().toUpperCase()} - ${dayNight}`;
    await db.scenes.put({
      id,
      projectId: projectId || projects[0]?.id || 'proj-1',
      sceneNumber,
      heading,
      description,
      intExt,
      dayNight,
      storyLocation: storyLocation.trim(),
      pageCountEighths: 8,
      characterIds: [],
      backgroundArtistCount: 0,
      propNames: propsText ? propsText.split(',').map((s) => s.trim()).filter(Boolean) : [],
      costumeRefs: [],
      makeupRefs: [],
      estimatedMinutes: Number(minutes) || 60,
      status: 'Breakdown Completed',
    });
    await logActivity('Scenes', 'Created', `SCN-${sceneNumber}`, `Added scene breakdown "${heading}"`);
    toast.success(`Scene ${sceneNumber} added.`);
    onOpenChange(false);
    setStoryLocation('');
    setDescription('');
    setPropsText('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Add Scene Breakdown">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label>Film Project</Label>
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </Select>
            </div>
            <div><Label>Scene Number</Label><Input value={sceneNumber} onChange={(e) => setSceneNumber(e.target.value)} required /></div>
            <div><Label>Estimated Duration (min)</Label><Input type="number" value={minutes} onChange={(e) => setMinutes(e.target.value)} /></div>
            <div>
              <Label>INT / EXT</Label>
              <Select value={intExt} onChange={(e) => setIntExt(e.target.value as Scene['intExt'])}>
                <option value="INT">INT</option><option value="EXT">EXT</option><option value="INT/EXT">INT/EXT</option>
              </Select>
            </div>
            <div>
              <Label>DAY / NIGHT</Label>
              <Select value={dayNight} onChange={(e) => setDayNight(e.target.value as Scene['dayNight'])}>
                <option value="DAY">DAY</option><option value="NIGHT">NIGHT</option><option value="DAWN">DAWN</option><option value="DUSK">DUSK</option>
              </Select>
            </div>
            <div className="sm:col-span-2"><Label>Story Location *</Label><Input value={storyLocation} onChange={(e) => setStoryLocation(e.target.value)} placeholder="e.g., Mylapore Courtyard" required /></div>
            <div className="sm:col-span-2"><Label>Props (comma separated)</Label><Input value={propsText} onChange={(e) => setPropsText(e.target.value)} placeholder="Notebook, Brass Lamp, Coffee Cup" /></div>
            <div className="sm:col-span-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save Scene</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
