import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { NAVIGATION_GROUPS } from '@/config/navigation';
import { Badge } from '@/components/ui/primitives';

interface SearchResult {
  category: string;
  label: string;
  sublabel: string;
  path: string;
}

export const CommandSearchModal: React.FC = () => {
  const { commandOpen, setCommandOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const projects = useLiveQuery(() => db.projects.toArray(), [commandOpen]) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), [commandOpen]) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), [commandOpen]) ?? [];
  const drawings = useLiveQuery(() => db.drawings.toArray(), [commandOpen]) ?? [];
  const proposals = useLiveQuery(() => db.proposals.toArray(), [commandOpen]) ?? [];
  const rfis = useLiveQuery(() => db.rfis.toArray(), [commandOpen]) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), [commandOpen]) ?? [];
  const consultants = useLiveQuery(() => db.consultants.toArray(), [commandOpen]) ?? [];

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    // Navigation pages
    NAVIGATION_GROUPS.flatMap((g) =>
      g.items.map((it) => ({ ...it, group: g.label })),
    ).forEach((it) => {
      if (!q || it.label.toLowerCase().includes(q) || it.group.toLowerCase().includes(q)) {
        out.push({
          category: 'Pages',
          label: it.label,
          sublabel: it.group,
          path: it.path,
        });
      }
    });

    if (q) {
      projects
        .filter((p) => p.name.toLowerCase().includes(q) || p.projectCode.toLowerCase().includes(q) || p.city.toLowerCase().includes(q))
        .slice(0, 6)
        .forEach((p) =>
          out.push({
            category: 'Projects',
            label: `${p.projectCode} — ${p.name}`,
            sublabel: `${p.clientName} · ${p.currentStage}`,
            path: `/projects/${p.id}`,
          }),
        );

      clients
        .filter((c) => c.name.toLowerCase().includes(q) || c.clientCode.toLowerCase().includes(q) || c.city.toLowerCase().includes(q))
        .slice(0, 6)
        .forEach((c) =>
          out.push({
            category: 'Clients',
            label: c.name,
            sublabel: `${c.clientCode} · ${c.city}`,
            path: `/clients`,
          }),
        );

      enquiries
        .filter((e) => e.enquiryNumber.toLowerCase().includes(q) || e.clientName.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((e) =>
          out.push({
            category: 'Enquiries',
            label: `${e.enquiryNumber} — ${e.clientName}`,
            sublabel: `${e.buildingType} · ${e.status}`,
            path: `/enquiries`,
          }),
        );

      drawings
        .filter((d) => d.drawingNumber.toLowerCase().includes(q) || d.title.toLowerCase().includes(q))
        .slice(0, 6)
        .forEach((d) =>
          out.push({
            category: 'Drawings',
            label: `${d.drawingNumber} (${d.currentRevision})`,
            sublabel: `${d.title} · ${d.projectName}`,
            path: `/drawings/${d.id}/markup`,
          }),
        );

      proposals
        .filter((p) => p.proposalNumber.toLowerCase().includes(q) || p.projectName.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((p) =>
          out.push({
            category: 'Proposals',
            label: p.proposalNumber,
            sublabel: `${p.clientName} · ${p.projectName}`,
            path: `/proposals`,
          }),
        );

      consultants
        .filter((c) => c.organization.toLowerCase().includes(q) || c.discipline.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((c) =>
          out.push({
            category: 'Consultants',
            label: c.organization,
            sublabel: `${c.discipline} · ${c.city}`,
            path: `/consultants`,
          }),
        );

      rfis
        .filter((r) => r.rfiNumber.toLowerCase().includes(q) || r.subject.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((r) =>
          out.push({
            category: 'RFIs',
            label: `${r.rfiNumber} — ${r.subject}`,
            sublabel: `${r.projectName} · ${r.status}`,
            path: `/construction/rfis`,
          }),
        );

      invoices
        .filter((i) => i.invoiceNumber.toLowerCase().includes(q) || i.clientName.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((i) =>
          out.push({
            category: 'Invoices',
            label: `${i.invoiceNumber} — ${i.clientName}`,
            sublabel: `${i.projectName} · ${i.status}`,
            path: `/finance/invoices`,
          }),
        );
    }

    return out.slice(0, 24);
  }, [query, projects, clients, enquiries, drawings, proposals, consultants, rfis, invoices]);

  if (!commandOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-start justify-center pt-[10vh] px-3"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCommandOpen(false);
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border)]">
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, clients, drawings, RFIs, invoices, pages..."
            className="flex-1 bg-transparent text-sm outline-none text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[var(--border)]">
          {results.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
              No matching results for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((r, i) => (
              <button
                key={`${r.category}-${r.path}-${i}`}
                type="button"
                onClick={() => {
                  setCommandOpen(false);
                  setQuery('');
                  navigate(r.path);
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {r.label}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {r.sublabel}
                  </div>
                </div>
                <Badge>{r.category}</Badge>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
