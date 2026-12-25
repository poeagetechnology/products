import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, BookOpen, Monitor, Receipt, FolderKanban, GraduationCap, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  to: string;
}

export function GlobalSearch() {
  const { searchOpen, setSearchOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    let active = true;
    (async () => {
      const [students, courses, computers, enquiries, projects, certs] = await Promise.all([
        db.students.toArray(),
        db.courses.toArray(),
        db.computers.toArray(),
        db.enquiries.toArray(),
        db.projects.toArray(),
        db.certificates.toArray(),
      ]);
      if (!active) return;
      const out: SearchResult[] = [];
      students
        .filter((s) => s.name.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((s) =>
          out.push({ id: s.id, group: 'Students', title: s.name, subtitle: `${s.studentId} • ${s.academicStatus}`, to: `/students/${s.id}` })
        );
      courses
        .filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((c) =>
          out.push({ id: c.id, group: 'Courses', title: c.name, subtitle: `${c.code} • ${c.category}`, to: '/courses' })
        );
      computers
        .filter((c) => c.code.toLowerCase().includes(q) || c.assetId.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((c) =>
          out.push({ id: c.id, group: 'Computers', title: c.code, subtitle: `${c.processor} • ${c.status}`, to: `/labs/${c.labId}/workstations` })
        );
      enquiries
        .filter((e) => e.studentName.toLowerCase().includes(q) || e.enquiryNo.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((e) =>
          out.push({ id: e.id, group: 'Enquiries', title: e.studentName, subtitle: `${e.enquiryNo} • ${e.status}`, to: '/crm/enquiries' })
        );
      projects
        .filter((p) => p.title.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((p) =>
          out.push({ id: p.id, group: 'Projects', title: p.title, subtitle: `${p.projectCode} • ${p.status}`, to: '/projects' })
        );
      certs
        .filter((c) => c.certificateNo.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((c) =>
          out.push({ id: c.id, group: 'Certificates', title: c.certificateNo, subtitle: `${c.type} • ${c.status}`, to: '/certificates' })
        );
      setResults(out);
    })();
    return () => {
      active = false;
    };
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  const iconFor = (g: string) => {
    if (g === 'Students') return Users;
    if (g === 'Courses') return BookOpen;
    if (g === 'Computers') return Monitor;
    if (g === 'Projects') return FolderKanban;
    if (g === 'Certificates') return GraduationCap;
    return Receipt;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]" onClick={() => setSearchOpen(false)} />
      <div className="surface-card relative z-10 w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students, courses, enquiries, computers, certificates..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <button
            onClick={() => setSearchOpen(false)}
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim().length < 2 ? (
            <p className="px-3 py-8 text-center text-xs text-[var(--text-secondary)]">
              Type at least 2 characters to search across local IndexedDB records.
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-[var(--text-secondary)]">
              No matching records found for “{query}”.
            </p>
          ) : (
            results.map((r) => {
              const Icon = iconFor(r.group);
              return (
                <button
                  key={`${r.group}-${r.id}`}
                  onClick={() => {
                    navigate(r.to);
                    setSearchOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-elevated)]"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">{r.title}</p>
                    <p className="truncate text-xs text-[var(--text-secondary)]">{r.subtitle}</p>
                  </div>
                  <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                    {r.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
