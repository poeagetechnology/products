import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, BookOpen, Compass, Search, User, Users, X } from 'lucide-react';
import { db } from '@/db/database';
import { ALL_NAV_ITEMS } from '@/config/navigation';
import { useAppStore } from '@/stores/useAppStore';

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const students = useLiveQuery(() => db.students.limit(80).toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.limit(60).toArray(), []) ?? [];
  const books = useLiveQuery(() => db.bookTitles.limit(40).toArray(), []) ?? [];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = ALL_NAV_ITEMS.filter((n) => !q || n.label.toLowerCase().includes(q) || n.groupLabel.toLowerCase().includes(q))
      .slice(0, 8)
      .map((n) => ({ id: n.to, title: n.label, sub: n.groupLabel, to: n.to, type: 'Page' as const }));

    if (!q) return pages;

    const stuHits = students
      .filter((s) => s.fullName.toLowerCase().includes(q) || s.admissionNo.toLowerCase().includes(q))
      .slice(0, 5)
      .map((s) => ({ id: s.id, title: s.fullName, sub: s.admissionNo, to: `/students/${s.id}`, type: 'Student' as const }));

    const empHits = employees
      .filter((e) => e.fullName.toLowerCase().includes(q) || e.employeeCode.toLowerCase().includes(q))
      .slice(0, 4)
      .map((e) => ({ id: e.id, title: e.fullName, sub: `${e.employeeCode} · ${e.employeeType}`, to: `/hr/employees`, type: 'Employee' as const }));

    const bookHits = books
      .filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
      .slice(0, 3)
      .map((b) => ({ id: b.id, title: b.title, sub: b.author, to: `/library/catalogue`, type: 'Book' as const }));

    return [...stuHits, ...empHits, ...bookHits, ...pages].slice(0, 14);
  }, [query, students, employees, books]);

  if (!commandPaletteOpen) return null;

  const iconFor = (t: string) => {
    if (t === 'Student') return <Users className="h-4 w-4 text-[#4338CA]" />;
    if (t === 'Employee') return <User className="h-4 w-4 text-[#059669]" />;
    if (t === 'Book') return <BookOpen className="h-4 w-4 text-[#D97706]" />;
    return <Compass className="h-4 w-4 text-[#64748B]" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#162033] border border-[#E2E8F0] dark:border-[#334155] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-4 border-b border-[#E2E8F0] dark:border-[#334155]">
          <Search className="h-4 w-4 text-[#94A3B8]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, students, employees, books... (Esc to close)"
            className="h-12 w-full bg-transparent px-3 text-sm outline-none text-[#172033] dark:text-[#F1F5F9]"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 text-[#94A3B8] hover:text-[#172033] dark:hover:text-white"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2 space-y-0.5">
          {results.length === 0 ? (
            <p className="text-center text-sm text-[#64748B] py-8">No matching records or pages.</p>
          ) : (
            results.map((r) => (
              <button
                key={`${r.type}-${r.id}`}
                type="button"
                onClick={() => {
                  navigate(r.to);
                  setCommandPaletteOpen(false);
                  setQuery('');
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-[#1E293B] text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {iconFor(r.type)}
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#172033] dark:text-[#F1F5F9] truncate">{r.title}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">{r.sub}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[#64748B]">
                    {r.type}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
