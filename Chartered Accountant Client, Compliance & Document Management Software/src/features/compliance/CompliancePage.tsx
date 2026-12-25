import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { CalendarDays, Download, List, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { makeComplianceUniqueKey } from '@/services/calculation.service';
import { usePreferenceStore } from '@/stores/preference.store';
import type { ComplianceInstance } from '@/types/models';
import { addDaysISO, formatDate, generateId, todayISO } from '@/utils/format';

const CAT_COLORS: Record<string, string> = {
  GST: '#087F8C',
  'Income Tax': '#142B45',
  'TDS/TCS': '#7C3AED',
  'ROC/MCA': '#D97706',
  Audit: '#16876B',
  Payroll: '#2563EB',
};

export function CompliancePage({ defaultView = 'list' }: { defaultView?: 'calendar' | 'list' }) {
  const { financialYear } = usePreferenceStore();
  const [view, setView] = useState<'calendar' | 'list'>(defaultView);
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const compliances = useLiveQuery(() => db.complianceInstances.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const templates = useLiveQuery(() => db.complianceTemplates.filter((t) => !t.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const [form, setForm] = useState({
    clientId: '',
    templateId: '',
    filingPeriod: 'Dec 2026',
    dueDate: addDaysISO(todayISO(), 10),
    priority: 'High' as ComplianceInstance['priority'],
  });

  const filtered = useMemo(
    () => compliances.filter((c) => catFilter === 'all' || c.category === catFilter),
    [compliances, catFilter],
  );

  const events = useMemo(
    () =>
      filtered.map((c) => ({
        id: c.id,
        title: `${c.formType} — ${clientMap.get(c.clientId)?.tradeName || 'Client'}`,
        start: c.revisedDueDate || c.originalDueDate,
        backgroundColor: c.status === 'Overdue' ? '#DC2626' : CAT_COLORS[c.category] || '#142B45',
        borderColor: 'transparent',
      })),
    [filtered, clientMap],
  );

  const handleCreate = async () => {
    const client = clients.find((c) => c.id === form.clientId) || clients[0];
    const tpl = templates.find((t) => t.id === form.templateId) || templates[0];
    if (!client || !tpl) return;
    const regRef = client.gstin || client.tan || client.pan;
    const uniqueKey = makeComplianceUniqueKey(client.id, regRef, tpl.id, form.filingPeriod);
    const exists = await db.complianceInstances.where('uniqueKey').equals(uniqueKey).first();
    if (exists) {
      toast.error(`Duplicate prevented: ${tpl.formType} for ${client.tradeName} (${form.filingPeriod}) already exists.`);
      return;
    }
    const now = new Date().toISOString();
    await db.complianceInstances.add({
      id: generateId(),
      complianceCode: `CMP-${String(compliances.length + 1).padStart(4, '0')}`,
      clientId: client.id,
      templateId: tpl.id,
      templateName: tpl.name,
      category: tpl.category,
      formType: tpl.formType,
      registrationRef: regRef,
      financialYear,
      filingPeriod: form.filingPeriod,
      originalDueDate: form.dueDate,
      assignedEmployeeId: client.assignedExecutiveId,
      reviewerId: client.assignedManagerId,
      priority: form.priority,
      status: 'Pending',
      uniqueKey,
      notes: 'Created via compliance master (demo schedule).',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    });
    toast.success('Compliance instance scheduled');
    setModalOpen(false);
  };

  const exportIcs = () => {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Poeage//Poeage CA Practice Manager//EN',
      ...filtered.slice(0, 100).flatMap((c) => {
        const dt = (c.revisedDueDate || c.originalDueDate).replace(/-/g, '');
        return [
          'BEGIN:VEVENT',
          `UID:${c.id}@poeage-ca-demo`,
          `DTSTART;VALUE=DATE:${dt}`,
          `SUMMARY:${c.formType} - ${clientMap.get(c.clientId)?.tradeName || 'Client'} (${c.filingPeriod})`,
          `DESCRIPTION:${c.templateName} [Status: ${c.status}]`,
          'END:VEVENT',
        ];
      }),
      'END:VCALENDAR',
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'poeage-ca-compliance-calendar.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Exported ICS calendar file');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Compliance Master & Calendar"
        description="Illustrative demo compliance deadlines with unique-key duplicate prevention and ICS calendar export."
        badge="Demo Schedule"
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportIcs} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
              <Download className="h-3.5 w-3.5" /> Export ICS
            </button>
            <button type="button" onClick={() => setView(view === 'calendar' ? 'list' : 'calendar')} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
              {view === 'calendar' ? <><List className="h-3.5 w-3.5" /> List View</> : <><CalendarDays className="h-3.5 w-3.5" /> Calendar View</>}
            </button>
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
              <Plus className="h-3.5 w-3.5" /> Schedule
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {['all', 'GST', 'Income Tax', 'TDS/TCS', 'ROC/MCA', 'Audit', 'Payroll'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${catFilter === cat ? 'border-navy bg-navy text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}
          >
            {cat === 'all' ? 'All Categories' : cat}
          </button>
        ))}
      </div>

      {view === 'calendar' ? (
        <div className="rounded-lg border border-border bg-card p-3 shadow-sm">
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,listMonth',
            }}
            events={events}
            height="auto"
          />
        </div>
      ) : (
        <DataTable
          data={filtered}
          exportTitle="Compliance Schedule"
          exportFilename="poeage-ca-compliance"
          columns={[
            { accessorKey: 'complianceCode', header: 'ID' },
            { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId)?.tradeName || '—' },
            { accessorKey: 'category', header: 'Category' },
            { accessorKey: 'formType', header: 'Form' },
            { accessorKey: 'filingPeriod', header: 'Period' },
            { accessorKey: 'originalDueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.revisedDueDate || row.original.originalDueDate) },
            { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Compliance Instance" subtitle="Duplicate prevention checks Client + Registration + Template + Period." footer={
        <>
          <button type="button" onClick={() => setModalOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={handleCreate} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Schedule</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div><label className="font-medium">Client</label><select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{clients.map((c) => <option key={c.id} value={c.id}>{c.legalBusinessName}</option>)}</select></div>
          <div><label className="font-medium">Compliance Template</label><select value={form.templateId} onChange={(e) => setForm({ ...form, templateId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div><label className="font-medium">Filing Period</label><input value={form.filingPeriod} onChange={(e) => setForm({ ...form, filingPeriod: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
        </div>
      </Modal>
    </div>
  );
}
