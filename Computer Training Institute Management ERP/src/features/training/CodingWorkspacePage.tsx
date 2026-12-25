import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { EditorState } from '@codemirror/state';
import { EditorView, basicSetup } from 'codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { sql } from '@codemirror/lang-sql';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import { json } from '@codemirror/lang-json';
import { Play, RotateCcw, Save, Send, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { generateId, nowISO, todayISO } from '@/utils/format';

function getLangExtension(lang: string) {
  switch (lang) {
    case 'html': return html();
    case 'css': return css();
    case 'javascript': return javascript();
    case 'python': return python();
    case 'sql': return sql();
    case 'java': return java();
    case 'c':
    case 'cpp': return cpp();
    case 'json': return json();
    default: return javascript();
  }
}

export function CodingWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? [];
  const exercise = exercises.find((e) => e.id === id) ?? exercises[0];
  const editorRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);

  const [code, setCode] = useState('');
  const [previewSrcDoc, setPreviewSrcDoc] = useState('');
  const isPreviewSupported = exercise?.language === 'html' || exercise?.language === 'css';

  useEffect(() => {
    if (!exercise) return;
    const draftKey = `poeage-code-draft-${exercise.id}`;
    const saved = localStorage.getItem(draftKey);
    const initial = saved ?? exercise.starterCode;
    setCode(initial);
    setPreviewSrcDoc(isPreviewSupported ? initial : '');
  }, [exercise?.id]);

  useEffect(() => {
    if (!editorRef.current || !exercise) return;
    if (viewRef.current) {
      viewRef.current.destroy();
    }
    const draftKey = `poeage-code-draft-${exercise.id}`;
    const initial = localStorage.getItem(draftKey) ?? exercise.starterCode;

    const state = EditorState.create({
      doc: initial,
      extensions: [
        basicSetup,
        oneDark,
        getLangExtension(exercise.language),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            setCode(update.state.doc.toString());
          }
        }),
      ],
    });
    const view = new EditorView({ state, parent: editorRef.current });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [exercise?.id]);

  const handleSaveDraft = () => {
    if (!exercise) return;
    localStorage.setItem(`poeage-code-draft-${exercise.id}`, code);
    toast.success('Code draft persisted locally.');
  };

  const handleReset = () => {
    if (!exercise) return;
    localStorage.removeItem(`poeage-code-draft-${exercise.id}`);
    setCode(exercise.starterCode);
    if (viewRef.current) {
      viewRef.current.dispatch({
        changes: { from: 0, to: viewRef.current.state.doc.length, insert: exercise.starterCode },
      });
    }
    if (isPreviewSupported) setPreviewSrcDoc(exercise.starterCode);
    toast.info('Starter code restored.');
  };

  const handlePreview = () => {
    if (!isPreviewSupported) return;
    setPreviewSrcDoc(code);
    toast.success('Sandboxed preview refreshed.');
  };

  const handleSubmit = async () => {
    if (!exercise) return;
    localStorage.setItem(`poeage-code-draft-${exercise.id}`, code);
    await db.exerciseSubmissions.put({
      id: generateId('SUB'),
      exerciseId: exercise.id,
      studentId: 'STU-0001',
      code,
      notes: 'Submitted from In-Browser Coding Workspace.',
      submittedDate: todayISO(),
      attemptNo: 1,
      status: 'Submitted',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      createdBy: 'Demo Student',
      updatedBy: 'Demo Student',
    });
    toast.success('Solution submitted for trainer rubric evaluation.');
  };

  if (!exercise) {
    return <div className="surface-card p-6 text-sm text-[var(--text-secondary)]">Loading coding workspace...</div>;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="In-Browser Coding Practice Workspace"
        subtitle={`${exercise.exerciseCode} — ${exercise.title}`}
        badge={isPreviewSupported ? 'SANDBOXED PREVIEW' : 'EDITOR & SUBMISSION MODE'}
        actions={
          <div className="flex flex-wrap gap-2">
            <select
              value={exercise.id}
              onChange={(e) => navigate(`/practicals/${e.target.value}/workspace`)}
              className="rounded-lg border bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium"
            >
              {exercises.slice(0, 20).map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.exerciseCode} ({ex.language.toUpperCase()})</option>
              ))}
            </select>
            <button onClick={handleReset} className="inline-flex items-center gap-1 rounded-lg border bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-elevated)]">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button onClick={handleSaveDraft} className="inline-flex items-center gap-1 rounded-lg border bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-elevated)]">
              <Save className="h-3.5 w-3.5" /> Save Draft
            </button>
            {isPreviewSupported && (
              <button onClick={handlePreview} className="inline-flex items-center gap-1 rounded-lg bg-cyan-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-cyan-800">
                <Play className="h-3.5 w-3.5" /> Refresh Preview
              </button>
            )}
            <button onClick={handleSubmit} className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800">
              <Send className="h-3.5 w-3.5" /> Submit Solution
            </button>
          </div>
        }
      />

      {/* Instructions bar */}
      <div className="surface-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="text-xs text-[var(--text-primary)]">
          <strong className="mr-1.5">Instructions:</strong>
          {exercise.instructions}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <StatusBadge status={exercise.difficulty} />
          <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">Max {exercise.maxMarks} marks</span>
        </div>
      </div>

      {/* Split Editor + Output */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="surface-card overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b bg-[#21252b] px-3 py-2 text-xs text-slate-300">
            <span className="font-mono">solution.{exercise.language}</span>
            <span className="text-[10px] uppercase tracking-wider text-sky-400">CodeMirror 6</span>
          </div>
          <div ref={editorRef} className="min-h-[380px] max-h-[540px] overflow-auto bg-[#282c34] text-sm" />
        </div>

        <div className="surface-card overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold">
            <span>{isPreviewSupported ? 'Isolated Sandboxed HTML/CSS Preview' : 'Submission Mode Notice'}</span>
            <span className="text-[10px] text-[var(--text-secondary)]">sandbox=""</span>
          </div>
          {isPreviewSupported ? (
            <iframe
              title="Sandboxed Student Preview"
              sandbox=""
              srcDoc={previewSrcDoc}
              className="h-[380px] w-full flex-1 bg-white"
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center space-y-3 min-h-[380px]">
              <ShieldAlert className="h-10 w-10 text-amber-500" />
              <h3 className="font-heading text-sm font-bold">
                {exercise.language.toUpperCase()} — Editor &amp; Submission Mode
              </h3>
              <p className="max-w-md text-xs text-[var(--text-secondary)] leading-relaxed">
                This frontend-only ERP does <strong>not</strong> execute {exercise.language.toUpperCase()} code or fabricate fake terminal output. Your source code is saved locally and submitted for genuine trainer rubric evaluation.
              </p>
              <div className="surface-elevated p-3 text-left text-xs w-full max-w-md">
                <p className="font-semibold mb-1">Expected Output Reference:</p>
                <p className="font-mono text-[11px] text-[var(--text-secondary)]">{exercise.expectedOutput}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
