import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Papa from 'papaparse';
import { toast } from 'sonner';
import { ArrowLeft, Download, Upload } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { downloadBlob, generateId } from '@/utils';
import type { Question } from '@/types/models';

export const QuestionImportPage: React.FC = () => {
  const navigate = useNavigate();
  const [parsed, setParsed] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const downloadTemplate = () => {
    const csv = `Question Text,Option A,Option B,Option C,Option D,Correct Option,Subject,Topic,Difficulty,Marks,Negative Marks,Explanation
"Which language runs natively in browsers?","Python","JavaScript","C++","Java","B","Computer Science","Web Basics","Easy","2","0.5","JavaScript is natively executed by browser engines."`;
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'poeage-questions-template.csv');
  };

  const handleFile = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const errs: string[] = [];
        const valid: any[] = [];
        (res.data as any[]).forEach((row, idx) => {
          if (!row['Question Text'] || !row['Option A'] || !row['Option B']) {
            errs.push(`Row ${idx + 2}: Missing question text or minimum options.`);
          } else {
            valid.push(row);
          }
        });
        setParsed(valid);
        setErrors(errs);
      },
    });
  };

  const confirmImport = async () => {
    if (parsed.length === 0) return;
    const now = new Date().toISOString();
    const toInsert: Question[] = parsed.map((r, i) => {
      const qId = generateId('qimp');
      const opts = [r['Option A'], r['Option B'], r['Option C'], r['Option D']]
        .filter(Boolean)
        .map((t: string, oi: number) => ({
          id: `${qId}_o_${oi}`,
          text: String(t),
          isCorrect: String(r['Correct Option'] || 'A').trim().toUpperCase() === String.fromCharCode(65 + oi),
        }));
      return {
        id: qId,
        code: `Q-IMP-${String(i + 1).padStart(3, '0')}`,
        title: String(r['Question Text']).slice(0, 50),
        content: String(r['Question Text']),
        institutionId: 'inst_1',
        subject: r['Subject'] || 'General',
        chapter: 'Imported',
        topic: r['Topic'] || 'General',
        type: 'single_mcq',
        difficulty: r['Difficulty'] || 'Moderate',
        options: opts,
        correctAnswer: (opts.find((o) => o.isCorrect) ?? opts[0]).id,
        explanation: r['Explanation'] || 'Imported via CSV.',
        positiveMarks: Number(r['Marks']) || 2,
        negativeMarks: Number(r['Negative Marks']) || 0,
        suggestedTimeSec: 60,
        allowOptionShuffle: true,
        tags: ['imported'],
        authorId: 'admin',
        version: 1,
        reviewStatus: 'Pending',
        status: 'Under Review',
        createdAt: now,
        updatedAt: now,
        createdBy: 'admin',
        updatedBy: 'admin',
      };
    });
    await db.questions.bulkPut(toInsert);
    toast.success(`Imported ${toInsert.length} questions into Under Review status.`);
    navigate('/question-bank');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <Link to="/question-bank" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Question Bank
      </Link>
      <PageHeader
        title="Bulk Question Import (CSV)"
        description="Imported questions default to Under Review status to protect published exams."
        actions={
          <button onClick={downloadTemplate} className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted">
            <Download className="h-3.5 w-3.5" /> Download Template
          </button>
        }
      />

      <div className="rounded-lg border border-dashed bg-card p-8 text-center space-y-3">
        <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
        <p className="text-sm font-medium">Select a CSV file matching the Poeage Question Bank template</p>
        <input
          type="file"
          accept=".csv"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="text-xs mx-auto block"
        />
      </div>

      {errors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 space-y-1">
          {errors.map((err, i) => <p key={i}>{err}</p>)}
        </div>
      )}

      {parsed.length > 0 && (
        <div className="rounded-lg border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Preview ({parsed.length} valid questions)</p>
            <button onClick={confirmImport} className="h-8 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground">
              Confirm Import
            </button>
          </div>
          <div className="max-h-60 overflow-y-auto divide-y text-xs">
            {parsed.map((r, i) => (
              <div key={i} className="py-2">
                <p className="font-medium">{r['Question Text']}</p>
                <p className="text-muted-foreground">{r['Subject']} • {r['Topic']} • Answer: {r['Correct Option']}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
