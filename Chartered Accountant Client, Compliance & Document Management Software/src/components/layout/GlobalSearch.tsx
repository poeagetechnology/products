import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/app.store';

interface SearchResult {
  group: string;
  label: string;
  sub: string;
  route: string;
}

export function GlobalSearch() {
  const navigate = useNavigate();
  const { searchOpen, setSearchOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      const [clients, engagements, gst, itr, invoices, tasks, notices, docs] = await Promise.all([
        db.clients.filter((c) => !c.isArchived && (c.legalBusinessName.toLowerCase().includes(q) || c.clientCode.toLowerCase().includes(q) || c.pan.toLowerCase().includes(q) || (c.gstin ?? '').toLowerCase().includes(q))).limit(5).toArray(),
        db.engagements.filter((e) => !e.isArchived && (e.engagementCode.toLowerCase().includes(q) || e.serviceName.toLowerCase().includes(q))).limit(4).toArray(),
        db.gstReturns.filter((g) => !g.isArchived && (g.referenceNo.toLowerCase().includes(q) || g.gstin.toLowerCase().includes(q) || g.returnType.toLowerCase().includes(q))).limit(4).toArray(),
        db.incomeTaxReturns.filter((i) => !i.isArchived && (i.referenceNo.toLowerCase().includes(q) || i.returnCategory.toLowerCase().includes(q))).limit(4).toArray(),
        db.invoices.filter((i) => !i.isArchived && (i.invoiceNo.toLowerCase().includes(q) || i.billingName.toLowerCase().includes(q))).limit(4).toArray(),
        db.tasks.filter((t) => !t.isArchived && (t.taskCode.toLowerCase().includes(q) || t.title.toLowerCase().includes(q))).limit(4).toArray(),
        db.taxNotices.filter((n) => !n.isArchived && (n.noticeRef.toLowerCase().includes(q) || n.section.toLowerCase().includes(q))).limit(3).toArray(),
        db.documents.filter((d) => !d.isArchived && (d.title.toLowerCase().includes(q) || d.name.toLowerCase().includes(q))).limit(3).toArray(),
      ]);

      const merged: SearchResult[] = [
        ...clients.map((c) => ({ group: 'Clients', label: c.legalBusinessName, sub: `${c.clientCode} • ${c.entityType} • ${c.city}`, route: `/clients/${c.id}` })),
        ...engagements.map((e) => ({ group: 'Engagements', label: e.serviceName, sub: `${e.engagementCode} • ${e.status}`, route: '/engagements' })),
        ...gst.map((g) => ({ group: 'GST Returns', label: `${g.returnType} — ${g.taxPeriod}`, sub: `${g.referenceNo} • ${g.status}`, route: '/gst' })),
        ...itr.map((i) => ({ group: 'Income Tax', label: `${i.returnCategory} — AY ${i.assessmentYear}`, sub: `${i.referenceNo} • ${i.status}`, route: '/income-tax' })),
        ...invoices.map((i) => ({ group: 'Invoices', label: i.invoiceNo, sub: `${i.billingName} • ₹${i.invoiceTotal.toLocaleString('en-IN')}`, route: '/invoices' })),
        ...tasks.map((t) => ({ group: 'Tasks', label: t.title, sub: `${t.taskCode} • ${t.status}`, route: '/tasks' })),
        ...notices.map((n) => ({ group: 'Tax Notices', label: n.noticeRef, sub: `${n.category} • ${n.section}`, route: '/tax-notices' })),
        ...docs.map((d) => ({ group: 'Documents', label: d.title, sub: `${d.documentCode} • ${d.category}`, route: '/documents' })),
      ];
      setResults(merged);
    }, 150);

    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-16 backdrop-blur-[1px]" onClick={() => setSearchOpen(false)}>
      <div className="w-full max-w-xl rounded-lg border border-border bg-card shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients, GST, ITR, invoices, tasks, notices, documents..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button type="button" onClick={() => setSearchOpen(false)} className="rounded p-1 hover:bg-muted" aria-label="Close search">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Type a client name, PAN, GSTIN, invoice number, return reference, or task code.
            </div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              No matching records found for “{query}”.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((r, idx) => (
                <button
                  key={`${r.route}-${idx}`}
                  type="button"
                  onClick={() => {
                    navigate(r.route);
                    setSearchOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left hover:bg-muted transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{r.label}</div>
                    <div className="text-xs text-muted-foreground truncate">{r.sub}</div>
                  </div>
                  <span className="ml-2 shrink-0 rounded bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {r.group}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
