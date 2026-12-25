import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/domain/services/referenceService';
import { calculateBudgetSummary } from '@/domain/calculations/finance';
import { generateFilmPoster, formatCompactCurrency, formatDate, generateId } from '@/lib/utils';
import type { FilmProject, ProductionType, ProjectStatus } from '@/database/schema';
import { Button, Card, CardContent, CardHeader, CardTitle, Dialog, DialogContent, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { toast } from 'sonner';
import { ArrowLeft, Grid3X3, List, Plus, Archive, FileText } from 'lucide-react';
import { generateBrandedPdf } from '@/lib/exporters';

const PROD_TYPES: ProductionType[] = ['Feature Film', 'Short Film', 'Web Series', 'Television Production', 'Advertisement Film', 'Documentary', 'Music Video', 'Corporate Film', 'Digital Content Production'];
const STATUSES: ProjectStatus[] = ['Concept', 'Development', 'Approved for Demo Production', 'Pre-production', 'Casting', 'Shoot Preparation', 'Shooting', 'Post-production', 'Final Review', 'Delivery Recorded', 'Completed', 'On Hold', 'Cancelled', 'Archived'];

export function ProductionsPage() {
  const navigate = useNavigate();
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [openCreate, setOpenCreate] = useState(false);

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (typeFilter !== 'all' && p.type !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Film Productions"
        subtitle="Central workspace for feature films, web series, short films, commercials, and documentaries."
        actions={
          <>
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button type="button" onClick={() => setView('grid')} className={`px-2.5 py-1.5 text-xs flex items-center gap-1 ${view === 'grid' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'}`}>
                <Grid3X3 className="h-3.5 w-3.5" /> Posters
              </button>
              <button type="button" onClick={() => setView('table')} className={`px-2.5 py-1.5 text-xs flex items-center gap-1 ${view === 'table' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'}`}>
                <List className="h-3.5 w-3.5" /> Table
              </button>
            </div>
            <Button size="sm" onClick={() => setOpenCreate(true)}>
              <Plus className="h-3.5 w-3.5" /> New Production
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Select className="w-48 h-8 text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select className="w-48 h-8 text-xs" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">All Types</option>
          {PROD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
      </div>

      {view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              onClick={() => navigate(`/productions/${p.id}`)}
              className="group cursor-pointer rounded-[12px] border border-border bg-card overflow-hidden shadow-cinematic-sm hover:border-primary/50 transition-all"
            >
              <div className="relative h-52 bg-[#111318]">
                <img src={p.posterUrl} alt={p.title} className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform" />
                <div className="absolute top-2.5 right-2.5"><StatusBadge status={p.status} /></div>
              </div>
              <div className="p-3.5 space-y-1.5">
                <div className="text-[10px] font-mono text-gold">{p.ref} • {p.type}</div>
                <h3 className="font-display font-bold text-sm truncate">{p.title}</h3>
                <p className="text-[11px] text-muted-foreground truncate">Dir: {p.director} • {p.genre}</p>
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-border/60">
                  <span className="text-muted-foreground">Budget</span>
                  <span className="font-semibold text-gold">{formatCompactCurrency(p.approvedBudget)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <SimpleDataTable
          rows={filtered}
          exportTitle="Film Productions Register"
          exportFilename="poeage-film-productions"
          searchFn={(r, q) => `${r.title} ${r.ref} ${r.director} ${r.producer} ${r.genre}`.toLowerCase().includes(q)}
          onRowClick={(r) => navigate(`/productions/${r.id}`)}
          columns={[
            { key: 'ref', label: 'Ref', render: (r) => <span className="font-mono text-gold">{r.ref}</span>, exportValue: (r) => r.ref },
            { key: 'title', label: 'Title', render: (r) => <span className="font-semibold">{r.title}</span>, exportValue: (r) => r.title },
            { key: 'type', label: 'Type', render: (r) => r.type, exportValue: (r) => r.type },
            { key: 'director', label: 'Director', render: (r) => r.director, exportValue: (r) => r.director },
            { key: 'producer', label: 'Producer', render: (r) => r.producer, exportValue: (r) => r.producer },
            { key: 'budget', label: 'Budget', render: (r) => formatCompactCurrency(r.approvedBudget), exportValue: (r) => r.approvedBudget },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} />, exportValue: (r) => r.status },
          ]}
        />
      )}

      <CreateProjectDialog open={openCreate} onOpenChange={setOpenCreate} branches={branches} />
    </div>
  );
}

function CreateProjectDialog({ open, onOpenChange, branches }: { open: boolean; onOpenChange: (v: boolean) => void; branches: { id: string; name: string }[] }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ProductionType>('Feature Film');
  const [genre, setGenre] = useState('Drama');
  const [language, setLanguage] = useState('Tamil');
  const [director, setDirector] = useState('Karthik Sundaram');
  const [producer, setProducer] = useState('Meera Krishnan');
  const [branchId, setBranchId] = useState('br-chn');
  const [budget, setBudget] = useState('15000000');
  const [desc, setDesc] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter a fictional production title.');
      return;
    }
    const ref = await nextReference('project');
    const id = generateId();
    const today = new Date().toISOString().slice(0, 10);
    const project: FilmProject = {
      id,
      ref,
      title: title.trim(),
      type,
      genre,
      language,
      branchId: branchId || branches[0]?.id || 'br-chn',
      posterUrl: generateFilmPoster(title.trim(), genre, '#D44B45', '#1F1518', '#101216'),
      producer,
      director,
      productionManager: 'Surya Balaji',
      estimatedDurationMin: type === 'Short Film' ? 25 : type === 'Advertisement Film' ? 3 : 130,
      startDate: today,
      plannedShootStart: today,
      plannedShootEnd: today,
      plannedDeliveryDate: today,
      approvedBudget: Math.max(0, Number(budget) || 0),
      description: desc || `Original fictional ${type.toLowerCase()} created inside Poeage Film ERP.`,
      status: 'Development',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await db.projects.put(project);
    await logActivity('Productions', 'Created', ref, `Created fictional project "${project.title}"`);
    toast.success(`Production ${ref} created.`);
    onOpenChange(false);
    setTitle('');
    setDesc('');
    navigate(`/productions/${id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="New Film Production" description="Create an original fictional production record in IndexedDB.">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label>Fictional Production Title *</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Dawn Over Marina" required />
            </div>
            <div>
              <Label>Production Type</Label>
              <Select value={type} onChange={(e) => setType(e.target.value as ProductionType)}>
                {PROD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
            <div>
              <Label>Genre</Label>
              <Input value={genre} onChange={(e) => setGenre(e.target.value)} />
            </div>
            <div>
              <Label>Language</Label>
              <Input value={language} onChange={(e) => setLanguage(e.target.value)} />
            </div>
            <div>
              <Label>Branch</Label>
              <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Director</Label>
              <Input value={director} onChange={(e) => setDirector(e.target.value)} />
            </div>
            <div>
              <Label>Producer</Label>
              <Input value={producer} onChange={(e) => setProducer(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label>Approved Demo Budget (INR)</Label>
              <Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} min={0} />
            </div>
            <div className="sm:col-span-2">
              <Label>Administrative Description</Label>
              <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Brief fictional synopsis..." />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Create Production</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NewProductionPage() {
  const navigate = useNavigate();
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  return (
    <div className="max-w-2xl">
      <PageHeader title="New Film Production" subtitle="Initialize a new fictional production project with generated poster artwork and unique reference ID." />
      <Card>
        <CardContent className="p-5">
          <CreateProjectDialog open={true} onOpenChange={() => navigate('/productions')} branches={branches} />
          <p className="text-xs text-muted-foreground">Fill the dialog to create a new production record.</p>
        </CardContent>
      </Card>
    </div>
  );
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'scenes' | 'characters' | 'shoots' | 'budget'>('overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const project = await db.projects.get(id);
    if (!project) return null;
    const [scenes, characters, shootDays, budgetItems, milestones, postTasks] = await Promise.all([
      db.scenes.where('projectId').equals(id).toArray(),
      db.characters.where('projectId').equals(id).toArray(),
      db.shootDays.where('projectId').equals(id).toArray(),
      db.budgetItems.where('projectId').equals(id).toArray(),
      db.milestones.where('projectId').equals(id).toArray(),
      db.postTasks.where('projectId').equals(id).toArray(),
    ]);
    return { project, scenes, characters, shootDays, budgetItems, milestones, postTasks };
  }, [id]);

  if (!data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/productions')}><ArrowLeft className="h-4 w-4" /> Back</Button>
        <p className="text-sm text-muted-foreground">Production record not found or loading...</p>
      </div>
    );
  }

  const { project, scenes, characters, shootDays, budgetItems, milestones, postTasks } = data;
  const budget = calculateBudgetSummary(budgetItems);

  const exportOverviewPdf = () => {
    generateBrandedPdf({
      title: `Project Overview — ${project.title}`,
      reference: project.ref,
      subtitle: `${project.type} • ${project.genre} • ${project.language}`,
      headers: ['Metric', 'Value'],
      rows: [
        ['Status', project.status],
        ['Director', project.director],
        ['Producer', project.producer],
        ['Production Manager', project.productionManager],
        ['Planned Shoot Window', `${formatDate(project.plannedShootStart)} – ${formatDate(project.plannedShootEnd)}`],
        ['Scenes Recorded', `${scenes.length}`],
        ['Characters', `${characters.length}`],
        ['Shoot Days', `${shootDays.length}`],
        ['Approved Budget', formatCompactCurrency(project.approvedBudget)],
        ['Recorded Actual Cost', formatCompactCurrency(budget.actual)],
      ],
      filename: `${project.ref}-overview`,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/productions')}>
          <ArrowLeft className="h-4 w-4" /> All Productions
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportOverviewPdf}>
            <FileText className="h-3.5 w-3.5" /> Export PDF
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              const next = project.status === 'Archived' ? 'Development' : 'Archived';
              await db.projects.update(project.id, { status: next });
              toast.success(`Project status updated to ${next}.`);
            }}
          >
            <Archive className="h-3.5 w-3.5" /> {project.status === 'Archived' ? 'Restore' : 'Archive'}
          </Button>
        </div>
      </div>

      {/* Hero header */}
      <Card className="overflow-hidden">
        <div className="flex flex-col md:flex-row gap-5 p-5">
          <img src={project.posterUrl} alt={project.title} className="w-36 h-48 rounded-lg object-cover border border-border shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs text-gold">{project.ref}</span>
              <StatusBadge status={project.status} />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">{project.title}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">{project.description}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
              <div><div className="text-muted-foreground">Director</div><div className="font-medium">{project.director}</div></div>
              <div><div className="text-muted-foreground">Producer</div><div className="font-medium">{project.producer}</div></div>
              <div><div className="text-muted-foreground">Type / Genre</div><div className="font-medium">{project.type} • {project.genre}</div></div>
              <div><div className="text-muted-foreground">Approved Budget</div><div className="font-semibold text-gold">{formatCompactCurrency(project.approvedBudget)}</div></div>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-border pb-2">
        {(['overview', 'scenes', 'characters', 'shoots', 'budget'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${tab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Development Milestones ({milestones.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {milestones.length === 0 ? <p className="text-muted-foreground">No milestones recorded yet.</p> : milestones.map((m) => (
                <div key={m.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <div>
                    <div className="font-medium">{m.title}</div>
                    <div className="text-[11px] text-muted-foreground">{m.owner} • Target {formatDate(m.targetDate)}</div>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Post-production Queue ({postTasks.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {postTasks.slice(0, 6).map((pt) => (
                <div key={pt.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <div>
                    <div className="font-medium">{pt.title}</div>
                    <div className="text-[11px] text-muted-foreground">{pt.discipline} • {pt.stage}</div>
                  </div>
                  <StatusBadge status={pt.status} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'scenes' && (
        <SimpleDataTable
          rows={scenes}
          columns={[
            { key: 'num', label: 'Scene', render: (s) => <span className="font-mono text-gold">{s.sceneNumber}</span> },
            { key: 'heading', label: 'Heading', render: (s) => <span className="font-screenplay text-xs">{s.heading}</span> },
            { key: 'ie', label: 'INT/EXT', render: (s) => s.intExt },
            { key: 'dn', label: 'Time', render: (s) => s.dayNight },
            { key: 'min', label: 'Est Min', render: (s) => `${s.estimatedMinutes}m` },
            { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
          ]}
        />
      )}

      {tab === 'characters' && (
        <SimpleDataTable
          rows={characters}
          columns={[
            { key: 'ref', label: 'Ref', render: (c) => <span className="font-mono text-gold">{c.ref}</span> },
            { key: 'name', label: 'Character', render: (c) => <span className="font-semibold">{c.name}</span> },
            { key: 'cat', label: 'Category', render: (c) => c.category },
            { key: 'age', label: 'Playing Age', render: (c) => c.playingAgeRange },
            { key: 'scn', label: 'Scenes', render: (c) => c.estimatedSceneCount },
          ]}
        />
      )}

      {tab === 'shoots' && (
        <SimpleDataTable
          rows={shootDays}
          columns={[
            { key: 'ref', label: 'Ref', render: (s) => <span className="font-mono text-gold">{s.ref}</span> },
            { key: 'day', label: 'Day', render: (s) => `Day ${s.dayNumber}` },
            { key: 'date', label: 'Date', render: (s) => formatDate(s.date) },
            { key: 'call', label: 'Call', render: (s) => s.callTime },
            { key: 'scenes', label: 'Scenes', render: (s) => s.sceneIds.length },
            { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
          ]}
        />
      )}

      {tab === 'budget' && (
        <SimpleDataTable
          rows={budgetItems}
          columns={[
            { key: 'dept', label: 'Department', render: (b) => b.department },
            { key: 'cat', label: 'Category', render: (b) => b.category },
            { key: 'est', label: 'Approved', render: (b) => formatCompactCurrency(b.approvedAmount) },
            { key: 'act', label: 'Actual', render: (b) => formatCompactCurrency(b.actualAmount) },
            { key: 'paid', label: 'Paid', render: (b) => formatCompactCurrency(b.paidAmount) },
          ]}
        />
      )}
    </div>
  );
}
