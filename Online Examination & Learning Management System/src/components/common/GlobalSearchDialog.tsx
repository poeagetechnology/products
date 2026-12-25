import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FileSpreadsheet, GraduationCap, HelpCircle, Search, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';

interface SearchResultItem {
  id: string;
  label: string;
  meta: string;
  group: string;
  path: string;
}

export const GlobalSearchDialog: React.FC = () => {
  const { globalSearchOpen, setGlobalSearchOpen, activeRole } = useAppStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(!globalSearchOpen);
      } else if (e.key === 'Escape' && globalSearchOpen) {
        setGlobalSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [globalSearchOpen, setGlobalSearchOpen]);

  useEffect(() => {
    if (!globalSearchOpen) {
      setQuery('');
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const [courses, learners, exams, questions] = await Promise.all([
        db.courses.limit(60).toArray(),
        activeRole === 'learner' ? Promise.resolve([]) : db.learners.limit(80).toArray(),
        db.examinations.limit(60).toArray(),
        activeRole === 'learner' ? Promise.resolve([]) : db.questions.limit(80).toArray(),
      ]);

      const found: SearchResultItem[] = [];
      courses
        .filter((c) => c.title.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((c) => found.push({ id: c.id, label: c.title, meta: c.code, group: 'Courses', path: `/courses/${c.id}` }));
      learners
        .filter((l) => l.name.toLowerCase().includes(q) || l.learnerCode.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((l) => found.push({ id: l.id, label: l.name, meta: l.learnerCode, group: 'Learners', path: `/learners/${l.id}` }));
      exams
        .filter((e) => e.title.toLowerCase().includes(q) || e.code.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((e) => found.push({ id: e.id, label: e.title, meta: e.code, group: 'Examinations', path: `/examinations/${e.id}` }));
      questions
        .filter((qs) => qs.title.toLowerCase().includes(q) || qs.topic.toLowerCase().includes(q) || qs.code.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((qs) => found.push({ id: qs.id, label: qs.title, meta: `${qs.code} • ${qs.subject}`, group: 'Questions', path: `/question-bank/${qs.id}/edit` }));

      if (!cancelled) setResults(found);
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, globalSearchOpen, activeRole]);

  if (!globalSearchOpen) return null;

  const iconFor = (group: string) => {
    if (group === 'Courses') return <BookOpen className="h-4 w-4 text-primary" />;
    if (group === 'Learners') return <GraduationCap className="h-4 w-4 text-emerald-600" />;
    if (group === 'Examinations') return <FileSpreadsheet className="h-4 w-4 text-blue-600" />;
    return <HelpCircle className="h-4 w-4 text-amber-600" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-20 p-4 backdrop-blur-xs"
      onClick={() => setGlobalSearchOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-xl border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center border-b px-3.5 py-2.5 gap-2">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses, learners, examinations, questions..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => setGlobalSearchOpen(false)}
            className="rounded-md p-1 hover:bg-muted"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {!query.trim() ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              Type a keyword to search across Poeage LearnExam360 records. Press Esc to close.
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              No matching records found for “{query}”.
            </p>
          ) : (
            <div className="space-y-1">
              {results.map((item) => (
                <button
                  key={`${item.group}_${item.id}`}
                  type="button"
                  onClick={() => {
                    navigate(item.path);
                    setGlobalSearchOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-muted transition-colors"
                >
                  {iconFor(item.group)}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground font-mono">{item.group} • {item.meta}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
