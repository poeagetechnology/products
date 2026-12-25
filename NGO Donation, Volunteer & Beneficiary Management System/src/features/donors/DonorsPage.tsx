import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Archive, Plus, RotateCcw, Eye } from 'lucide-react';
import { db } from '@/database/db';
import { DONOR_CATEGORIES, TN_DISTRICTS } from '@/constants/ngo';
import { formatINR } from '@/utils/currency';
import { formatDate, makeRef, uuid } from '@/utils/format';
import { logActivity } from '@/services/business.service';
import { DataTable } from '@/components/tables/DataTable';
import {
  Button,
  Card,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from '@/components/common/ui';
import type { Donor, DonorCategory, Sponsorship } from '@/types/models';

export function DonorsPage({ filterCategory }: { filterCategory?: 'Individual' | 'Corporate' }) {
  const donors = useLiveQuery(() => db.donors.toArray(), [], []);
  const donations = useLiveQuery(() => db.donations.toArray(), [], []);
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Donor | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: (filterCategory ?? 'Individual') as DonorCategory,
    mobile: '',
    email: '',
    city: 'Coimbatore',
    district: 'Coimbatore',
    donationFrequency: 'One-Time' as Donor['donationFrequency'],
    notes: '',
    anonymousPreference: false,
  });

  const totalsMap = useMemo(() => {
    const map = new Map<string, { totalPaise: number; count: number; lastDate: string }>();
    for (const d of donations) {
      if (d.archived || d.status !== 'Confirmed') continue;
      const cur = map.get(d.donorId) ?? { totalPaise: 0, count: 0, lastDate: '' };
      cur.totalPaise += d.amountPaise;
      cur.count += 1;
      if (d.donationDate > cur.lastDate) cur.lastDate = d.donationDate;
      map.set(d.donorId, cur);
    }
    return map;
  }, [donations]);

  const rows = useMemo(
    () =>
      donors.filter((d) => {
        if (!showArchived && d.archived) return false;
        if (showArchived && !d.archived) return false;
        if (filterCategory === 'Individual' && d.category !== 'Individual') return false;
        if (filterCategory === 'Corporate' && d.category !== 'Corporate' && d.category !== 'Foundation') return false;
        return true;
      }),
    [donors, filterCategory, showArchived]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Donor name is required.');
      return;
    }
    const now = new Date().toISOString();
    const donor: Donor = {
      id: uuid(),
      ref: makeRef('DNR', donors.length + 1, 4),
      name: form.name.trim(),
      category: form.category,
      joiningDate: now.slice(0, 10),
      source: 'Manual Entry',
      mobile: form.mobile || '+91 90000 00000',
      email: form.email || 'donor-demo@example.org',
      address: `${form.city}, ${form.district}`,
      city: form.city,
      district: form.district,
      state: 'Tamil Nadu',
      pinCode: '641001',
      country: 'India',
      donationFrequency: form.donationFrequency,
      communicationPreference: 'Email',
      anonymousPreference: form.anonymousPreference,
      marketingConsent: !form.anonymousPreference,
      acknowledgementPreference: 'Email PDF',
      tags: [form.category],
      notes: form.notes,
      status: 'New',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
      archived: false,
      version: 1,
    };
    await db.donors.put(donor);
    await logActivity('Donors', 'Created', `Registered donor ${donor.name}`, donor.ref);
    toast.success(`Donor ${donor.ref} registered.`);
    setModalOpen(false);
    setForm({
      name: '',
      category: (filterCategory ?? 'Individual') as DonorCategory,
      mobile: '',
      email: '',
      city: 'Coimbatore',
      district: 'Coimbatore',
      donationFrequency: 'One-Time',
      notes: '',
      anonymousPreference: false,
    });
  };

  const toggleArchive = async (d: Donor) => {
    await db.donors.update(d.id, { archived: !d.archived, updatedAt: new Date().toISOString() });
    toast.success(d.archived ? `${d.name} restored.` : `${d.name} archived.`);
  };

  const title =
    filterCategory === 'Individual'
      ? 'Individual Donors'
      : filterCategory === 'Corporate'
        ? 'Corporate & Foundation Donors'
        : 'All Donors';

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={`${rows.length} ${showArchived ? 'archived' : 'active'} donor profiles (synthetic demo records)`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowArchived((v) => !v)}>
              {showArchived ? 'Show Active' : 'Show Archived'}
            </Button>
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Donor
            </Button>
          </>
        }
      />

      <DataTable
        data={rows}
        searchPlaceholder="Search name, ID, email, mobile, district..."
        exportTitle={title}
        exportHeaders={['Donor ID', 'Name', 'Category', 'District', 'Email', 'Total Confirmed', 'Status']}
        exportRow={(d) => [
          d.ref,
          d.name,
          d.category,
          d.district,
          d.email,
          formatINR(totalsMap.get(d.id)?.totalPaise ?? 0),
          d.status,
        ]}
        filters={[
          {
            id: 'category',
            label: 'Category',
            accessor: (r) => r.category,
            options: [...DONOR_CATEGORIES],
          },
          {
            id: 'district',
            label: 'District',
            accessor: (r) => r.district,
            options: [...TN_DISTRICTS],
          },
        ]}
        onRowClick={(d) => setSelected(d)}
        columns={[
          { accessorKey: 'ref', header: 'Donor ID', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold">{String(getValue())}</span> },
          {
            accessorKey: 'name',
            header: 'Name',
            cell: ({ row }) => (
              <div>
                <div className="font-medium">{row.original.name}</div>
                <div className="text-xs text-[var(--text-secondary)]">{row.original.email}</div>
              </div>
            ),
          },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'district', header: 'District' },
          {
            id: 'totalDonations',
            header: 'Total Confirmed',
            accessorFn: (r) => totalsMap.get(r.id)?.totalPaise ?? 0,
            cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span>,
          },
          {
            accessorKey: 'donationFrequency',
            header: 'Frequency',
          },
          {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ getValue }) => <StatusBadge status={String(getValue())} />,
          },
          {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" onClick={() => setSelected(row.original)} title="View profile">
                  <Eye className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => toggleArchive(row.original)} title={row.original.archived ? 'Restore' : 'Archive'}>
                  {row.original.archived ? <RotateCcw className="h-4 w-4 text-emerald-600" /> : <Archive className="h-4 w-4 text-rose-500" />}
                </Button>
              </div>
            ),
          },
        ]}
      />

      {/* Add Donor Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register New Donor" description="Adds a persistent donor record to IndexedDB.">
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label required>Donor / Organization Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Arjun Natarajan" required />
          </div>
          <div>
            <Label required>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as DonorCategory })}>
              {DONOR_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div>
            <Label>Preferred Frequency</Label>
            <Select value={form.donationFrequency} onChange={(e) => setForm({ ...form, donationFrequency: e.target.value as Donor['donationFrequency'] })}>
              {['One-Time', 'Monthly', 'Quarterly', 'Half-Yearly', 'Annual'].map((f) => <option key={f} value={f}>{f}</option>)}
            </Select>
          </div>
          <div>
            <Label>Mobile</Label>
            <Input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="+91 98400 00000" />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.org" />
          </div>
          <div>
            <Label>District</Label>
            <Select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value, city: e.target.value })}>
              {TN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <input type="checkbox" checked={form.anonymousPreference} onChange={(e) => setForm({ ...form, anonymousPreference: e.target.checked })} />
              Anonymous Donor Preference
            </label>
          </div>
          <div className="sm:col-span-2">
            <Label>Relationship Notes</Label>
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Donor</Button>
          </div>
        </form>
      </Modal>

      {/* Donor Profile Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ''}
        description={`${selected?.ref} • ${selected?.category} • ${selected?.district}, ${selected?.state}`}
        size="xl"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Card className="p-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Total Confirmed</div>
                <div className="mt-1 font-heading text-lg font-bold tabular-nums">
                  {formatINR(totalsMap.get(selected.id)?.totalPaise ?? 0)}
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Donations</div>
                <div className="mt-1 font-heading text-lg font-bold tabular-nums">
                  {totalsMap.get(selected.id)?.count ?? 0}
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Joined</div>
                <div className="mt-1 text-sm font-semibold">{formatDate(selected.joiningDate)}</div>
              </Card>
              <Card className="p-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Status</div>
                <div className="mt-1"><StatusBadge status={selected.status} /></div>
              </Card>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Recent Donation History
              </h3>
              <div className="max-h-56 overflow-y-auto rounded-lg border border-[var(--border)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--surface-elevated)]">
                    <tr>
                      <th className="p-2">Ref</th>
                      <th className="p-2">Date</th>
                      <th className="p-2">Purpose</th>
                      <th className="p-2">Amount</th>
                      <th className="p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {donations.filter((d) => d.donorId === selected.id).map((d) => (
                      <tr key={d.id}>
                        <td className="p-2 font-mono">{d.ref}</td>
                        <td className="p-2">{formatDate(d.donationDate)}</td>
                        <td className="p-2">{d.purpose}</td>
                        <td className="p-2 font-semibold tabular-nums">{formatINR(d.amountPaise)}</td>
                        <td className="p-2"><StatusBadge status={d.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function DonorGroupsPage() {
  const groups = useLiveQuery(() => db.donorGroups.filter((g) => !g.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Donor Groups & Segments" subtitle="Segmented donor circles supporting targeted outreach" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <Card key={g.id} className="p-4">
            <div className="flex items-start justify-between">
              <span className="font-mono text-xs text-[var(--text-secondary)]">{g.ref}</span>
              <span className="rounded-full bg-[#166534]/10 px-2.5 py-0.5 text-xs font-bold text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-300 tabular-nums">
                {g.donorCount} donors
              </span>
            </div>
            <h3 className="mt-2 font-heading text-base font-bold text-[var(--text-primary)]">{g.name}</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{g.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DonorFollowUpsPage() {
  const donors = useLiveQuery(() => db.donors.filter((d) => !d.archived && Boolean(d.followUpDate)).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Donor Follow-ups" subtitle="Scheduled relationship calls and renewal check-ins" />
      <DataTable
        data={donors}
        exportTitle="Donor Follow-ups"
        exportHeaders={['Ref', 'Donor', 'District', 'Follow-up Date', 'Status']}
        exportRow={(d) => [d.ref, d.name, d.district, d.followUpDate ?? '', d.status]}
        columns={[
          { accessorKey: 'ref', header: 'ID' },
          { accessorKey: 'name', header: 'Donor Name' },
          { accessorKey: 'district', header: 'District' },
          { accessorKey: 'followUpDate', header: 'Follow-up Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'communicationPreference', header: 'Channel' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function SponsorshipsPage() {
  const sponsorships = useLiveQuery(() => db.sponsorships.filter((s) => !s.archived).toArray(), [], []);
  const donors = useLiveQuery(() => db.donors.toArray(), [], []);
  const donorMap = useMemo(() => new Map(donors.map((d) => [d.id, d.name])), [donors]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sponsorships"
        subtitle="Anonymized child education, scholarship, healthcare, and family sponsorships"
      />
      <DataTable<Sponsorship>
        data={sponsorships}
        exportTitle="Sponsorships"
        exportHeaders={['ID', 'Sponsor', 'Beneficiary Ref', 'Category', 'Agreed', 'Received', 'Status']}
        exportRow={(s) => [
          s.ref,
          donorMap.get(s.sponsorDonorId) ?? 'Sponsor',
          s.beneficiaryRefLabel,
          s.category,
          formatINR(s.agreedAmountPaise),
          formatINR(s.totalReceivedPaise),
          s.status,
        ]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'sponsor', header: 'Sponsor', accessorFn: (s) => donorMap.get(s.sponsorDonorId) ?? 'Sponsor' },
          { accessorKey: 'beneficiaryRefLabel', header: 'Anonymized Ref', cell: ({ getValue }) => <span className="font-mono text-xs text-teal-700 dark:text-teal-300">{String(getValue())}</span> },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'agreedAmountPaise', header: 'Agreed', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'totalReceivedPaise', header: 'Received', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}
