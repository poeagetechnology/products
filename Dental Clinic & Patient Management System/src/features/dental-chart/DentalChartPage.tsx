import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { FilePlus2, List, Printer, Save, ScanLine } from 'lucide-react';
import { db } from '@/database/db';
import { ALL_TOOTH_SURFACES, TOOTH_STATUS_LIST, getToothMeta } from '@/config/dental';
import { formatDateDisplay, nowISO, todayISO } from '@/utils/date';
import { generateId } from '@/utils/id';
import { logActivity, nextReference } from '@/domain/services';
import { useAppStore } from '@/stores/appStore';
import { ROLE_MAP } from '@/config/roles';
import { InteractiveOdontogram } from './InteractiveOdontogram';
import {
  Badge, Button, Card, CardContent, CardHeader, CardTitle,
  EmptyState, Label, NativeSelect, PageHeader, Textarea,
} from '@/components/ui/primitives';
import { generateDocumentPDF } from '@/utils/pdf';
import { toast } from 'sonner';
import type { ToothStatusLabel, ToothSurface } from '@/types/models';

export const DentalChartPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const role = ROLE_MAP[useAppStore((s) => s.activeRole)];

  const patients = useLiveQuery(() => db.patients.where('status').equals('Active').toArray(), []) ?? [];
  const [patientId, setPatientId] = useState(params.get('patientId') || '');
  const [dentition, setDentition] = useState<'adult' | 'primary' | 'mixed'>('adult');
  const [selectedRevisionId, setSelectedRevisionId] = useState('');
  const [selectedTooth, setSelectedTooth] = useState<number | null>(16);
  const [viewMode, setViewMode] = useState<'chart' | 'list'>('chart');

  // Editor state for selected tooth
  const [statusLabel, setStatusLabel] = useState<ToothStatusLabel>('Not Recorded');
  const [surfaces, setSurfaces] = useState<ToothSurface[]>([]);
  const [findingDescription, setFindingDescription] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!patientId && patients.length > 0) {
      setPatientId(params.get('patientId') || patients[0].id);
    }
  }, [patients, patientId, params]);

  const revisions = useLiveQuery(
    async () => (patientId ? db.chartRevisions.where('patientId').equals(patientId).toArray() : []),
    [patientId]
  ) ?? [];

  const sortedRevisions = useMemo(
    () => [...revisions].sort((a, b) => b.revisionNumber - a.revisionNumber),
    [revisions]
  );

  useEffect(() => {
    if (sortedRevisions.length > 0 && !sortedRevisions.some((r) => r.id === selectedRevisionId)) {
      setSelectedRevisionId(sortedRevisions[0].id);
      setDentition(sortedRevisions[0].dentitionType);
    } else if (sortedRevisions.length === 0) {
      setSelectedRevisionId('');
    }
  }, [sortedRevisions, selectedRevisionId]);

  const toothRecords = useLiveQuery(
    async () =>
      selectedRevisionId
        ? db.toothRecords.where('chartRevisionId').equals(selectedRevisionId).toArray()
        : [],
    [selectedRevisionId]
  ) ?? [];

  const activeToothRecord = useMemo(() => {
    if (!selectedTooth) return null;
    return toothRecords.find((r) => r.toothNumber === selectedTooth) || null;
  }, [toothRecords, selectedTooth]);

  useEffect(() => {
    if (activeToothRecord) {
      setStatusLabel(activeToothRecord.statusLabel);
      setSurfaces(activeToothRecord.surfaces || []);
      setFindingDescription(activeToothRecord.findingDescription || '');
      setNotes(activeToothRecord.notes || '');
    } else {
      setStatusLabel('Not Recorded');
      setSurfaces([]);
      setFindingDescription('');
      setNotes('');
    }
  }, [activeToothRecord, selectedTooth]);

  const createNewRevision = async () => {
    if (!patientId) return;
    const ref = await nextReference('chart', 'CHART', false);
    const nextNum = (sortedRevisions[0]?.revisionNumber || 0) + 1;
    const revId = generateId();
    const ts = nowISO();
    await db.chartRevisions.add({
      id: revId,
      referenceNumber: ref,
      patientId,
      revisionNumber: nextNum,
      dentitionType: dentition,
      recordedDate: todayISO(),
      recordedBy: role.demoUserName,
      summaryNotes: `Manual dental chart revision #${nextNum} (demonstration).`,
      status: 'Draft',
      createdAt: ts,
      updatedAt: ts,
    });
    // Copy previous revision's tooth records forward to preserve history cleanly
    if (toothRecords.length > 0) {
      await db.toothRecords.bulkAdd(
        toothRecords.map((tr) => ({
          ...tr,
          id: generateId(),
          chartRevisionId: revId,
          createdAt: ts,
          updatedAt: ts,
        }))
      );
    }
    setSelectedRevisionId(revId);
    await logActivity('Dental Chart', 'New Revision', `Created chart revision #${nextNum}`, ref);
    toast.success(`Created Chart Revision #${nextNum}.`);
  };

  const handleSaveToothRecord = async () => {
    if (!patientId || !selectedTooth) return;
    let revId = selectedRevisionId;
    const ts = nowISO();
    if (!revId) {
      const ref = await nextReference('chart', 'CHART', false);
      revId = generateId();
      await db.chartRevisions.add({
        id: revId,
        referenceNumber: ref,
        patientId,
        revisionNumber: 1,
        dentitionType: dentition,
        recordedDate: todayISO(),
        recordedBy: role.demoUserName,
        status: 'Draft',
        createdAt: ts,
        updatedAt: ts,
      });
      setSelectedRevisionId(revId);
    }

    if (activeToothRecord) {
      await db.toothRecords.update(activeToothRecord.id, {
        statusLabel,
        surfaces,
        findingDescription,
        notes,
        recordedBy: role.demoUserName,
        recordedDate: todayISO(),
        updatedAt: ts,
      });
    } else {
      await db.toothRecords.add({
        id: generateId(),
        chartRevisionId: revId,
        patientId,
        toothNumber: selectedTooth,
        surfaces,
        statusLabel,
        findingDescription,
        notes,
        recordedBy: role.demoUserName,
        recordedDate: todayISO(),
        createdAt: ts,
        updatedAt: ts,
      });
    }
    await logActivity('Dental Chart', 'Record Tooth', `Updated manual documentation for FDI ${selectedTooth} (${statusLabel})`);
    toast.success(`Saved documentation for FDI Tooth ${selectedTooth}.`);
  };

  const handleToggleSurface = (s: ToothSurface) => {
    setSurfaces((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const activePatient = patients.find((p) => p.id === patientId);
  const toothMeta = selectedTooth ? getToothMeta(selectedTooth) : null;

  const handlePrintChart = async () => {
    if (!activePatient) return;
    await generateDocumentPDF(
      {
        title: 'Dental Chart Summary (FDI)',
        referenceNumber: sortedRevisions.find((r) => r.id === selectedRevisionId)?.referenceNumber,
        metaRows: [
          { label: 'Patient', value: activePatient.fullName },
          { label: 'Patient ID', value: activePatient.referenceNumber },
          { label: 'Dentition', value: dentition.toUpperCase() },
          { label: 'Recorded Entries', value: String(toothRecords.length) },
        ],
        columns: [
          { header: 'FDI', dataKey: 'tooth' },
          { header: 'Tooth Name', dataKey: 'name' },
          { header: 'Status Label', dataKey: 'status' },
          { header: 'Surfaces', dataKey: 'surfaces' },
          { header: 'Manual Notes', dataKey: 'notes' },
        ],
        rows: toothRecords.map((r) => ({
          tooth: r.toothNumber,
          name: getToothMeta(r.toothNumber)?.name || '',
          status: r.statusLabel,
          surfaces: r.surfaces.join(', ') || '—',
          notes: r.findingDescription || r.notes || '—',
        })),
      },
      `dental-chart-${activePatient.referenceNumber}`
    );
    toast.success('Exported watermarked dental chart PDF.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Interactive Dental Charting — Odontogram"
        description="Manually document FDI tooth records, surfaces, and revision history. Documentation labels only — no automated diagnosis."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setViewMode((v) => (v === 'chart' ? 'list' : 'chart'))}>
              {viewMode === 'chart' ? <><List className="h-4 w-4" /> List View</> : <><ScanLine className="h-4 w-4" /> Arch View</>}
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrintChart} disabled={!activePatient}>
              <Printer className="h-4 w-4" /> Print Summary
            </Button>
            <Button size="sm" onClick={createNewRevision} disabled={!patientId}>
              <FilePlus2 className="h-4 w-4" /> New Revision
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[260px_1fr_320px]">
        {/* Left Controls */}
        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm">Chart Context</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Patient</Label>
              <NativeSelect value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                {patients.slice(0, 120).map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>
                ))}
              </NativeSelect>
            </div>
            <div>
              <Label>Dentition View</Label>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-border p-0.5">
                {(['adult', 'primary', 'mixed'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDentition(d)}
                    className={`rounded-md py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                      dentition === d ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Revision History ({sortedRevisions.length})</Label>
              {sortedRevisions.length === 0 ? (
                <p className="text-xs text-text-muted">No chart revisions yet. Save a tooth or click New Revision.</p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {sortedRevisions.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setSelectedRevisionId(r.id)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                        r.id === selectedRevisionId
                          ? 'border-primary bg-sidebar-active text-primary font-semibold'
                          : 'border-border hover:bg-surface-secondary'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>Rev #{r.revisionNumber}</span>
                        <span className="text-[10px] text-text-muted tabular-nums">{formatDateDisplay(r.recordedDate)}</span>
                      </div>
                      <div className="text-[10.5px] text-text-muted truncate">{r.referenceNumber} • {r.status}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {activePatient && (
              <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(`/patients/${activePatient.id}`)}>
                Open Patient Profile
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Center Odontogram or Accessible List */}
        <Card className="min-w-0">
          <CardHeader className="py-3">
            <CardTitle className="text-sm">
              {activePatient ? `${activePatient.fullName} — ${dentition.toUpperCase()} Dentition` : 'Select a Patient'}
            </CardTitle>
            <Badge tone="primary" className="tabular-nums">{toothRecords.length} Recorded Teeth</Badge>
          </CardHeader>
          <CardContent>
            {viewMode === 'chart' ? (
              <InteractiveOdontogram
                dentition={dentition}
                toothRecords={toothRecords}
                selectedTooth={selectedTooth}
                onSelectTooth={setSelectedTooth}
              />
            ) : (
              <div className="space-y-2">
                {toothRecords.length === 0 ? (
                  <EmptyState title="No Tooth Records" description="Select a tooth in Arch View to manually record documentation." />
                ) : (
                  toothRecords.map((tr) => (
                    <button
                      key={tr.id}
                      onClick={() => setSelectedTooth(tr.toothNumber)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs ${
                        selectedTooth === tr.toothNumber ? 'border-primary bg-sidebar-active' : 'border-border hover:bg-surface-secondary'
                      }`}
                    >
                      <div>
                        <strong className="font-mono text-primary">FDI {tr.toothNumber}</strong> • {getToothMeta(tr.toothNumber)?.name}
                        <div className="text-text-muted">{tr.surfaces.join(', ') || 'No surfaces'} • {tr.findingDescription || '—'}</div>
                      </div>
                      <Badge tone="neutral">{tr.statusLabel}</Badge>
                    </button>
                  ))
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Contextual Tooth Panel */}
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm">
              {toothMeta ? `FDI ${toothMeta.number} — ${toothMeta.shortType}` : 'Tooth Details'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {!toothMeta ? (
              <p className="text-xs text-text-muted">Click any tooth on the arch to inspect or record manual documentation.</p>
            ) : (
              <>
                <div className="rounded-lg bg-surface-secondary/70 p-2.5 text-xs">
                  <div className="font-bold text-text-primary">{toothMeta.name}</div>
                  <div className="text-text-muted capitalize">Arch: {toothMeta.arch} • Quadrant {toothMeta.quadrant}</div>
                </div>
                <div>
                  <Label>Recorded Status Label</Label>
                  <NativeSelect value={statusLabel} onChange={(e) => setStatusLabel(e.target.value as ToothStatusLabel)}>
                    {TOOTH_STATUS_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </NativeSelect>
                </div>
                <div>
                  <Label>Selectable Tooth Surfaces</Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ALL_TOOTH_SURFACES.map((sf) => {
                      const active = surfaces.includes(sf.value);
                      return (
                        <button
                          key={sf.value}
                          type="button"
                          onClick={() => handleToggleSurface(sf.value)}
                          className={`rounded-md border px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-primary bg-primary text-white'
                              : 'border-border bg-surface text-text-secondary hover:bg-surface-secondary'
                          }`}
                        >
                          {sf.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <Label>Manually Entered Description</Label>
                  <Textarea
                    value={findingDescription}
                    onChange={(e) => setFindingDescription(e.target.value)}
                    placeholder="Manual documentation note (non-clinical demo)..."
                    rows={3}
                  />
                </div>
                <div>
                  <Label>Additional Notes</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
                </div>
                <Button className="w-full" onClick={handleSaveToothRecord}>
                  <Save className="h-4 w-4" /> Save Tooth Documentation
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => navigate(`/treatment-plans?new=1&patientId=${patientId}&tooth=${toothMeta.number}`)}
                >
                  Prefill in Treatment Plan
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
