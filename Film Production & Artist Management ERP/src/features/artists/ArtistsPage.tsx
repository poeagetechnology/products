import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/domain/services/referenceService';
import { formatCompactCurrency, formatDate, generateArtistAvatar, generateId } from '@/lib/utils';
import type { Artist, ArtistCategory } from '@/database/schema';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, DialogContent, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { generateBrandedPdf } from '@/lib/exporters';
import { toast } from 'sonner';
import { ArrowLeft, FileText, Grid3X3, List, Plus, Search } from 'lucide-react';

const ARTIST_CATS: ArtistCategory[] = [
  'Actor', 'Actress', 'Supporting Artist', 'Character Artist', 'Background Artist', 'Theatre Artist', 'Voice Artist', 'Dancer', 'Choreographer', 'Model', 'Anchor', 'Performer', 'Junior Artist', 'Other Creative Talent',
];

export function ArtistsPage() {
  const navigate = useNavigate();
  const artists = useLiveQuery(() => db.artists.toArray(), []) || [];
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [catFilter, setCatFilter] = useState('all');
  const [availFilter, setAvailFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [openAdd, setOpenAdd] = useState(false);

  const filtered = artists.filter((a) => {
    if (catFilter !== 'all' && a.category !== catFilter) return false;
    if (availFilter !== 'all' && a.availability !== availFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${a.name} ${a.ref} ${a.city} ${a.languages.join(' ')} ${a.skills.join(' ')}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const pageSize = 20;
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Artist Directory"
        subtitle="Searchable database of fictional adult artist profiles, skills, languages, availability, and sample portfolios."
        actions={
          <>
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button type="button" onClick={() => setView('grid')} className={`px-2.5 py-1.5 text-xs flex items-center gap-1 ${view === 'grid' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'}`}>
                <Grid3X3 className="h-3.5 w-3.5" /> Cards
              </button>
              <button type="button" onClick={() => setView('table')} className={`px-2.5 py-1.5 text-xs flex items-center gap-1 ${view === 'table' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'}`}>
                <List className="h-3.5 w-3.5" /> Table
              </button>
            </div>
            <Button size="sm" onClick={() => setOpenAdd(true)}><Plus className="h-3.5 w-3.5" /> Register Artist</Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search artist, skill, city..." className="h-8 pl-8 text-xs" />
        </div>
        <Select className="w-44 h-8 text-xs" value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
          <option value="all">All Categories</option>
          {ARTIST_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select className="w-40 h-8 text-xs" value={availFilter} onChange={(e) => { setAvailFilter(e.target.value); setPage(1); }}>
          <option value="all">All Availability</option>
          <option value="Available">Available</option>
          <option value="Partially Booked">Partially Booked</option>
          <option value="Booked">Booked</option>
        </Select>
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} fictional profiles</span>
      </div>

      {view === 'grid' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {pageItems.map((a) => (
              <div
                key={a.id}
                onClick={() => navigate(`/artists/${a.id}`)}
                className="cursor-pointer rounded-[11px] border border-border bg-card overflow-hidden shadow-cinematic-sm hover:border-primary/50 transition-all"
              >
                <div className="h-36 bg-[#111318] flex items-center justify-center relative overflow-hidden">
                  <img src={a.avatarUrl} alt={a.name} className="h-full w-full object-cover" />
                  <div className="absolute top-2 right-2"><StatusBadge status={a.availability} /></div>
                </div>
                <div className="p-3 space-y-1">
                  <div className="text-[10px] font-mono text-gold">{a.ref}</div>
                  <h3 className="font-semibold text-sm truncate">{a.name}</h3>
                  <div className="text-[11px] text-muted-foreground truncate">{a.category} • {a.city}</div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {a.languages.slice(0, 2).map((l) => <Badge key={l} tone="neutral" className="text-[10px] px-1.5 py-0">{l}</Badge>)}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {filtered.length > pageSize && (
            <div className="flex justify-center gap-2 pt-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <span className="text-xs text-muted-foreground self-center">Page {page} of {Math.ceil(filtered.length / pageSize)}</span>
              <Button size="sm" variant="outline" disabled={page * pageSize >= filtered.length} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </>
      ) : (
        <SimpleDataTable
          rows={filtered}
          exportTitle="Artist Directory"
          exportFilename="poeage-artist-directory"
          onRowClick={(r) => navigate(`/artists/${r.id}`)}
          columns={[
            { key: 'ref', label: 'Artist ID', render: (a) => <span className="font-mono text-gold">{a.ref}</span>, exportValue: (a) => a.ref },
            { key: 'name', label: 'Name', render: (a) => <span className="font-semibold">{a.name}</span>, exportValue: (a) => a.name },
            { key: 'cat', label: 'Category', render: (a) => a.category, exportValue: (a) => a.category },
            { key: 'city', label: 'City', render: (a) => a.city, exportValue: (a) => a.city },
            { key: 'lang', label: 'Languages', render: (a) => a.languages.join(', '), exportValue: (a) => a.languages.join('; ') },
            { key: 'rate', label: 'Demo Rate/Day', render: (a) => formatCompactCurrency(a.dailyRate), exportValue: (a) => a.dailyRate },
            { key: 'avail', label: 'Availability', render: (a) => <StatusBadge status={a.availability} />, exportValue: (a) => a.availability },
          ]}
        />
      )}

      <RegisterArtistDialog open={openAdd} onOpenChange={setOpenAdd} />
    </div>
  );
}

function RegisterArtistDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ArtistCategory>('Actor');
  const [city, setCity] = useState('Chennai');
  const [languages, setLanguages] = useState('Tamil, English');
  const [skills, setSkills] = useState('Dialogue Delivery, Stage Theatre');
  const [playingAge, setPlayingAge] = useState('25–32');
  const [rate, setRate] = useState('25000');
  const [bio, setBio] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter a fictional artist name.');
      return;
    }
    const ref = await nextReference('artist');
    const id = generateId();
    const artist: Artist = {
      id,
      ref,
      name: name.trim(),
      category,
      skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
      playingAgeRange: playingAge,
      city,
      languages: languages.split(',').map((s) => s.trim()).filter(Boolean),
      experience: 'Fictional adult talent profile (demo)',
      bio: bio || `Registered demonstration ${category.toLowerCase()} profile.`,
      training: 'Fictional workshop record',
      maskedPhone: '+91 98XXX XX000',
      email: `${name.trim().toLowerCase().replace(/\s+/g, '.')}@example.com`,
      avatarUrl: generateArtistAvatar(name.trim(), Math.floor(Math.random() * 10)),
      portfolioUrls: [],
      dailyRate: Math.max(0, Number(rate) || 0),
      availability: 'Available',
      unavailableDates: [],
      createdAt: new Date().toISOString(),
    };
    await db.artists.put(artist);
    await logActivity('Artists', 'Registered', ref, `Registered fictional artist "${artist.name}"`);
    toast.success(`Registered artist ${ref}.`);
    onOpenChange(false);
    setName('');
    setBio('');
    navigate(`/artists/${id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Register Fictional Adult Artist" description="Use fictional names, masked contacts, and example.com emails only.">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2"><Label>Fictional Artist Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Arjun Madhavan" required /></div>
            <div>
              <Label>Primary Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as ArtistCategory)}>
                {ARTIST_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} /></div>
            <div><Label>Languages (comma separated)</Label><Input value={languages} onChange={(e) => setLanguages(e.target.value)} /></div>
            <div><Label>Adult Playing-Age Range</Label><Input value={playingAge} onChange={(e) => setPlayingAge(e.target.value)} /></div>
            <div><Label>Skills (comma separated)</Label><Input value={skills} onChange={(e) => setSkills(e.target.value)} /></div>
            <div><Label>Configured Demo Rate / Day (INR)</Label><Input type="number" value={rate} onChange={(e) => setRate(e.target.value)} min={0} /></div>
            <div className="sm:col-span-2"><Label>Portfolio Introduction</Label><Textarea value={bio} onChange={(e) => setBio(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Register Artist</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NewArtistPage() {
  const navigate = useNavigate();
  return <RegisterArtistDialog open={true} onOpenChange={() => navigate('/artists')} />;
}

export function ArtistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    if (!id) return null;
    const artist = await db.artists.get(id);
    if (!artist) return null;
    const [applications, auditions, engagements, fees] = await Promise.all([
      db.applications.where('artistId').equals(id).toArray(),
      db.auditions.where('artistId').equals(id).toArray(),
      db.engagements.where('artistId').equals(id).toArray(),
      db.artistFees.where('artistId').equals(id).toArray(),
    ]);
    return { artist, applications, auditions, engagements, fees };
  }, [id]);

  if (!data) {
    return <Button variant="ghost" size="sm" onClick={() => navigate('/artists')}><ArrowLeft className="h-4 w-4" /> Back to Artists</Button>;
  }

  const { artist, applications, auditions, engagements, fees } = data;

  const exportProfilePdf = () => {
    generateBrandedPdf({
      title: `Artist Profile Sheet — ${artist.name}`,
      reference: artist.ref,
      subtitle: `${artist.category} • ${artist.city} • Fictional Demo Profile`,
      headers: ['Field', 'Details'],
      rows: [
        ['Artist ID', artist.ref],
        ['Category', artist.category],
        ['Playing-Age Range', artist.playingAgeRange],
        ['Languages', artist.languages.join(', ')],
        ['Skills', artist.skills.join(', ')],
        ['Availability', artist.availability],
        ['Configured Rate', `${formatCompactCurrency(artist.dailyRate)} / day`],
        ['Demo Email', artist.email],
        ['Applications', String(applications.length)],
        ['Auditions', String(auditions.length)],
      ],
      filename: `${artist.ref}-profile`,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate('/artists')}><ArrowLeft className="h-4 w-4" /> Artist Directory</Button>
        <Button variant="outline" size="sm" onClick={exportProfilePdf}><FileText className="h-3.5 w-3.5" /> Profile PDF</Button>
      </div>

      <Card>
        <CardContent className="p-5 flex flex-col sm:flex-row gap-5">
          <img src={artist.avatarUrl} alt={artist.name} className="w-32 h-32 rounded-xl object-cover border border-border shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs text-gold">{artist.ref}</span>
              <StatusBadge status={artist.availability} />
              <Badge tone="neutral">Sample Demo Profile</Badge>
            </div>
            <h1 className="font-display text-2xl font-bold">{artist.name}</h1>
            <p className="text-xs text-muted-foreground">{artist.bio}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div><div className="text-muted-foreground">Category</div><div className="font-medium">{artist.category}</div></div>
              <div><div className="text-muted-foreground">City</div><div className="font-medium">{artist.city}</div></div>
              <div><div className="text-muted-foreground">Playing Age</div><div className="font-medium">{artist.playingAgeRange}</div></div>
              <div><div className="text-muted-foreground">Demo Rate</div><div className="font-semibold text-gold">{formatCompactCurrency(artist.dailyRate)}/day</div></div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {artist.skills.map((s) => <Badge key={s} tone="info">{s}</Badge>)}
              {artist.languages.map((l) => <Badge key={l} tone="gold">{l}</Badge>)}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Casting Applications ({applications.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {applications.length === 0 ? <p className="text-muted-foreground">No casting applications recorded.</p> : applications.map((app) => (
              <div key={app.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                <div><div className="font-mono text-gold">{app.ref}</div><div className="text-muted-foreground">{formatDate(app.appliedDate)}</div></div>
                <StatusBadge status={app.stage} />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Engagements & Fee Records ({engagements.length} / {fees.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {engagements.length === 0 ? <p className="text-muted-foreground">No engagements recorded.</p> : engagements.map((e) => (
              <div key={e.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                <div><div className="font-mono text-gold">{e.ref}</div><div className="text-muted-foreground">{e.feeModel} • {formatCompactCurrency(e.totalAgreedFee)}</div></div>
                <StatusBadge status={e.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
