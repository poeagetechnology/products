import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, Edit, Printer, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { archiveOrRestorePatient } from '@/domain/services/patientService';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { calculateAgeYears, formatDateDisplay } from '@/utils/format';
import { formatINR } from '@/utils/money';

type TabKey =
  | 'overview'
  | 'appointments'
  | 'opd'
  | 'admissions'
  | 'records'
  | 'investigations'
  | 'prescriptions'
  | 'billing'
  | 'payments'
  | 'documents'
  | 'activity';

export const PatientProfilePage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can, actor, settings } = useAppContext();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [printCardOpen, setPrintCardOpen] = useState(false);

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const patient = await db.patients.get(id);
    if (!patient) return null;
    const [
      appointments,
      encounters,
      admissions,
      records,
      labs,
      rads,
      prescriptions,
      invoices,
      payments,
      attachments,
      activity,
      doctors,
    ] = await Promise.all([
      db.appointments.where('patientId').equals(id).toArray(),
      db.encounters.where('patientId').equals(id).toArray(),
      db.admissions.where('patientId').equals(id).toArray(),
      db.medicalRecords.where('patientId').equals(id).toArray(),
      db.labRequests.where('patientId').equals(id).toArray(),
      db.imagingRequests.where('patientId').equals(id).toArray(),
      db.prescriptions.where('patientId').equals(id).toArray(),
      db.invoices.where('patientId').equals(id).toArray(),
      db.payments.where('patientId').equals(id).toArray(),
      db.attachments.where('entityId').equals(id).toArray(),
      db.activityLogs.filter((l) => l.recordId === id || l.summary.includes(patient.referenceNumber)).toArray(),
      db.doctors.toArray(),
    ]);
    return {
      patient,
      appointments,
      encounters,
      admissions,
      records,
      labs,
      rads,
      prescriptions,
      invoices,
      payments,
      attachments,
      activity,
      doctorMap: new Map(doctors.map((d) => [d.id, d.name])),
    };
  }, [id]);

  if (bundle === undefined) return <LoadingSkeleton rows={5} />;
  if (!bundle) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm text-muted-foreground">Patient record not found.</p>
        <Button size="sm" onClick={() => navigate('/patients')}>Back to Patient Directory</Button>
      </div>
    );
  }

  const { patient } = bundle;
  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'appointments', label: 'Appointments', count: bundle.appointments.length },
    { key: 'opd', label: 'OPD Encounters', count: bundle.encounters.length },
    { key: 'admissions', label: 'Admissions', count: bundle.admissions.length },
    { key: 'records', label: 'Medical Records', count: bundle.records.length },
    { key: 'investigations', label: 'Investigations', count: bundle.labs.length + bundle.rads.length },
    { key: 'prescriptions', label: 'Prescriptions', count: bundle.prescriptions.length },
    { key: 'billing', label: 'Billing', count: bundle.invoices.length },
    { key: 'payments', label: 'Payments', count: bundle.payments.length },
    { key: 'documents', label: 'Documents', count: bundle.attachments.length },
    { key: 'activity', label: 'Activity History', count: bundle.activity.length },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${patient.fullName} (${patient.referenceNumber})`}
        description={`${calculateAgeYears(patient.dateOfBirth)} yrs • ${patient.gender} • Blood Group: ${patient.bloodGroup} • ${patient.city}, ${patient.state}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setPrintCardOpen(true)}>
              <Printer className="h-3.5 w-3.5" /> Demo Patient Card
            </Button>
            {can('patients', 'edit') && (
              <Button variant="outline" size="sm" onClick={() => navigate(`/patients/${patient.id}/edit`)}>
                <Edit className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
            {can('appointments', 'create') && (
              <Button size="sm" onClick={() => navigate(`/appointments?action=new&patientId=${patient.id}`)}>
                Book Appointment
              </Button>
            )}
            {can('admissions', 'create') && (
              <Button variant="secondary" size="sm" onClick={() => navigate(`/admissions/new?patientId=${patient.id}`)}>
                Admit
              </Button>
            )}
            {can('patients', 'archive') && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const archive = patient.status === 'Active';
                  await archiveOrRestorePatient(patient.id, archive, actor);
                  toast.success(archive ? 'Patient archived.' : 'Patient restored.');
                }}
              >
                {patient.status === 'Active' ? (
                  <><Archive className="h-3.5 w-3.5" /> Archive</>
                ) : (
                  <><RotateCcw className="h-3.5 w-3.5" /> Restore</>
                )}
              </Button>
            )}
          </div>
        }
      />

      <div className="flex overflow-x-auto gap-1 border-b border-border pb-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === t.key
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-surface hover:text-foreground'
            }`}
          >
            {t.label}
            {typeof t.count === 'number' ? ` (${t.count})` : ''}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Demographics (Fictional)</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-y-2 text-xs">
              <span className="text-muted-foreground">Status</span>
              <div><StatusBadge status={patient.status} /></div>
              <span className="text-muted-foreground">DOB</span>
              <span className="tabular-nums">{formatDateDisplay(patient.dateOfBirth, settings.regional.dateFormat)}</span>
              <span className="text-muted-foreground">Demo Mobile</span>
              <span className="tabular-nums">{patient.mobile}</span>
              <span className="text-muted-foreground">Address</span>
              <span>{patient.street}, {patient.city}, {patient.district}, {patient.state} - {patient.pinCode}</span>
              <span className="text-muted-foreground">Occupation</span>
              <span>{patient.occupation || '—'}</span>
              <span className="text-muted-foreground">Language</span>
              <span>{patient.preferredLanguage || '—'}</span>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Emergency Contact & Summary</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-y-2 text-xs">
              <span className="text-muted-foreground">Contact Name</span>
              <span>{patient.emergencyContactName}</span>
              <span className="text-muted-foreground">Relationship</span>
              <span>{patient.emergencyContactRelation}</span>
              <span className="text-muted-foreground">Contact Mobile</span>
              <span className="tabular-nums">{patient.emergencyContactMobile}</span>
              <span className="text-muted-foreground">Registered On</span>
              <span className="tabular-nums">{formatDateDisplay(patient.registrationDate, settings.regional.dateFormat)}</span>
              <span className="text-muted-foreground">Notes</span>
              <span>{patient.notes || '—'}</span>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'appointments' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Ref</th><th className="py-2 text-left">Date & Time</th><th className="py-2 text-left">Doctor</th><th className="py-2 text-left">Type</th><th className="py-2 text-left">Status</th></tr></thead>
              <tbody className="divide-y divide-border/60">
                {bundle.appointments.map((a) => (
                  <tr key={a.id}><td className="py-2 font-mono">{a.referenceNumber}</td><td className="py-2 tabular-nums">{a.appointmentDate} {a.startTime}</td><td className="py-2">{bundle.doctorMap.get(a.doctorId) ?? '—'}</td><td className="py-2">{a.visitType}</td><td className="py-2"><StatusBadge status={a.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'opd' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">OPD #</th><th className="py-2 text-left">Date</th><th className="py-2 text-left">Doctor</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Open</th></tr></thead>
              <tbody className="divide-y divide-border/60">
                {bundle.encounters.map((e) => (
                  <tr key={e.id}><td className="py-2 font-mono">{e.referenceNumber}</td><td className="py-2 tabular-nums">{e.visitDate}</td><td className="py-2">{bundle.doctorMap.get(e.doctorId) ?? '—'}</td><td className="py-2"><StatusBadge status={e.status} /></td><td className="py-2"><Link to={`/opd/${e.id}`} className="text-primary hover:underline">Workspace</Link></td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'admissions' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Admission #</th><th className="py-2 text-left">Admitted</th><th className="py-2 text-left">Type</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Open</th></tr></thead>
              <tbody className="divide-y divide-border/60">
                {bundle.admissions.map((a) => (
                  <tr key={a.id}><td className="py-2 font-mono">{a.referenceNumber}</td><td className="py-2 tabular-nums">{a.admissionDateTime.slice(0, 10)}</td><td className="py-2">{a.admissionType}</td><td className="py-2"><StatusBadge status={a.status} /></td><td className="py-2"><Link to={`/admissions/${a.id}`} className="text-primary hover:underline">Workspace</Link></td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'records' && (
        <Card>
          <CardContent className="pt-4 space-y-2.5">
            {bundle.records.length === 0 ? (
              <p className="text-xs text-muted-foreground">No demonstration medical records yet.</p>
            ) : (
              bundle.records.map((r) => (
                <div key={r.id} className="rounded-lg border border-border p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{r.title} ({r.recordType})</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-muted-foreground">{r.content}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Author: {r.authorName} • {r.recordDate}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'investigations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Laboratory Requests</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {bundle.labs.map((l) => (
                <div key={l.id} className="flex items-center justify-between border-b border-border/50 pb-1.5">
                  <span className="font-mono">{l.referenceNumber} ({l.requestDate})</span>
                  <StatusBadge status={l.status} />
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Radiology & Imaging</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {bundle.rads.map((r) => (
                <div key={r.id} className="flex items-center justify-between border-b border-border/50 pb-1.5">
                  <span>{r.referenceNumber} — {r.serviceName}</span>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'prescriptions' && (
        <Card>
          <CardContent className="pt-4 space-y-2.5">
            {bundle.prescriptions.map((rx) => (
              <div key={rx.id} className="rounded-lg border border-border p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold">{rx.referenceNumber}</span>
                  <StatusBadge status={rx.status} />
                </div>
                <ul className="mt-1.5 list-disc pl-4 text-muted-foreground">
                  {rx.items.map((it) => (
                    <li key={it.id}>{it.medicineName} — Qty {it.quantity} (Dispensed {it.dispensedQuantity})</li>
                  ))}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeTab === 'billing' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Invoice #</th><th className="py-2 text-left">Date</th><th className="py-2 text-right">Net</th><th className="py-2 text-right">Paid</th><th className="py-2 text-right">Balance</th><th className="py-2 text-left">Status</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {bundle.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2 font-mono"><Link to={`/billing/${inv.id}`} className="text-primary hover:underline">{inv.referenceNumber}</Link></td>
                    <td className="py-2">{inv.invoiceDate}</td>
                    <td className="py-2 text-right">{formatINR(inv.netAmountPaise)}</td>
                    <td className="py-2 text-right">{formatINR(inv.paidAmountPaise)}</td>
                    <td className="py-2 text-right font-semibold">{formatINR(inv.balancePaise)}</td>
                    <td className="py-2"><StatusBadge status={inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'payments' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Receipt #</th><th className="py-2 text-left">Date</th><th className="py-2 text-left">Method</th><th className="py-2 text-right">Amount</th><th className="py-2 text-left">Status</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {bundle.payments.map((p) => (
                  <tr key={p.id}><td className="py-2 font-mono">{p.referenceNumber}</td><td className="py-2">{p.paymentDate}</td><td className="py-2">{p.paymentMethod}</td><td className="py-2 text-right font-semibold">{formatINR(p.amountPaise)}</td><td className="py-2"><StatusBadge status={p.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'documents' && (
        <Card>
          <CardContent className="pt-4 text-xs">
            <p className="text-muted-foreground">
              Demo Patient Registration Card is available via "Demo Patient Card" above. Attachments stored locally: {bundle.attachments.length}.
            </p>
          </CardContent>
        </Card>
      )}

      {activeTab === 'activity' && (
        <Card>
          <CardContent className="pt-4 space-y-2 text-xs">
            {bundle.activity.map((a) => (
              <div key={a.id} className="border-b border-border/50 pb-2">
                <p className="font-medium">{a.summary}</p>
                <p className="text-[11px] text-muted-foreground">{a.timestamp} • {a.demoUser}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <PrintDocumentDialog
        open={printCardOpen}
        onOpenChange={setPrintCardOpen}
        title="Demo Patient Registration Card"
        referenceNumber={patient.referenceNumber}
      >
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-4 text-xs">
          <div><span className="text-slate-500">UHID:</span> <strong>{patient.referenceNumber}</strong></div>
          <div><span className="text-slate-500">Name:</span> <strong>{patient.fullName}</strong></div>
          <div><span className="text-slate-500">Age / Gender:</span> {calculateAgeYears(patient.dateOfBirth)} yrs / {patient.gender}</div>
          <div><span className="text-slate-500">Blood Group:</span> {patient.bloodGroup}</div>
          <div><span className="text-slate-500">Contact (Demo):</span> {patient.mobile}</div>
          <div><span className="text-slate-500">City:</span> {patient.city}, {patient.state}</div>
          <div><span className="text-slate-500">Reg. Date:</span> {patient.registrationDate}</div>
          <div><span className="text-slate-500">Emergency Contact:</span> {patient.emergencyContactName} ({patient.emergencyContactMobile})</div>
        </div>
      </PrintDocumentDialog>
    </div>
  );
};
