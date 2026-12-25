import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, CalendarPlus, Printer, ScanLine, FileText, CreditCard } from 'lucide-react';
import { db } from '@/database/db';
import { calculateAge, formatDateDisplay, formatTimeDisplay } from '@/utils/date';
import { formatINR } from '@/utils/money';
import { calculatePatientBalance } from '@/domain/calculations';
import {
  Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader, StatCard, StatusBadge,
} from '@/components/ui/primitives';
import { PrintableDocumentHeader } from '@/components/branding/Branding';
import { InteractiveOdontogram } from '@/features/dental-chart/InteractiveOdontogram';
import { generateDocumentPDF } from '@/utils/pdf';
import { toast } from 'sonner';

const TABS = [
  'Overview', 'Dental Chart', 'Appointments', 'Consultations', 'Treatment Plans',
  'Treatment Sessions', 'Orthodontics', 'Implants', 'Documents', 'Prescriptions',
  'Estimates', 'Invoices & Payments', 'Follow-ups',
] as const;

export const PatientProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const patient = await db.patients.get(id);
    if (!patient) return null;
    const [
      dentists, appointments, consultations, chartRevs, toothRecords,
      plans, sessions, ortho, implants, docs, rx, estimates, invoices, payments, followUps,
    ] = await Promise.all([
      db.dentists.toArray(),
      db.appointments.where('patientId').equals(id).toArray(),
      db.consultations.where('patientId').equals(id).toArray(),
      db.chartRevisions.where('patientId').equals(id).toArray(),
      db.toothRecords.where('patientId').equals(id).toArray(),
      db.treatmentPlans.where('patientId').equals(id).toArray(),
      db.treatmentSessions.where('patientId').equals(id).toArray(),
      db.orthodonticCases.where('patientId').equals(id).toArray(),
      db.implantCases.where('patientId').equals(id).toArray(),
      db.patientDocuments.where('patientId').equals(id).toArray(),
      db.prescriptions.where('patientId').equals(id).toArray(),
      db.estimates.where('patientId').equals(id).toArray(),
      db.invoices.where('patientId').equals(id).toArray(),
      db.payments.where('patientId').equals(id).toArray(),
      db.followUps.where('patientId').equals(id).toArray(),
    ]);
    return {
      patient, dentists, appointments, consultations, chartRevs, toothRecords,
      plans, sessions, ortho, implants, docs, rx, estimates, invoices, payments, followUps,
    };
  }, [id]);

  const balance = useMemo(() => {
    if (!data) return { totalBilledPaise: 0, totalPaidPaise: 0, outstandingPaise: 0, unallocatedAdvancePaise: 0 };
    return calculatePatientBalance(data.invoices, data.payments, data.patient.id);
  }, [data]);

  if (!data) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => navigate('/patients')}><ArrowLeft className="h-4 w-4" /> Back</Button>
        <EmptyState title="Patient Not Found" description="This fictional patient record may have been removed or the ID is invalid." />
      </div>
    );
  }

  const { patient } = data;
  const denMap = new Map(data.dentists.map((d) => [d.id, d.name]));
  const latestRev = [...data.chartRevs].sort((a, b) => b.revisionNumber - a.revisionNumber)[0];
  const latestRecords = latestRev ? data.toothRecords.filter((r) => r.chartRevisionId === latestRev.id) : [];

  const handlePrintCard = async () => {
    await generateDocumentPDF(
      {
        title: 'Patient Registration Card',
        referenceNumber: patient.referenceNumber,
        metaRows: [
          { label: 'Patient Name', value: patient.fullName },
          { label: 'Age / Gender', value: `${calculateAge(patient.dateOfBirth)} yrs / ${patient.gender}` },
          { label: 'Contact (Demo)', value: patient.phone },
          { label: 'Email (Demo)', value: patient.email },
          { label: 'Location', value: `${patient.locality}, ${patient.city} - ${patient.pinCode}` },
          { label: 'Assigned Dentist', value: denMap.get(patient.preferredDentistId || '') || 'Unassigned' },
        ],
        columns: [
          { header: 'Metric', dataKey: 'metric' },
          { header: 'Value', dataKey: 'value' },
        ],
        rows: [
          { metric: 'Registration Date', value: formatDateDisplay(patient.registrationDate) },
          { metric: 'Total Appointments', value: data.appointments.length },
          { metric: 'Treatment Plans', value: data.plans.length },
          { metric: 'Total Billed', value: formatINR(balance.totalBilledPaise) },
          { metric: 'Outstanding Balance', value: formatINR(balance.outstandingPaise) },
        ],
      },
      `patient-card-${patient.referenceNumber}`
    );
    toast.success('Generated patient registration card PDF.');
  };

  return (
    <div className="space-y-5">
      <div className="print-only">
        <PrintableDocumentHeader documentTitle="Patient Profile Summary" referenceNumber={patient.referenceNumber} />
      </div>

      <PageHeader
        title={patient.fullName}
        badge={<><Badge tone="primary" className="font-mono tabular-nums">{patient.referenceNumber}</Badge><StatusBadge status={patient.status} /></>}
        description={`${calculateAge(patient.dateOfBirth)} yrs • ${patient.gender} • ${patient.city}, ${patient.state} • Assigned: ${denMap.get(patient.preferredDentistId || '') || 'Unassigned'}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/patients')}><ArrowLeft className="h-4 w-4" /> Directory</Button>
            <Button variant="outline" size="sm" onClick={() => navigate(`/dental-chart?patientId=${patient.id}`)}><ScanLine className="h-4 w-4" /> Full Chart</Button>
            <Button variant="outline" size="sm" onClick={handlePrintCard}><Printer className="h-4 w-4" /> Print Card</Button>
            <Button size="sm" onClick={() => navigate(`/appointments?new=1&patientId=${patient.id}`)}><CalendarPlus className="h-4 w-4" /> Book Appointment</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Appointments" value={data.appointments.length} sublabel="Total recorded visits" tone="primary" />
        <StatCard label="Treatment Plans" value={data.plans.length} sublabel={`${data.sessions.length} sessions logged`} tone="info" />
        <StatCard label="Total Billed" value={formatINR(balance.totalBilledPaise)} sublabel={`Paid: ${formatINR(balance.totalPaidPaise)}`} tone="success" />
        <StatCard label="Outstanding Balance" value={formatINR(balance.outstandingPaise)} sublabel={`Advance: ${formatINR(balance.unallocatedAdvancePaise)}`} tone={balance.outstandingPaise > 0 ? 'warning' : 'success'} />
      </div>

      {/* Scrollable Tabs */}
      <div className="no-print flex gap-1 overflow-x-auto rounded-card border border-border bg-surface p-1.5">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === t ? 'bg-primary text-white' : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'Overview' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Demographics &amp; Contact (Fictional)</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-text-muted block">Date of Birth</span><strong className="tabular-nums">{formatDateDisplay(patient.dateOfBirth)}</strong></div>
              <div><span className="text-text-muted block">Language</span><strong>{patient.preferredLanguage}</strong></div>
              <div><span className="text-text-muted block">Contact Placeholder</span><strong className="tabular-nums">{patient.phone}</strong></div>
              <div><span className="text-text-muted block">Demo Email</span><strong>{patient.email}</strong></div>
              <div className="col-span-2"><span className="text-text-muted block">Address</span><strong>{patient.locality}, {patient.city}, {patient.district}, {patient.state} - {patient.pinCode}</strong></div>
              <div><span className="text-text-muted block">Referred By</span><strong>{patient.referredBy || '—'}</strong></div>
              <div><span className="text-text-muted block">Registered</span><strong className="tabular-nums">{formatDateDisplay(patient.registrationDate)}</strong></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Manually Documented History (Non-Clinical)</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div><span className="text-text-muted block font-semibold">Reported Concerns</span><p className="mt-0.5 text-text-primary">{patient.reportedConcerns || 'None recorded'}</p></div>
              <div><span className="text-text-muted block font-semibold">Previous Dental Notes</span><p className="mt-0.5 text-text-primary">{patient.dentalHistoryNotes || 'None recorded'}</p></div>
              <div><span className="text-text-muted block font-semibold">Medical History Placeholder</span><p className="mt-0.5 text-text-primary">{patient.medicalHistoryNotes || 'None recorded'}</p></div>
              <div><span className="text-text-muted block font-semibold">Allergy Notes (Fictional)</span><p className="mt-0.5 text-text-primary">{patient.allergyNotes || 'None recorded'}</p></div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'Dental Chart' && (
        <Card>
          <CardHeader>
            <CardTitle>Latest Odontogram Revision {latestRev ? `(#${latestRev.revisionNumber})` : ''}</CardTitle>
            <Button size="sm" onClick={() => navigate(`/dental-chart?patientId=${patient.id}`)}>Open Full Charting Editor</Button>
          </CardHeader>
          <CardContent>
            <InteractiveOdontogram
              dentition={latestRev?.dentitionType || 'adult'}
              toothRecords={latestRecords}
              selectedTooth={null}
              onSelectTooth={() => navigate(`/dental-chart?patientId=${patient.id}`)}
            />
          </CardContent>
        </Card>
      )}

      {tab === 'Appointments' && (
        <SimpleListCard title="Appointment History" empty="No appointments recorded.">
          {data.appointments.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div><strong className="text-primary font-mono">{a.referenceNumber}</strong> • {a.category}<div className="text-text-muted">{denMap.get(a.dentistId)} • {formatDateDisplay(a.date)} at {formatTimeDisplay(a.startTime)}</div></div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Consultations' && (
        <SimpleListCard title="Consultations" empty="No consultations recorded.">
          {data.consultations.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div><strong className="text-primary font-mono">{c.referenceNumber}</strong> • {c.visitType}<div className="text-text-muted">{c.reportedConcern} • {formatDateDisplay(c.visitDate)}</div></div>
              <StatusBadge status={c.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Treatment Plans' && (
        <SimpleListCard title="Treatment Plans" empty="No treatment plans recorded.">
          {data.plans.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div><strong className="text-primary font-mono">{p.referenceNumber}</strong> • {p.title}<div className="text-text-muted">Est: {formatINR(p.estimatedTotalPaise)} • {formatDateDisplay(p.startDate)}</div></div>
              <StatusBadge status={p.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Treatment Sessions' && (
        <SimpleListCard title="Treatment Sessions" empty="No treatment sessions recorded.">
          {data.sessions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div><strong className="text-primary font-mono">{s.referenceNumber}</strong> • {s.procedureName}<div className="text-text-muted">FDI {s.toothNumber || '—'} • {formatDateDisplay(s.sessionDate)}</div></div>
              <StatusBadge status={s.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Orthodontics' && (
        <SimpleListCard title="Orthodontic Cases" empty="No orthodontic cases recorded.">
          {data.ortho.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div><strong className="text-primary font-mono">{o.referenceNumber}</strong> • {o.category}<div className="text-text-muted">Package {formatINR(o.packageAmountPaise)} • Paid {formatINR(o.paidAmountPaise)}</div></div>
              <StatusBadge status={o.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Implants' && (
        <SimpleListCard title="Implant Cases" empty="No implant cases recorded.">
          {data.implants.map((im) => (
            <div key={im.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div><strong className="text-primary font-mono">{im.referenceNumber}</strong> • Tooth FDI {im.toothNumber}<div className="text-text-muted">{im.componentReference} • {im.recordedStage}</div></div>
              <StatusBadge status={im.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Documents' && (
        <SimpleListCard title="Imaging & Documents" empty="No documents uploaded.">
          {data.docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between px-4 py-3 text-xs">
              <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /><div><strong>{d.title}</strong><div className="text-text-muted">{d.category} • {formatDateDisplay(d.recordedDate)}</div></div></div>
              <Badge tone="neutral">{d.fileName}</Badge>
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Prescriptions' && (
        <SimpleListCard title="Demonstration Prescriptions (Not Valid for Medical Use)" empty="No prescriptions recorded.">
          {data.rx.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-4 py-3 text-xs">
              <div><strong className="font-mono text-primary">{r.referenceNumber}</strong> • {formatDateDisplay(r.date)}<div className="text-text-muted">{r.items.length} placeholder item(s)</div></div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Estimates' && (
        <SimpleListCard title="Treatment Estimates" empty="No estimates recorded.">
          {data.estimates.map((e) => (
            <div key={e.id} className="flex items-center justify-between px-4 py-3 text-xs">
              <div><strong className="font-mono text-primary">{e.referenceNumber}</strong> • Total {formatINR(e.totalPaise)}<div className="text-text-muted">Valid until {formatDateDisplay(e.validUntil)}</div></div>
              <StatusBadge status={e.status} />
            </div>
          ))}
        </SimpleListCard>
      )}

      {tab === 'Invoices & Payments' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SimpleListCard title="Invoices" empty="No invoices issued.">
            {data.invoices.map((i) => (
              <div key={i.id} className="flex items-center justify-between px-4 py-3 text-xs">
                <div><strong className="font-mono text-primary">{i.referenceNumber}</strong> • {formatINR(i.totalPaise)}<div className="text-text-muted">Due {formatINR(i.outstandingPaise)} • {formatDateDisplay(i.invoiceDate)}</div></div>
                <StatusBadge status={i.status} />
              </div>
            ))}
          </SimpleListCard>
          <SimpleListCard title="Payments & Receipts" empty="No payments recorded.">
            {data.payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-3 text-xs">
                <div className="flex items-center gap-2"><CreditCard className="h-3.5 w-3.5 text-success" /><div><strong className="font-mono">{p.referenceNumber}</strong> • {formatINR(p.amountPaise)}<div className="text-text-muted">{p.method} • {formatDateDisplay(p.paymentDate)}</div></div></div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </SimpleListCard>
        </div>
      )}

      {tab === 'Follow-ups' && (
        <SimpleListCard title="Follow-up & Recall History" empty="No follow-ups recorded.">
          {data.followUps.map((f) => (
            <div key={f.id} className="flex items-center justify-between px-4 py-3 text-xs">
              <div><strong className="font-mono text-primary">{f.referenceNumber}</strong> • {f.category}<div className="text-text-muted">Due {formatDateDisplay(f.dueDate)}</div></div>
              <StatusBadge status={f.status} />
            </div>
          ))}
        </SimpleListCard>
      )}
    </div>
  );
};

const SimpleListCard: React.FC<{ title: string; empty: string; children: React.ReactNode }> = ({ title, empty, children }) => {
  const arr = React.Children.toArray(children);
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="p-0 divide-y divide-border/60">
        {arr.length === 0 ? <div className="p-8 text-center text-xs text-text-muted">{empty}</div> : arr}
      </CardContent>
    </Card>
  );
};
