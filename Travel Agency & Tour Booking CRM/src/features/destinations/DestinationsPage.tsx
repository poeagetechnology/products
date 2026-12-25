import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Globe, MapPin, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { Button, Card, CardContent, Input, Label, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea } from '@/components/ui/primitives';
import { uid } from '@/utils/cn';
import type { Destination } from '@/types/models';
import { toast } from 'sonner';

export const DestinationsPage: React.FC = () => {
  const [scope, setScope] = useState<'all' | 'Domestic' | 'International'>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Destination | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const destinations = useLiveQuery(() => db.destinations.toArray(), []) || [];
  const packages = useLiveQuery(() => db.packages.toArray(), []) || [];

  const [form, setForm] = useState({
    name: '',
    country: 'India',
    region: '',
    scope: 'Domestic' as 'Domestic' | 'International',
    category: 'Hill Station',
    typicalDuration: '4D / 3N',
    description: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      if (scope !== 'all' && d.scope !== scope) return false;
      if (q && !`${d.name} ${d.region} ${d.country} ${d.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [destinations, scope, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await db.destinations.add({
      id: uid('dest'),
      branchId: 'br-erode',
      name: form.name,
      country: form.country,
      region: form.region,
      scope: form.scope,
      category: form.category,
      imageUrl: destinations[0]?.imageUrl || '',
      description: form.description || `Demonstration destination profile for ${form.name}.`,
      sampleAttractions: [`${form.name} Viewpoint`, 'Local Heritage Square'],
      supportedTourCategories: ['Family Holiday', 'Customized Holiday'],
      typicalDuration: form.typicalDuration,
      accentColor: '#185A9D',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Destination "${form.name}" added.`);
    setCreateOpen(false);
    setForm({ ...form, name: '', region: '', description: '' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Destination Master Catalogue"
        subtitle="Domestic & international static demonstration destinations used across tour packages, enquiries, and itineraries."
        actions={
          <>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search destinations..." className="w-52" />
            <Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Add Destination</Button>
          </>
        }
      />

      <Tabs
        activeTab={scope}
        onChange={(t) => setScope(t as typeof scope)}
        tabs={[
          { id: 'all', label: 'All Destinations', count: destinations.length },
          { id: 'Domestic', label: 'Domestic', count: destinations.filter((d) => d.scope === 'Domestic').length },
          { id: 'International', label: 'International', count: destinations.filter((d) => d.scope === 'International').length },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((d) => {
          const pkgCount = packages.filter((p) => p.destinationId === d.id).length;
          return (
            <Card
              key={d.id}
              onClick={() => setSelected(d)}
              className="overflow-hidden cursor-pointer hover:border-primary/50 hover:shadow-elevated transition-all"
            >
              <div className="relative h-36 w-full overflow-hidden bg-surface-secondary">
                <img src={d.imageUrl} alt={d.name} className="h-full w-full object-cover" />
                <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  {d.scope}
                </span>
              </div>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-base font-semibold text-foreground">{d.name}</h3>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {d.region}, {d.country}
                    </div>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
                  <span>{d.category} · {d.typicalDuration}</span>
                  <span className="font-semibold text-primary tabular-nums">{pkgCount} pkg(s)</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name || ''} subtitle={selected ? `${selected.region}, ${selected.country} — ${selected.category}` : ''} size="lg">
        {selected && (
          <div className="space-y-4">
            <img src={selected.imageUrl} alt={selected.name} className="h-48 w-full rounded-lg object-cover" />
            <p className="text-sm text-muted-foreground leading-relaxed">{selected.description}</p>
            <div>
              <h4 className="text-xs font-semibold uppercase text-subtle-foreground mb-2">Sample Attractions (Demo)</h4>
              <div className="flex flex-wrap gap-2">
                {selected.sampleAttractions.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1 rounded-full bg-surface-secondary px-3 py-1 text-xs font-medium">
                    <Globe className="h-3 w-3 text-primary" /> {a}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Demonstration Destination">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Destination Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Country *</Label><Input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
            <div><Label>Region / State</Label><Input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></div>
            <div>
              <Label>Scope</Label>
              <Select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value as 'Domestic' | 'International' })}>
                <option value="Domestic">Domestic</option>
                <option value="International">International</option>
              </Select>
            </div>
            <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div><Label>Typical Duration</Label><Input value={form.typicalDuration} onChange={(e) => setForm({ ...form, typicalDuration: e.target.value })} /></div>
          </div>
          <div><Label>Description</Label><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Add Destination</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
