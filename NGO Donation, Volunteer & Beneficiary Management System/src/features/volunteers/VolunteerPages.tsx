import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Award, CheckCircle2, FileDown, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { TN_DISTRICTS, VOLUNTEER_CATEGORIES } from '@/constants/ngo';
import { formatDate, formatHours, makeRef, uuid } from '@/utils/format';
import { isCertificateEligible, logActivity } from '@/services/business.service';
import { downloadVolunteerCertificatePdf } from '@/services/export.service';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/common/ui';
import type { Volunteer, VolunteerAttendance, VolunteerCertificate } from '@/types/models';

export function VolunteersPage({ applicationsOnly = false }: { applicationsOnly?: boolean }) {
  const volunteers = useLiveQuery(() => db.volunteers.filter((v) => !v.archived).toArray(), [], []);
  const attendance = useLiveQuery(() => db.volunteerAttendance.toArray(), [], []);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    category: 'Community Volunteer' as Volunteer['category'],
    email: '',
    mobile: '',
    district: 'Coimbatore',
    skills: 'Community Outreach, Teaching',
  });

  const hoursMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of attendance) {
      if (!a.archived && a.approved) {
        m.set(a.volunteerId, (m.get(a.volunteerId) ?? 0) + a.totalMinutes);
      }
    }
    return m;
  }, [attendance]);

  const rows = applicationsOnly
    ? volunteers.filter((v) => ['Applied', 'Under Review'].includes(v.status))
    : volunteers;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const vol: Volunteer = {
      id: uuid(),
      ref: makeRef('VOL', volunteers.length + 1, 3),
      fullName: form.fullName.trim(),
      category: form.category,
      ageGroup: '26-35',
      email: form.email || 'vol-demo@example.org',
      mobile: form.mobile || '+91 97000 00000',
      district: form.district,
      occupation: 'Professional',
      education: 'Graduate',
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      languages: ['Tamil', 'English'],
      preferredActivities: ['Community Outreach'],
      preferredProgramIds: ['prog-001'],
      availableDays: ['Saturday', 'Sunday'],
      availableSlots: '09:00 AM - 02:00 PM',
      emergencyContact: 'Demo Contact Placeholder',
      joiningDate: now.slice(0, 10),
      coordinatorId: 'emp-008',
      branchId: 'br-001',
      trainingCompleted: false,
      consentStatus: true,
      status: applicationsOnly ? 'Applied' : 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
      archived: false,
      version: 1,
    };
    await db.volunteers.put(vol);
    await logActivity('Volunteers', 'Registered', `Registered volunteer ${vol.fullName}`, vol.ref);
    toast.success(`Volunteer ${vol.ref} registered.`);
    setModalOpen(false);
    setForm({ ...form, fullName: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={applicationsOnly ? 'Volunteer Applications' : 'All Volunteers'}
        subtitle="Verified hours derive strictly from approved attendance entries"
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" />Register Volunteer</Button>}
      />
      <DataTable
        data={rows}
        exportTitle="Volunteers"
        exportHeaders={['Ref', 'Name', 'Category', 'District', 'Skills', 'Approved Hours', 'Status']}
        exportRow={(v) => [v.ref, v.fullName, v.category, v.district, v.skills.join('; '), formatHours(hoursMap.get(v.id) ?? 0), v.status]}
        filters={[
          { id: 'category', label: 'Category', accessor: (v) => v.category, options: [...VOLUNTEER_CATEGORIES] },
          { id: 'district', label: 'District', accessor: (v) => v.district, options: [...TN_DISTRICTS] },
        ]}
        columns={[
          { accessorKey: 'ref', header: 'ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'fullName', header: 'Volunteer Name' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'district', header: 'District' },
          { id: 'skills', header: 'Skills', accessorFn: (v) => v.skills.join(', ') },
          {
            id: 'hours',
            header: 'Approved Hours',
            accessorFn: (v) => hoursMap.get(v.id) ?? 0,
            cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatHours(Number(getValue()))}</span>,
          },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          ...(applicationsOnly
            ? [
                {
                  id: 'approve',
                  header: 'Action',
                  enableSorting: false,
                  cell: ({ row }: any) => (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await db.volunteers.update(row.original.id, { status: 'Approved' });
                        toast.success(`${row.original.fullName} approved.`);
                      }}
                    >
                      Approve
                    </Button>
                  ),
                },
              ]
            : []),
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Volunteer">
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label required>Full Name</Label>
            <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Volunteer['category'] })}>
              {VOLUNTEER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div>
            <Label>District</Label>
            <Select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
              {TN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label>Mobile</Label>
            <Input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Skills (comma-separated)</Label>
            <Input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Volunteer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function VolunteerAssignmentsPage() {
  const rows = useLiveQuery(() => db.volunteerAssignments.filter((a) => !a.archived).toArray(), [], []);
  const vols = useLiveQuery(() => db.volunteers.toArray(), [], []);
  const volMap = useMemo(() => new Map(vols.map((v) => [v.id, v.fullName])), [vols]);
  return (
    <div className="space-y-4">
      <PageHeader title="Volunteer Assignments" subtitle="Shift scheduling and event allocations across districts" />
      <DataTable
        data={rows}
        exportTitle="Volunteer Assignments"
        exportHeaders={['Ref', 'Volunteer', 'Activity', 'Date', 'Shift', 'Status']}
        exportRow={(a) => [a.ref, volMap.get(a.volunteerId) ?? '', a.activity, a.assignmentDate, `${a.startTime}-${a.endTime}`, a.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'vol', header: 'Volunteer', accessorFn: (a) => volMap.get(a.volunteerId) ?? '' },
          { accessorKey: 'activity', header: 'Activity' },
          { accessorKey: 'assignmentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { id: 'time', header: 'Shift', accessorFn: (a) => `${a.startTime} - ${a.endTime}` },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function VolunteerAttendancePage() {
  const rows = useLiveQuery(() => db.volunteerAttendance.filter((a) => !a.archived).toArray(), [], []);
  const vols = useLiveQuery(() => db.volunteers.toArray(), [], []);
  const volMap = useMemo(() => new Map(vols.map((v) => [v.id, v.fullName])), [vols]);

  const approve = async (a: VolunteerAttendance) => {
    await db.volunteerAttendance.update(a.id, { approved: true, status: 'Present', approvedBy: 'emp-008' });
    toast.success(`Approved ${formatHours(a.totalMinutes)} for ${volMap.get(a.volunteerId)}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Volunteer Attendance" subtitle="Manual check-in/out records — no GPS or biometric tracking claimed" />
      <DataTable
        data={rows}
        exportTitle="Volunteer Attendance"
        exportHeaders={['Ref', 'Volunteer', 'Date', 'Check-in', 'Check-out', 'Hours', 'Status']}
        exportRow={(a) => [a.ref, volMap.get(a.volunteerId) ?? '', a.date, a.checkIn, a.checkOut, formatHours(a.totalMinutes), a.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'vol', header: 'Volunteer', accessorFn: (a) => volMap.get(a.volunteerId) ?? '' },
          { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { id: 'inOut', header: 'Shift', accessorFn: (a) => `${a.checkIn} - ${a.checkOut}` },
          { accessorKey: 'totalMinutes', header: 'Verified Time', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatHours(Number(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'approve',
            header: 'Approve',
            enableSorting: false,
            cell: ({ row }) =>
              row.original.approved ? (
                <span className="text-xs text-emerald-600">Approved</span>
              ) : (
                <Button variant="outline" size="sm" onClick={() => approve(row.original)}>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Approve
                </Button>
              ),
          },
        ]}
      />
    </div>
  );
}

export function VolunteerTrainingPage() {
  const rows = useLiveQuery(() => db.volunteerTrainings.filter((t) => !t.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Volunteer Training" subtitle="Orientation, safety, safeguarding, and role-specific sessions" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((t) => (
          <Card key={t.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-xs text-[var(--text-secondary)]">{t.ref} • {t.durationHours} hrs</span>
              <StatusBadge status={t.status} />
            </div>
            <h3 className="mt-2 font-heading text-sm font-bold">{t.title}</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.trainer} • {formatDate(t.date)} • {t.location}</p>
            <div className="mt-3 text-xs text-[var(--text-secondary)] tabular-nums">
              Participants: <strong className="text-[var(--text-primary)]">{t.participantIds.length}</strong> • Completed: <strong className="text-emerald-600">{t.completedIds.length}</strong>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function VolunteerCertificatesPage() {
  const certs = useLiveQuery(() => db.volunteerCertificates.filter((c) => !c.archived).toArray(), [], []);
  const vols = useLiveQuery(() => db.volunteers.toArray(), [], []);
  const orgs = useLiveQuery(() => db.organizations.toArray(), [], []);
  const volMap = useMemo(() => new Map(vols.map((v) => [v.id, v.fullName])), [vols]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Volunteer Certificates"
        subtitle="Demonstration appreciation certificates generated via jsPDF with DEMO watermark"
      />
      <DataTable<VolunteerCertificate>
        data={certs}
        exportTitle="Volunteer Certificates"
        exportHeaders={['Cert No', 'Volunteer', 'Activity', 'Hours', 'Issue Date', 'Status']}
        exportRow={(c) => [c.certificateNumber, volMap.get(c.volunteerId) ?? '', c.activityTitle, c.approvedHours, c.issueDate, c.status]}
        columns={[
          { accessorKey: 'certificateNumber', header: 'Certificate No', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold">{String(getValue())}</span> },
          { id: 'vol', header: 'Volunteer', accessorFn: (c) => volMap.get(c.volunteerId) ?? '' },
          { accessorKey: 'activityTitle', header: 'Activity' },
          { accessorKey: 'approvedHours', header: 'Hours', cell: ({ getValue }) => `${getValue()} hrs` },
          { accessorKey: 'issueDate', header: 'Issued', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'pdf',
            header: 'PDF',
            enableSorting: false,
            cell: ({ row }) => (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadVolunteerCertificatePdf(
                    row.original,
                    volMap.get(row.original.volunteerId) ?? 'Volunteer',
                    orgs[0]?.name
                  )
                }
              >
                <FileDown className="h-3.5 w-3.5" />
                PDF
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function VolunteerPerformancePage() {
  const vols = useLiveQuery(() => db.volunteers.filter((v) => !v.archived).toArray(), [], []);
  const attendance = useLiveQuery(() => db.volunteerAttendance.filter((a) => !a.archived && a.approved).toArray(), [], []);
  const leaderboard = useMemo(() => {
    const mins = new Map<string, number>();
    for (const a of attendance) {
      mins.set(a.volunteerId, (mins.get(a.volunteerId) ?? 0) + a.totalMinutes);
    }
    return vols
      .map((v) => ({
        ...v,
        totalMinutes: mins.get(v.id) ?? 0,
        eligible: isCertificateEligible(mins.get(v.id) ?? 0, 10),
      }))
      .sort((a, b) => b.totalMinutes - a.totalMinutes)
      .slice(0, 25);
  }, [vols, attendance]);

  return (
    <div className="space-y-4">
      <PageHeader title="Volunteer Performance & Certificate Eligibility" subtitle="Based purely on approved attendance hours (threshold: 10 hrs)" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {leaderboard.map((v, idx) => (
          <Card key={v.id} className="flex items-center justify-between p-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#166534] dark:text-emerald-400">#{idx + 1}</span>
                <span className="truncate font-semibold text-sm">{v.fullName}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{v.district} • {v.category}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="font-heading text-sm font-bold tabular-nums">{formatHours(v.totalMinutes)}</div>
              {v.eligible && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600">
                  <Award className="h-3 w-3" /> Eligible
                </span>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
