import React, { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Eye, ShieldCheck, UserPlus, Download, Ban, CheckCircle2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { formatAgeFromDob, formatDate, formatINRFromPaise, makeId, todayISO } from '@/utils/format';
import { hasClassroomCapacity } from '@/services/business.service';
import { generateChildIdCardPDF } from '@/services/pdf.service';
import type { Child, Guardian, PickupAuthorization, ConsentRecord } from '@/types';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, ChildAvatar, EmptyState, FormField, Modal, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

/* ================= CHILD DIRECTORY ================= */
export function ChildDirectoryPage() {
  const navigate = useNavigate();
  const { activeBranchId } = useAppStore();
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? [];
  const todayAtt = useLiveQuery(() => db.attendanceSessions.where('date').equals(todayISO()).toArray(), []) ?? [];
  const [clsFilter, setClsFilter] = useState('all');

  const filtered = useMemo(
    () =>
      children.filter(
        (c) =>
          (activeBranchId === 'all' || c.branchId === activeBranchId) &&
          (clsFilter === 'all' || c.classroomId === clsFilter)
      ),
    [children, activeBranchId, clsFilter]
  );

  const columns: ColumnDef<Child>[] = [
    {
      accessorKey: 'displayName',
      header: 'Child',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <ChildAvatar name={row.original.displayName} color={row.original.avatarColor} size="sm" />
          <div>
            <p className="font-semibold text-sm">{row.original.displayName}</p>
            <p className="text-[11px] text-muted-foreground">{row.original.childCode} · {formatAgeFromDob(row.original.dob)}</p>
          </div>
        </div>
      ),
    },
    { accessorKey: 'programId', header: 'Program', cell: ({ row }) => programs.find((p) => p.id === row.original.programId)?.name ?? '—' },
    { accessorKey: 'classroomId', header: 'Classroom', cell: ({ row }) => classrooms.find((c) => c.id === row.original.classroomId)?.name ?? '—' },
    { accessorKey: 'careSchedule', header: 'Schedule' },
    {
      id: 'attendance',
      header: "Today's Status",
      cell: ({ row }) => {
        const att = todayAtt.find((a) => a.childId === row.original.id);
        return <StatusBadge status={att?.status ?? 'not_arrived'} />;
      },
    },
    { accessorKey: 'enrollmentStatus', header: 'Enrollment', cell: ({ row }) => <StatusBadge status={row.original.enrollmentStatus} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={() => navigate(`/children/${row.original.id}`)}>
          <Eye className="w-3.5 h-3.5" /> Profile
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Child Directory"
        description="Search and manage enrolled fictional child profiles. Private wellness details are excluded from directory view."
        actions={
          <Button size="sm" onClick={() => navigate('/children/new')}>
            <Plus className="w-4 h-4" /> New Admission
          </Button>
        }
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search by child name or ID..."
        exportFilename="child-directory"
        toolbarExtra={
          <select className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs" value={clsFilter} onChange={(e) => setClsFilter(e.target.value)}>
            <option value="all">All Classrooms</option>
            {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        }
      />
    </div>
  );
}

/* ================= NEW ADMISSION WIZARD ================= */
export function NewAdmissionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const enqId = searchParams.get('enquiryId');
  const { activeUserName } = useAppStore();

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    dob: '2023-05-15',
    gender: 'girl' as Child['gender'],
    branchId: 'BR-SALEM',
    programId: 'PRG-PG',
    classroomId: 'CLS-01',
    careSchedule: 'Half-Day' as Child['careSchedule'],
    guardianName: '',
    guardianRelation: 'Mother' as Guardian['relationship'],
    guardianPhone: '0000-00-DEMO',
    guardianEmail: 'family@demo.example',
    pickupPersonName: '',
    consentMedia: true,
    consentOutdoor: true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.guardianName.trim()) {
      toast.error('Child first name and primary guardian name are required.');
      return;
    }
    const targetCls = classrooms.find((c) => c.id === form.classroomId);
    const enrolledInCls = children.filter((c) => c.classroomId === form.classroomId && c.enrollmentStatus === 'active').length;
    if (targetCls && !hasClassroomCapacity(enrolledInCls, targetCls.capacity)) {
      toast.warning(`Selected classroom (${targetCls.name}) is at capacity (${enrolledInCls}/${targetCls.capacity}). Proceeding as override demo.`);
    }

    const now = new Date().toISOString();
    const today = todayISO();
    const childId = makeId('CH');
    const childCode = `POEAGE-2026-${String(children.length + 1).padStart(3, '0')}`;
    const displayName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
    const guardianId = makeId('GD');
    const prog = programs.find((p) => p.id === form.programId);

    await db.transaction('rw', [db.children, db.guardians, db.childGuardians, db.pickupAuthorizations, db.consentRecords, db.feeDemands, db.enquiries, db.activityLogs], async () => {
      await db.children.add({
        id: childId,
        childCode,
        firstName: form.firstName.trim(),
        displayName,
        preferredName: form.firstName.trim(),
        dob: form.dob,
        gender: form.gender,
        avatarColor: '#277D76',
        branchId: form.branchId,
        programId: form.programId,
        classroomId: form.classroomId,
        joiningDate: today,
        careSchedule: form.careSchedule,
        enrollmentStatus: 'active',
        hasAllergyAlert: false,
        birthdayOptIn: true,
        createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
      });

      await db.guardians.add({
        id: guardianId,
        guardianCode: `GRD-${Date.now().toString().slice(-4)}`,
        name: form.guardianName.trim(),
        relationship: form.guardianRelation,
        phone: form.guardianPhone,
        email: form.guardianEmail,
        communicationPreference: 'App Demo',
        authorizedCommunication: true,
        authorizedPickup: true,
        branchId: form.branchId,
        status: 'active',
        createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
      });

      await db.childGuardians.add({
        id: makeId('CG'),
        childId,
        guardianId,
        relationship: form.guardianRelation,
        isPrimary: true,
        canReceiveUpdates: true,
        canPickup: true,
        createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
      });

      await db.pickupAuthorizations.add({
        id: makeId('PA'),
        authCode: `PKU-${Date.now().toString().slice(-4)}`,
        childId,
        personName: (form.pickupPersonName.trim() || form.guardianName.trim()),
        relationship: form.guardianRelation,
        contactRef: form.guardianPhone,
        authorizationType: 'regular',
        startDate: today,
        endDate: '2027-03-31',
        parentApprovalRef: `APR-${Date.now().toString().slice(-4)}`,
        verificationNotes: 'Verify physically per centre handover policy.',
        status: 'active',
        createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
      });

      await db.consentRecords.bulkAdd([
        {
          id: makeId('CNS'),
          childId,
          guardianId,
          category: 'parent_only_media',
          decision: form.consentMedia ? 'granted' : 'denied',
          effectiveDate: today,
          policyVersion: 'v2026.1',
          recordedBy: activeUserName,
          status: 'active',
          createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
        },
        {
          id: makeId('CNS'),
          childId,
          guardianId,
          category: 'outdoor_activity',
          decision: form.consentOutdoor ? 'granted' : 'denied',
          effectiveDate: today,
          policyVersion: 'v2026.1',
          recordedBy: activeUserName,
          status: 'active',
          createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
        },
      ]);

      await db.feeDemands.add({
        id: makeId('FD'),
        invoiceNumber: `INV-26-${Date.now().toString().slice(-4)}`,
        childId,
        branchId: form.branchId,
        category: 'Admission & Tuition',
        description: `Initial Tuition Demand — ${prog?.name ?? 'Preschool'}`,
        dueDate: today,
        grossAmountPaise: prog?.monthlyFeePaise ?? 400000,
        discountPaise: 0,
        waiverPaise: 0,
        paidAmountPaise: 0,
        status: 'unpaid',
        createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
      });

      if (enqId) {
        await db.enquiries.update(enqId, { status: 'confirmed', updatedAt: now });
      }

      await db.activityLogs.add({
        id: makeId('LOG'),
        userName: activeUserName,
        roleLabel: 'Administrator',
        branchId: form.branchId,
        module: 'Admissions',
        recordRef: childCode,
        action: 'Child Admitted',
        description: `Admitted fictional child record ${displayName} (${childCode}).`,
        createdAt: now, updatedAt: now, createdBy: activeUserName, updatedBy: activeUserName,
      });
    });

    toast.success(`Admitted ${displayName} (${childCode}) with guardian, pickup authorization, consents & initial fee demand.`);
    navigate(`/children/${childId}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <PageHeader
        title="Confirm Child Admission"
        description="Creates fictional child profile, guardian link, pickup authorization, consent records, and initial fee demand."
      />
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Child First Name" required>
              <input className={inputCls} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="e.g., Aadhya" />
            </FormField>
            <FormField label="Family Name">
              <input className={inputCls} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="e.g., Raman" />
            </FormField>
            <FormField label="Date of Birth">
              <input type="date" className={inputCls} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
            </FormField>
            <FormField label="Care Schedule">
              <select className={inputCls} value={form.careSchedule} onChange={(e) => setForm({ ...form, careSchedule: e.target.value as Child['careSchedule'] })}>
                <option>Half-Day</option>
                <option>Full-Day</option>
                <option>Extended-Day</option>
                <option>Hourly Care</option>
              </select>
            </FormField>
            <FormField label="Branch">
              <select className={inputCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FormField>
            <FormField label="Program">
              <select className={inputCls} value={form.programId} onChange={(e) => setForm({ ...form, programId: e.target.value })}>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.ageRangeLabel})</option>)}
              </select>
            </FormField>
            <FormField label="Classroom Allocation">
              <select className={inputCls} value={form.classroomId} onChange={(e) => setForm({ ...form, classroomId: e.target.value })}>
                {classrooms.map((c) => {
                  const count = children.filter((ch) => ch.classroomId === c.id && ch.enrollmentStatus === 'active').length;
                  return <option key={c.id} value={c.id}>{c.name} ({count}/{c.capacity})</option>;
                })}
              </select>
            </FormField>
          </div>

          <hr />
          <h3 className="text-sm font-bold font-heading">Primary Guardian & Authorized Pickup</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Guardian Name" required>
              <input className={inputCls} value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} placeholder="e.g., Meena Raman" />
            </FormField>
            <FormField label="Relationship">
              <select className={inputCls} value={form.guardianRelation} onChange={(e) => setForm({ ...form, guardianRelation: e.target.value as Guardian['relationship'] })}>
                <option>Mother</option>
                <option>Father</option>
                <option>Legal guardian</option>
                <option>Grandparent</option>
                <option>Authorized relative</option>
              </select>
            </FormField>
            <FormField label="Fictional Contact Ref">
              <input className={inputCls} value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
            </FormField>
            <FormField label="Authorized Pickup Person (optional)">
              <input className={inputCls} value={form.pickupPersonName} onChange={(e) => setForm({ ...form, pickupPersonName: e.target.value })} placeholder="Defaults to guardian" />
            </FormField>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={form.consentMedia} onChange={(e) => setForm({ ...form, consentMedia: e.target.checked })} />
              Parent-only media sharing consent granted
            </label>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={form.consentOutdoor} onChange={(e) => setForm({ ...form, consentOutdoor: e.target.checked })} />
              Outdoor activity participation consent granted
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate('/children')}>Cancel</Button>
            <Button type="submit">
              <UserPlus className="w-4 h-4" /> Confirm Admission
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

/* ================= CHILD PROFILE (Tabbed) ================= */
export function ChildProfilePage() {
  const { id } = useParams();
  const [tab, setTab] = useState<'overview' | 'pickup' | 'care' | 'consents' | 'fees'>('overview');

  const child = useLiveQuery(() => (id ? db.children.get(id) : undefined), [id]);
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? [];
  const cg = useLiveQuery(() => (id ? db.childGuardians.where('childId').equals(id).toArray() : []), [id]) ?? [];
  const guardians = useLiveQuery(() => db.guardians.toArray(), []) ?? [];
  const pickups = useLiveQuery(() => (id ? db.pickupAuthorizations.where('childId').equals(id).toArray() : []), [id]) ?? [];
  const consents = useLiveQuery(() => (id ? db.consentRecords.where('childId').equals(id).toArray() : []), [id]) ?? [];
  const careEvents = useLiveQuery(() => (id ? db.dailyCareEvents.where('childId').equals(id).toArray() : []), [id]) ?? [];
  const feeDemands = useLiveQuery(() => (id ? db.feeDemands.where('childId').equals(id).toArray() : []), [id]) ?? [];

  if (!child) return <EmptyState title="Child record not found" description="Select a valid child from the directory." />;

  const cls = classrooms.find((c) => c.id === child.classroomId);
  const prog = programs.find((p) => p.id === child.programId);
  const linkedGuardians = cg.map((link) => guardians.find((g) => g.id === link.guardianId)).filter(Boolean) as Guardian[];

  return (
    <div className="space-y-5 animate-fade-in">
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ChildAvatar name={child.displayName} color={child.avatarColor} size="lg" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold font-heading">{child.displayName}</h1>
              <StatusBadge status={child.enrollmentStatus} />
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {child.childCode} · Age: {formatAgeFromDob(child.dob)} · {prog?.name} · {cls?.name} · {child.careSchedule}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-white border rounded-lg hidden sm:block">
            <QRCodeSVG value={`DEMO-CHILD:${child.childCode}`} size={44} />
          </div>
          <Button size="sm" variant="outline" onClick={() => generateChildIdCardPDF(child, cls?.name ?? 'Classroom', prog?.name ?? 'Program')}>
            <Download className="w-3.5 h-3.5" /> Demo ID Card PDF
          </Button>
        </div>
      </Card>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {([
          ['overview', 'Overview & Guardians'],
          ['pickup', 'Authorized Pickup'],
          ['care', 'Daily Care Timeline'],
          ['consents', 'Consents'],
          ['fees', 'Fee Ledger'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === key ? 'bg-primary text-primary-foreground' : 'bg-card border text-foreground hover:bg-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 space-y-2 text-sm">
            <h3 className="font-bold font-heading">Enrollment Details</h3>
            <p><strong>Joining Date:</strong> {formatDate(child.joiningDate)}</p>
            <p><strong>Date of Birth:</strong> {formatDate(child.dob)}</p>
            <p><strong>Program:</strong> {prog?.name}</p>
            <p><strong>Classroom:</strong> {cls?.name}</p>
            <p><strong>Care Schedule:</strong> {child.careSchedule}</p>
            <p><strong>Notes:</strong> {child.notes || 'None recorded.'}</p>
          </Card>
          <Card className="p-4 space-y-2.5 text-sm">
            <h3 className="font-bold font-heading">Linked Guardians</h3>
            {linkedGuardians.length === 0 ? (
              <p className="text-xs text-muted-foreground">No linked guardians.</p>
            ) : (
              linkedGuardians.map((g) => (
                <div key={g.id} className="p-3 rounded-lg border bg-background text-xs">
                  <p className="font-semibold">{g.name} ({g.relationship})</p>
                  <p className="text-muted-foreground">{g.phone} · {g.email}</p>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {tab === 'pickup' && (
        <Card className="p-4 space-y-3">
          <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-lg border border-amber-300/60">
            Physical handover always requires staff to follow the centre's real safeguarding verification procedures. Local status is not proof of identity.
          </p>
          {pickups.map((p) => (
            <div key={p.id} className="flex items-center justify-between p-3 rounded-lg border text-xs gap-3">
              <div>
                <p className="font-semibold">{p.personName} ({p.relationship})</p>
                <p className="text-muted-foreground">{p.authCode} · {p.authorizationType} · Valid {p.startDate} to {p.endDate}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={p.status} />
                {p.status === 'active' && (
                  <Button size="sm" variant="danger" onClick={async () => { await db.pickupAuthorizations.update(p.id, { status: 'revoked' }); toast.success('Authorization revoked.'); }}>
                    Revoke
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === 'care' && (
        <Card className="p-4 space-y-2.5">
          {careEvents.length === 0 ? (
            <EmptyState title="No daily care observations recorded for this child yet." />
          ) : (
            careEvents.slice(0, 20).map((ev) => (
              <div key={ev.id} className="p-3 rounded-lg border bg-background text-xs">
                <div className="flex justify-between font-semibold">
                  <span>{ev.title}</span>
                  <span className="text-muted-foreground">{ev.date} · {ev.eventTime}</span>
                </div>
                <p className="text-muted-foreground mt-1">{ev.description}</p>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'consents' && (
        <Card className="p-4 space-y-2.5">
          {consents.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-3 rounded-lg border text-xs">
              <div>
                <p className="font-semibold capitalize">{c.category.replace(/_/g, ' ')}</p>
                <p className="text-muted-foreground">Policy {c.policyVersion} · Effective {c.effectiveDate}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={c.decision} />
                {c.decision === 'granted' ? (
                  <Button size="sm" variant="outline" onClick={async () => { await db.consentRecords.update(c.id, { decision: 'withdrawn', status: 'withdrawn', updatedAt: new Date().toISOString() }); toast.success('Consent withdrawn for future publication eligibility.'); }}>
                    Withdraw
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={async () => { await db.consentRecords.update(c.id, { decision: 'granted', status: 'active', updatedAt: new Date().toISOString() }); toast.success('Consent granted.'); }}>
                    Grant
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === 'fees' && (
        <Card className="p-4 space-y-2.5">
          {feeDemands.length === 0 ? (
            <p className="text-xs text-muted-foreground">No fee demands recorded.</p>
          ) : (
            feeDemands.map((d) => {
              const net = Math.max(0, d.grossAmountPaise - d.discountPaise - d.waiverPaise);
              const bal = Math.max(0, net - d.paidAmountPaise);
              return (
                <div key={d.id} className="flex items-center justify-between p-3 rounded-lg border text-xs">
                  <div>
                    <p className="font-semibold">{d.invoiceNumber} — {d.description}</p>
                    <p className="text-muted-foreground">Due: {formatDate(d.dueDate)} · Net: {formatINRFromPaise(net)} · Balance: {formatINRFromPaise(bal)}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              );
            })
          )}
        </Card>
      )}
    </div>
  );
}

/* ================= GUARDIANS ================= */
export function GuardiansPage() {
  const guardians = useLiveQuery(() => db.guardians.toArray(), []) ?? [];
  const columns: ColumnDef<Guardian>[] = [
    { accessorKey: 'guardianCode', header: 'ID' },
    { accessorKey: 'name', header: 'Guardian Name' },
    { accessorKey: 'relationship', header: 'Relationship' },
    { accessorKey: 'phone', header: 'Demo Contact' },
    { accessorKey: 'communicationPreference', header: 'Preference' },
    { accessorKey: 'authorizedPickup', header: 'Pickup Flag', cell: ({ row }) => <StatusBadge status={row.original.authorizedPickup ? 'active' : 'inactive'} label={row.original.authorizedPickup ? 'Yes (verify)' : 'No'} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader title="Parent & Guardian Directory" description="Fictional guardian records with explicit communication and pickup permissions." />
      <DataTable data={guardians} columns={columns} searchPlaceholder="Search guardians..." exportFilename="guardians" />
    </div>
  );
}

/* ================= PICKUP AUTHORIZATIONS ================= */
export function PickupAuthorizationsPage() {
  const pickups = useLiveQuery(() => db.pickupAuthorizations.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];

  const columns: ColumnDef<PickupAuthorization>[] = [
    { accessorKey: 'authCode', header: 'Auth Code' },
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'personName', header: 'Authorized Person' },
    { accessorKey: 'relationship', header: 'Relationship' },
    { accessorKey: 'authorizationType', header: 'Type', cell: ({ row }) => <span className="capitalize text-xs">{row.original.authorizationType.replace('_', ' ')}</span> },
    { accessorKey: 'endDate', header: 'Valid Until', cell: ({ row }) => formatDate(row.original.endDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) =>
        row.original.status === 'active' ? (
          <Button
            size="sm"
            variant="danger"
            onClick={async () => {
              await db.pickupAuthorizations.update(row.original.id, { status: 'revoked', updatedAt: new Date().toISOString() });
              toast.success(`Revoked pickup authorization ${row.original.authCode}`);
            }}
          >
            <Ban className="w-3.5 h-3.5" /> Revoke
          </Button>
        ) : row.original.status === 'pending_review' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await db.pickupAuthorizations.update(row.original.id, { status: 'active', updatedAt: new Date().toISOString() });
              toast.success(`Approved pickup authorization ${row.original.authCode}`);
            }}
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Authorized Pickup Persons"
        description="Manage regular, temporary, and one-time authorizations. Local status is not a substitute for physical verification."
      />
      <DataTable data={pickups} columns={columns} searchPlaceholder="Search pickup authorizations..." exportFilename="pickup-authorizations" />
    </div>
  );
}

/* ================= CONSENT RECORDS ================= */
export function ConsentsPage() {
  const consents = useLiveQuery(() => db.consentRecords.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];

  const columns: ColumnDef<ConsentRecord>[] = [
    { accessorKey: 'childId', header: 'Child', cell: ({ row }) => children.find((c) => c.id === row.original.childId)?.displayName ?? row.original.childId },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="capitalize">{row.original.category.replace(/_/g, ' ')}</span> },
    { accessorKey: 'decision', header: 'Decision', cell: ({ row }) => <StatusBadge status={row.original.decision} /> },
    { accessorKey: 'policyVersion', header: 'Policy' },
    { accessorKey: 'effectiveDate', header: 'Effective', cell: ({ row }) => formatDate(row.original.effectiveDate) },
    {
      id: 'act',
      header: 'Update',
      cell: ({ row }) => (
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            const next = row.original.decision === 'granted' ? 'withdrawn' : 'granted';
            await db.consentRecords.update(row.original.id, {
              decision: next,
              status: next === 'withdrawn' ? 'withdrawn' : 'active',
              updatedAt: new Date().toISOString(),
            });
            toast.success(`Consent updated to ${next}.`);
          }}
        >
          <ShieldCheck className="w-3.5 h-3.5" /> {row.original.decision === 'granted' ? 'Withdraw' : 'Grant'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Child Consent & Permission Records"
        description="Withdrawing consent immediately updates future media publication eligibility inside this local demo."
      />
      <DataTable data={consents} columns={columns} searchPlaceholder="Search consent records..." exportFilename="consent-records" />
    </div>
  );
}
