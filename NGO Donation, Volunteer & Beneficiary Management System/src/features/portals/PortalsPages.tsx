import { useLiveQuery } from 'dexie-react-hooks';
import { FileDown } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatINR } from '@/utils/currency';
import { formatDate, formatHours } from '@/utils/format';
import { downloadDonationReceiptPdf, downloadVolunteerCertificatePdf } from '@/services/export.service';
import { Button, Card, KpiCard, PageHeader, Select, StatusBadge } from '@/components/common/ui';

export function DonorPortalPage() {
  const demoDonorId = useAppStore((s) => s.demoDonorId);
  const setDemoDonorId = useAppStore((s) => s.setDemoDonorId);
  const donors = useLiveQuery(() => db.donors.limit(30).toArray(), [], []);
  const donations = useLiveQuery(
    () => db.donations.where('donorId').equals(demoDonorId).toArray(),
    [demoDonorId],
    []
  );
  const receipts = useLiveQuery(
    () => db.donationReceipts.where('donorId').equals(demoDonorId).toArray(),
    [demoDonorId],
    []
  );
  const orgs = useLiveQuery(() => db.organizations.toArray(), [], []);

  const totalPaise = donations
    .filter((d) => d.status === 'Confirmed')
    .reduce((a, d) => a + d.amountPaise, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Donor Portal — Demo Mode"
        subtitle="Simulated donor-facing self-service view (no real multi-user authentication)"
        badge="SIMULATED PORTAL"
        actions={
          <Select value={demoDonorId} onChange={(e) => setDemoDonorId(e.target.value)} className="w-60">
            {donors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.ref})
              </option>
            ))}
          </Select>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Total Confirmed Contributions" value={formatINR(totalPaise)} accent="green" />
        <KpiCard label="Donation Transactions" value={donations.length} accent="teal" />
        <KpiCard label="Issued Receipts" value={receipts.length} accent="sky" />
      </div>
      <Card className="p-4">
        <h2 className="mb-3 font-heading text-sm font-bold">My Donation Receipts</h2>
        <div className="space-y-2">
          {receipts.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] p-3 text-xs">
              <div>
                <div className="font-mono font-semibold">{r.receiptNumber}</div>
                <div className="text-[var(--text-secondary)]">{formatDate(r.donationDate)} • {r.purpose}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold tabular-nums">{formatINR(r.amountPaise)}</span>
                <StatusBadge status={r.status} />
                <Button variant="outline" size="sm" onClick={() => downloadDonationReceiptPdf(r, orgs[0])}>
                  <FileDown className="h-3.5 w-3.5" />
                  PDF
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function VolunteerPortalPage() {
  const demoVolunteerId = useAppStore((s) => s.demoVolunteerId);
  const setDemoVolunteerId = useAppStore((s) => s.setDemoVolunteerId);
  const volunteers = useLiveQuery(() => db.volunteers.limit(30).toArray(), [], []);
  const assignments = useLiveQuery(
    () => db.volunteerAssignments.where('volunteerId').equals(demoVolunteerId).toArray(),
    [demoVolunteerId],
    []
  );
  const attendance = useLiveQuery(
    () => db.volunteerAttendance.where('volunteerId').equals(demoVolunteerId).toArray(),
    [demoVolunteerId],
    []
  );
  const certs = useLiveQuery(
    () => db.volunteerCertificates.where('volunteerId').equals(demoVolunteerId).toArray(),
    [demoVolunteerId],
    []
  );
  const currentVol = volunteers.find((v) => v.id === demoVolunteerId);
  const approvedMins = attendance.filter((a) => a.approved).reduce((a, b) => a + b.totalMinutes, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Volunteer Portal — Demo Mode"
        subtitle="Simulated volunteer workspace for viewing assignments, approved hours, and certificates"
        badge="SIMULATED PORTAL"
        actions={
          <Select value={demoVolunteerId} onChange={(e) => setDemoVolunteerId(e.target.value)} className="w-60">
            {volunteers.map((v) => (
              <option key={v.id} value={v.id}>
                {v.fullName} ({v.ref})
              </option>
            ))}
          </Select>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Verified Volunteer Hours" value={formatHours(approvedMins)} accent="green" />
        <KpiCard label="Assignments" value={assignments.length} accent="teal" />
        <KpiCard label="Demo Certificates" value={certs.length} accent="amber" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-sm font-bold">My Assignments</h2>
          <div className="space-y-2">
            {assignments.map((a) => (
              <div key={a.id} className="rounded-lg border border-[var(--border)] p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">{a.activity}</span>
                  <StatusBadge status={a.status} />
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">
                  {formatDate(a.assignmentDate)} • {a.startTime}-{a.endTime} • {a.location}
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-sm font-bold">Eligible Certificates</h2>
          <div className="space-y-2">
            {certs.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No demo certificates issued yet for this volunteer.</p>
            ) : (
              certs.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-3 text-xs">
                  <div>
                    <div className="font-mono font-semibold">{c.certificateNumber}</div>
                    <div className="text-[var(--text-secondary)]">{c.approvedHours} hrs • {formatDate(c.issueDate)}</div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadVolunteerCertificatePdf(c, currentVol?.fullName ?? 'Volunteer')}
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
