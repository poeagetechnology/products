import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, UserPlus, BookOpen, Layers, Award, FileText, Package, LifeBuoy } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';

interface SearchResult {
  id: string;
  label: string;
  sub: string;
  group: string;
  to: string;
}

export function GlobalSearchDialog() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useAppStore.getState().globalSearchOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults([
        { id: 'q1', label: 'Add New Enquiry', sub: 'Admission CRM', group: 'Quick Jump', to: '/crm/enquiries' },
        { id: 'q2', label: 'Register New Student', sub: 'Admission workflow', group: 'Quick Jump', to: '/students/new' },
        { id: 'q3', label: 'Collect Fee Payment', sub: 'Fees & Finance', group: 'Quick Jump', to: '/finance/collections' },
        { id: 'q4', label: 'Mark Daily Attendance', sub: 'Attendance module', group: 'Quick Jump', to: '/attendance' },
        { id: 'q5', label: 'Online Test Player & Exams', sub: 'Tests & Performance', group: 'Quick Jump', to: '/exams/tests' },
      ]);
      return;
    }
    let cancelled = false;
    (async () => {
      const [students, enquiries, courses, batches, tests, items, tickets] = await Promise.all([
        db.students.toArray(),
        db.enquiries.toArray(),
        db.courses.toArray(),
        db.batches.toArray(),
        db.tests.toArray(),
        db.inventoryItems.toArray(),
        db.supportTickets.toArray(),
      ]);
      if (cancelled) return;
      const out: SearchResult[] = [];
      students
        .filter((s) => s.name.toLowerCase().includes(q) || s.studentNo.toLowerCase().includes(q) || s.phone.includes(q))
        .slice(0, 5)
        .forEach((s) => out.push({ id: s.id, label: s.name, sub: `${s.studentNo} • ${s.phone}`, group: 'Students', to: `/students/${s.id}` }));
      enquiries
        .filter((e) => e.studentName.toLowerCase().includes(q) || e.enquiryNo.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((e) => out.push({ id: e.id, label: e.studentName, sub: `${e.enquiryNo} • ${e.stage}`, group: 'Enquiries', to: '/crm/enquiries' }));
      courses
        .filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((c) => out.push({ id: c.id, label: c.name, sub: `${c.code} • ${c.category}`, group: 'Courses', to: '/courses' }));
      batches
        .filter((b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((b) => out.push({ id: b.id, label: b.name, sub: `${b.code} • ${b.timingLabel}`, group: 'Batches', to: '/batches' }));
      tests
        .filter((t) => t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((t) => out.push({ id: t.id, label: t.name, sub: `${t.code} • ${t.status}`, group: 'Tests', to: '/exams/tests' }));
      items
        .filter((i) => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((i) => out.push({ id: i.id, label: i.name, sub: `Stock: ${i.stockQty}`, group: 'Inventory', to: '/inventory' }));
      tickets
        .filter((t) => t.subject.toLowerCase().includes(q) || t.ticketNo.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((t) => out.push({ id: t.id, label: t.subject, sub: `${t.ticketNo} • ${t.status}`, group: 'Support', to: '/support' }));
      setResults(out);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, query]);

  const iconFor = (g: string) => {
    switch (g) {
      case 'Students': return <Users className="h-4 w-4 text-[var(--primary)]" />;
      case 'Enquiries': return <UserPlus className="h-4 w-4 text-[#4338CA]" />;
      case 'Courses': return <BookOpen className="h-4 w-4 text-[#10B981]" />;
      case 'Batches': return <Layers className="h-4 w-4 text-[#D97706]" />;
      case 'Tests': return <Award className="h-4 w-4 text-[#F97360]" />;
      case 'Inventory': return <Package className="h-4 w-4 text-[#2563EB]" />;
      case 'Support': return <LifeBuoy className="h-4 w-4 text-[#DC2626]" />;
      default: return <FileText className="h-4 w-4 text-[var(--text-secondary)]" />;
    }
  };

  return (
    <Modal open={open} onOpenChange={setOpen} title="Global Search" description="Search students, enquiries, courses, batches, tests, inventory, and tickets (Ctrl + K)." size="md">
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type name, ID, phone, course, or batch code…"
          className="h-10 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg)] pl-9 pr-3 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
        />
      </div>
      <div className="max-h-80 space-y-1 overflow-y-auto">
        {results.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--text-secondary)]">No matching records found for “{query}”.</p>
        ) : (
          results.map((r) => (
            <button
              key={r.id}
              onClick={() => {
                navigate(r.to);
                setOpen(false);
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-[var(--bg)]"
            >
              {iconFor(r.group)}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-[var(--text-primary)]">{r.label}</div>
                <div className="truncate text-[11px] text-[var(--text-secondary)]">{r.sub}</div>
              </div>
              <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                {r.group}
              </span>
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}
