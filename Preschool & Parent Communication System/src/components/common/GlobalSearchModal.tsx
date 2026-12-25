import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, Baby, Users, School, FileText, X } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { activeRole, activeParentChildId } = useAppStore();

  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const guardians = useLiveQuery(() => db.guardians.toArray(), []) ?? [];
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const announcements = useLiveQuery(() => db.announcements.toArray(), []) ?? [];

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const isParent = activeRole === 'parent' || activeRole === 'authorized_guardian' || activeRole === 'authorized_pickup';

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { children: [], guardians: [], classrooms: [], staff: [], enquiries: [], announcements: [] };

    const scopedChildren = isParent ? children.filter((c) => c.id === activeParentChildId) : children;

    return {
      children: scopedChildren
        .filter((c) => c.displayName.toLowerCase().includes(q) || c.childCode.toLowerCase().includes(q))
        .slice(0, 5),
      guardians: isParent
        ? []
        : guardians.filter((g) => g.name.toLowerCase().includes(q) || g.guardianCode.toLowerCase().includes(q)).slice(0, 4),
      classrooms: classrooms.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)).slice(0, 4),
      staff: isParent ? [] : staff.filter((s) => s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q)).slice(0, 4),
      enquiries: isParent
        ? []
        : enquiries.filter((e) => e.parentName.toLowerCase().includes(q) || e.childDisplayName.toLowerCase().includes(q)).slice(0, 4),
      announcements: announcements.filter((a) => a.title.toLowerCase().includes(q)).slice(0, 4),
    };
  }, [query, children, guardians, classrooms, staff, enquiries, announcements, isParent, activeParentChildId]);

  if (!open) return null;

  const go = (to: string) => {
    navigate(to);
    onClose();
  };

  const hasAny =
    results.children.length +
      results.guardians.length +
      results.classrooms.length +
      results.staff.length +
      results.enquiries.length +
      results.announcements.length >
    0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/50 backdrop-blur-[1px]" onClick={onClose}>
      <div className="bg-card border rounded-xl shadow-2xl w-full max-w-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-3 border-b">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search children, classrooms, guardians, enquiries..."
            className="flex-1 bg-transparent text-sm focus:outline-none text-foreground"
          />
          <button onClick={onClose} className="p-1 rounded hover:bg-muted text-muted-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2 space-y-2">
          {!query.trim() && (
            <p className="text-xs text-muted-foreground text-center py-8">
              Type to search permitted records (safeguarding & private wellness notes are excluded from global search).
            </p>
          )}
          {query.trim() && !hasAny && (
            <p className="text-xs text-muted-foreground text-center py-8">No matching records for "{query}".</p>
          )}
          {results.children.length > 0 && (
            <div>
              <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">Children</p>
              {results.children.map((c) => (
                <button key={c.id} onClick={() => go(`/children/${c.id}`)} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-muted text-left text-sm">
                  <Baby className="w-4 h-4 text-primary" />
                  <span className="font-medium">{c.displayName}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{c.childCode}</span>
                </button>
              ))}
            </div>
          )}
          {results.classrooms.length > 0 && (
            <div>
              <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">Classrooms</p>
              {results.classrooms.map((c) => (
                <button key={c.id} onClick={() => go('/classrooms')} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-muted text-left text-sm">
                  <School className="w-4 h-4 text-secondary" />
                  <span className="font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{c.code}</span>
                </button>
              ))}
            </div>
          )}
          {results.guardians.length > 0 && (
            <div>
              <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">Guardians</p>
              {results.guardians.map((g) => (
                <button key={g.id} onClick={() => go('/guardians')} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-muted text-left text-sm">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="font-medium">{g.name}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{g.relationship}</span>
                </button>
              ))}
            </div>
          )}
          {results.enquiries.length > 0 && (
            <div>
              <p className="px-2 py-1 text-[11px] font-semibold uppercase text-muted-foreground">Enquiries</p>
              {results.enquiries.map((e) => (
                <button key={e.id} onClick={() => go('/admissions/enquiries')} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-muted text-left text-sm">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <span className="font-medium">{e.parentName} — {e.childDisplayName}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{e.enquiryCode}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
