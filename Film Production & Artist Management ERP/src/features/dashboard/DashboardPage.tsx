import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { calculateBudgetSummary } from '@/domain/calculations/finance';
import { formatCompactCurrency, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '@/components/ui/primitives';
import { KpiCard, PageHeader, StatusBadge } from '@/components/shared/Common';
import {
  Film,
  Clapperboard,
  Users,
  Megaphone,
  Calendar,
  Layers,
  Wallet,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Scissors,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export function DashboardPage() {
  const navigate = useNavigate();
  const activeProjectId = useAppStore((s) => s.activeProjectId);

  const data = useLiveQuery(async () => {
    const [
      projects,
      artists,
      calls,
      applications,
      auditions,
      shootDays,
      scenes,
      budgetItems,
      artistFees,
      pos,
      eqRes,
      activityLogs,
      postTasks,
      callSheets,
    ] = await Promise.all([
      db.projects.toArray(),
      db.artists.toArray(),
      db.castingCalls.toArray(),
      db.applications.toArray(),
      db.auditions.toArray(),
      db.shootDays.toArray(),
      db.scenes.toArray(),
      db.budgetItems.toArray(),
      db.artistFees.toArray(),
      db.purchaseOrders.toArray(),
      db.equipmentReservations.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(8).toArray(),
      db.postTasks.toArray(),
      db.callSheets.toArray(),
    ]);
    return {
      projects,
      artists,
      calls,
      applications,
      auditions,
      shootDays,
      scenes,
      budgetItems,
      artistFees,
      pos,
      eqRes,
      activityLogs,
      postTasks,
      callSheets,
    };
  }, []);

  if (!data) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Loading cinematic command centre...</div>;
  }

  const filterByProject = <T extends { projectId?: string }>(items: T[]) =>
    activeProjectId === 'all' ? items : items.filter((i) => i.projectId === activeProjectId);

  const projects = activeProjectId === 'all' ? data.projects : data.projects.filter((p) => p.id === activeProjectId);
  const scenes = filterByProject(data.scenes);
  const shootDays = filterByProject(data.shootDays);
  const calls = filterByProject(data.calls);
  const applications = filterByProject(data.applications);
  const auditions = filterByProject(data.auditions);
  const budgetItems = filterByProject(data.budgetItems);
  const artistFees = filterByProject(data.artistFees);
  const pos = filterByProject(data.pos);
  const postTasks = filterByProject(data.postTasks);

  const activeCount = projects.filter((p) => !['Completed', 'Cancelled', 'Archived'].includes(p.status)).length;
  const preProdCount = projects.filter((p) => ['Pre-production', 'Casting', 'Shoot Preparation'].includes(p.status)).length;
  const shootingCount = projects.filter((p) => p.status === 'Shooting').length;
  const postCount = projects.filter((p) => ['Post-production', 'Final Review'].includes(p.status)).length;
  const openCalls = calls.filter((c) => ['Open — Demo', 'Applications Under Review', 'Auditions Scheduled'].includes(c.status)).length;
  const completedScenes = scenes.filter((s) => s.status === 'Completed').length;
  const pendingArtistPayments = artistFees.reduce((s, f) => s + Math.max(0, f.agreedFee - f.paidAmount), 0);
  const outstandingVendors = pos.reduce((s, po) => s + Math.max(0, po.billedAmount - po.paidAmount), 0);
  const budget = calculateBudgetSummary(budgetItems);

  const pipelineStages = [
    { label: 'Development', statuses: ['Concept', 'Development', 'Approved for Demo Production'] },
    { label: 'Pre-production', statuses: ['Pre-production'] },
    { label: 'Casting', statuses: ['Casting'] },
    { label: 'Shoot Prep', statuses: ['Shoot Preparation'] },
    { label: 'Shooting', statuses: ['Shooting'] },
    { label: 'Post-production', statuses: ['Post-production', 'Final Review'] },
    { label: 'Delivery', statuses: ['Delivery Recorded'] },
    { label: 'Completed', statuses: ['Completed'] },
  ].map((st) => ({
    name: st.label,
    count: data.projects.filter((p) => st.statuses.includes(p.status)).length,
  }));

  const upcomingShoots = shootDays
    .filter((s) => s.status !== 'Completed' && s.status !== 'Cancelled')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  const featuredProjects = projects.slice(0, 4);
  const overdueEquip = data.eqRes.filter((e) => e.status === 'Overdue').length;
  const pendingDraftCalls = data.callSheets.filter((c) => c.status === 'Draft').length;
  const pendingPostReview = postTasks.filter((t) => t.status === 'Review Pending').length;
  const pendingCastingDecisions = applications.filter((a) => a.stage === 'Shortlisted' || a.stage === 'Final Review').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Production Command Centre"
        subtitle="Real-time overview of active productions, casting pipelines, shooting schedules, budgets, and post-production."
        badge="Poeage Film ERP"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/stripboard')}>
              <Calendar className="h-3.5 w-3.5" /> Stripboard
            </Button>
            <Button size="sm" onClick={() => navigate('/productions/new')}>
              <Plus className="h-3.5 w-3.5" /> New Production
            </Button>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <KpiCard label="Active Productions" value={activeCount} hint={`${preProdCount} pre-prod • ${shootingCount} shooting`} icon={<Film className="h-4 w-4" />} tone="primary" onClick={() => navigate('/productions')} />
        <KpiCard label="Shooting Now" value={shootingCount} hint={`${postCount} in post-production`} icon={<Clapperboard className="h-4 w-4" />} tone="gold" onClick={() => navigate('/shoot-schedule')} />
        <KpiCard label="Registered Artists" value={data.artists.length} hint="Fictional adult profiles" icon={<Users className="h-4 w-4" />} tone="info" onClick={() => navigate('/artists')} />
        <KpiCard label="Active Casting Calls" value={openCalls} hint={`${auditions.length} audition records`} icon={<Megaphone className="h-4 w-4" />} tone="warning" onClick={() => navigate('/casting-calls')} />
        <KpiCard label="Scenes Complete" value={`${completedScenes}/${scenes.length}`} hint="From breakdown records" icon={<Layers className="h-4 w-4" />} tone="success" onClick={() => navigate('/scenes')} />
        <KpiCard label="Budget Utilized" value={`${budget.utilizationPct}%`} hint={`${formatCompactCurrency(budget.actual)} / ${formatCompactCurrency(budget.approved)}`} icon={<Wallet className="h-4 w-4" />} tone="gold" onClick={() => navigate('/budgets')} />
      </div>

      {/* Featured Production Poster Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Featured Productions</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/productions')}>
            View all ({data.projects.length}) <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {featuredProjects.map((p) => {
            const pShoots = data.shootDays.filter((s) => s.projectId === p.id);
            const doneShoots = pShoots.filter((s) => s.status === 'Completed').length;
            const pct = pShoots.length > 0 ? Math.round((doneShoots / pShoots.length) * 100) : 25;
            return (
              <div
                key={p.id}
                onClick={() => navigate(`/productions/${p.id}`)}
                className="group cursor-pointer rounded-[12px] border border-border bg-card overflow-hidden shadow-cinematic-sm hover:border-primary/50 transition-all flex flex-col"
              >
                <div className="relative h-44 bg-[#111318] overflow-hidden">
                  <img
                    src={p.posterUrl}
                    alt={`${p.title} fictional concept poster`}
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute top-2.5 right-2.5">
                    <StatusBadge status={p.status} />
                  </div>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="text-[10px] font-mono text-gold">{p.ref} • {p.type}</div>
                    <h3 className="font-display font-bold text-sm text-foreground mt-0.5 truncate">{p.title}</h3>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      Dir: {p.director} • Prod: {p.producer}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>Shoot Progress ({doneShoots}/{pShoots.length || 8} days)</span>
                      <span className="font-semibold text-foreground">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Production Pipeline Chart + Attention Required */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Production Pipeline Distribution</CardTitle>
              <Badge tone="neutral">{data.projects.length} total projects</Badge>
            </div>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineStages} margin={{ top: 8, right: 12, left: -18, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(132,144,158,0.18)" />
                <XAxis dataKey="name" tick={{ fill: '#84909E', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#84909E', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#191D23', border: '1px solid #323944', borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="count" fill="#D44B45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" /> Attention Required
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { label: 'Pending casting decisions', count: pendingCastingDecisions, to: '/casting', tone: 'warning' as const },
              { label: 'Equipment returns overdue', count: overdueEquip, to: '/equipment', tone: 'danger' as const },
              { label: 'Draft call sheets awaiting approval', count: pendingDraftCalls, to: '/call-sheets', tone: 'info' as const },
              { label: 'Post-production reviews pending', count: pendingPostReview, to: '/post-production', tone: 'gold' as const },
              { label: 'Pending artist payments', count: formatCompactCurrency(pendingArtistPayments), to: '/artist-payments', tone: 'primary' as const },
              { label: 'Outstanding vendor payables', count: formatCompactCurrency(outstandingVendors), to: '/vendors', tone: 'danger' as const },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.to)}
                className="w-full flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-secondary/35 px-3 py-2 text-left hover:border-primary/40 transition-colors"
              >
                <span className="text-xs text-foreground truncate">{item.label}</span>
                <Badge tone={item.tone}>{item.count}</Badge>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Shoots + Casting & Budget Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Shooting Schedule</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/shoot-schedule')}>
                Open Schedule <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[10px] uppercase text-muted-foreground">
                  <th className="px-4 py-2.5">Shoot Day</th>
                  <th className="px-4 py-2.5">Project</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Call Time</th>
                  <th className="px-4 py-2.5">Scenes</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {upcomingShoots.map((sd) => {
                  const proj = data.projects.find((p) => p.id === sd.projectId);
                  return (
                    <tr key={sd.id} className="hover:bg-accent/40">
                      <td className="px-4 py-2.5 font-mono text-gold">Day {sd.dayNumber}</td>
                      <td className="px-4 py-2.5 font-medium truncate max-w-[180px]">{proj?.title || '—'}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(sd.date)}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">{sd.callTime}</td>
                      <td className="px-4 py-2.5">{sd.sceneIds.length} scenes</td>
                      <td className="px-4 py-2.5"><StatusBadge status={sd.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-gold" /> Budget Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Approved Budget</span><span className="font-semibold">{formatCompactCurrency(budget.approved)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Committed Cost</span><span className="font-semibold">{formatCompactCurrency(budget.committed)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Recorded Actual</span><span className="font-semibold text-gold">{formatCompactCurrency(budget.actual)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Paid Amount</span><span className="font-semibold text-success">{formatCompactCurrency(budget.paid)}</span></div>
              <div className="flex justify-between border-t border-border pt-2"><span className="text-muted-foreground">Variance (Actual − Approved)</span><span className={budget.variance > 0 ? 'font-semibold text-destructive' : 'font-semibold text-success'}>{formatCompactCurrency(budget.variance)}</span></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Scissors className="h-4 w-4 text-primary" /> Casting Snapshot</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-secondary/45 p-2.5">
                <div className="text-muted-foreground text-[10px] uppercase">Applications</div>
                <div className="font-display text-lg font-bold mt-0.5">{applications.length}</div>
              </div>
              <div className="rounded-lg bg-secondary/45 p-2.5">
                <div className="text-muted-foreground text-[10px] uppercase">Auditions</div>
                <div className="font-display text-lg font-bold mt-0.5">{auditions.length}</div>
              </div>
              <div className="rounded-lg bg-secondary/45 p-2.5">
                <div className="text-muted-foreground text-[10px] uppercase">Shortlisted</div>
                <div className="font-display text-lg font-bold text-warning mt-0.5">
                  {applications.filter((a) => a.stage === 'Shortlisted').length}
                </div>
              </div>
              <div className="rounded-lg bg-secondary/45 p-2.5">
                <div className="text-muted-foreground text-[10px] uppercase">Selected</div>
                <div className="font-display text-lg font-bold text-success mt-0.5">
                  {applications.filter((a) => a.stage === 'Selected — Demo').length}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> Recent Activity</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/activity')}>
              Full History <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {data.activityLogs.map((log) => (
            <div key={log.id} className="rounded-lg border border-border/70 bg-secondary/25 p-3">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span className="font-semibold text-gold">{log.module}</span>
                <span className="font-mono">{log.recordRef}</span>
              </div>
              <p className="text-xs text-foreground mt-1 line-clamp-2">{log.description}</p>
              <div className="text-[10px] text-muted-foreground mt-1.5">{log.userRole} • {formatDate(log.timestamp)}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
