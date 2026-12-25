import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { MathText } from '@/components/common/MathText';
import { generateId } from '@/utils';
import { logActivity } from '@/services/activity.service';
import type { Question, QuestionDifficulty, QuestionOption, QuestionType } from '@/types/models';

export const QuestionBuilderPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mathExpression, setMathExpression] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [chapter, setChapter] = useState('General');
  const [topic, setTopic] = useState('Core Concepts');
  const [type, setType] = useState<QuestionType>('single_mcq');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('Moderate');
  const [positiveMarks, setPositiveMarks] = useState(2);
  const [negativeMarks, setNegativeMarks] = useState(0.5);
  const [explanation, setExplanation] = useState('');
  const [numericalAnswer, setNumericalAnswer] = useState(0);
  const [trueFalseAnswer, setTrueFalseAnswer] = useState(true);
  const [options, setOptions] = useState<QuestionOption[]>([
    { id: 'opt_a', text: '', isCorrect: true },
    { id: 'opt_b', text: '', isCorrect: false },
    { id: 'opt_c', text: '', isCorrect: false },
    { id: 'opt_d', text: '', isCorrect: false },
  ]);
  const [status, setStatus] = useState<Question['status']>('Published');

  useEffect(() => {
    if (!id) return;
    db.questions.get(id).then((q) => {
      if (!q) return;
      setTitle(q.title);
      setContent(q.content);
      setMathExpression(q.mathExpression ?? '');
      setSubject(q.subject);
      setChapter(q.chapter);
      setTopic(q.topic);
      setType(q.type);
      setDifficulty(q.difficulty);
      setPositiveMarks(q.positiveMarks);
      setNegativeMarks(q.negativeMarks);
      setExplanation(q.explanation);
      setStatus(q.status);
      if (q.options?.length) setOptions(q.options);
      if (q.type === 'numerical') setNumericalAnswer(Number(q.correctAnswer) || 0);
      if (q.type === 'true_false') setTrueFalseAnswer(Boolean(q.correctAnswer));
    });
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast.error('Question statement is required.');
      return;
    }

    let correctAnswer: any = explanation;
    if (type === 'single_mcq') {
      const correct = options.find((o) => o.isCorrect) ?? options[0];
      correctAnswer = correct.id;
    } else if (type === 'multiple_mcq') {
      correctAnswer = options.filter((o) => o.isCorrect).map((o) => o.id);
    } else if (type === 'true_false' || type === 'yes_no') {
      correctAnswer = trueFalseAnswer;
    } else if (type === 'numerical') {
      correctAnswer = Number(numericalAnswer);
    }

    const now = new Date().toISOString();
    const qId = id ?? generateId('q');
    const record: Question = {
      id: qId,
      code: id ? `Q-${qId.slice(-4).toUpperCase()}` : `Q-${String(Date.now()).slice(-4)}`,
      title: title.trim() || content.slice(0, 48),
      content: content.trim(),
      mathExpression: mathExpression.trim() || undefined,
      institutionId: 'inst_1',
      subject,
      chapter,
      topic,
      type,
      difficulty,
      options: type === 'single_mcq' || type === 'multiple_mcq' ? options : [],
      correctAnswer,
      numericalTolerance: type === 'numerical' ? 0.01 : undefined,
      explanation: explanation.trim() || 'See official curriculum notes.',
      positiveMarks: Number(positiveMarks) || 2,
      negativeMarks: Number(negativeMarks) || 0,
      suggestedTimeSec: type === 'descriptive' ? 300 : 60,
      partialCredit: type === 'multiple_mcq',
      allowOptionShuffle: true,
      tags: [subject.toLowerCase(), topic.toLowerCase()],
      authorId: 'instr_1',
      version: 1,
      reviewStatus: status === 'Published' ? 'Approved' : 'Pending',
      status,
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
      updatedBy: 'admin',
    };

    await db.questions.put(record);
    await logActivity('Question Bank', id ? 'Updated Question' : 'Created Question', record.code, record.title);
    toast.success(`Question ${record.code} saved (${record.status}).`);
    navigate('/question-bank');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <Link to="/question-bank" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Question Bank
      </Link>
      <PageHeader
        title={id ? 'Edit Question' : 'Question Builder'}
        description="Author validated objective or descriptive questions with optional KaTeX equations."
      />

      <form onSubmit={handleSave} className="rounded-lg border bg-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium block mb-1">Question Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as QuestionType)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
              <option value="single_mcq">Single Correct MCQ</option>
              <option value="multiple_mcq">Multiple Correct MCQ</option>
              <option value="true_false">True or False</option>
              <option value="numerical">Numerical Answer</option>
              <option value="fill_blank">Fill in the Blank</option>
              <option value="short_answer">Short Answer</option>
              <option value="descriptive">Descriptive Answer</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
              <option value="Easy">Easy</option>
              <option value="Moderate">Moderate</option>
              <option value="Difficult">Difficult</option>
              <option value="Expert">Expert</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Publication Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as Question['status'])} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
              <option value="Draft">Draft</option>
              <option value="Under Review">Under Review</option>
              <option value="Published">Approved &amp; Published</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium block mb-1">Subject</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="h-9 w-full rounded-md border bg-background px-3 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Chapter</label>
            <input value={chapter} onChange={(e) => setChapter(e.target.value)} className="h-9 w-full rounded-md border bg-background px-3 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Topic</label>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} className="h-9 w-full rounded-md border bg-background px-3 text-sm" />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">Short Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brief identifier title..." className="h-9 w-full rounded-md border bg-background px-3 text-sm" />
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">Question Statement *</label>
          <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Enter the complete question statement..." className="w-full rounded-md border bg-background p-3 text-sm" required />
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">Optional Mathematical Expression (LaTeX / KaTeX)</label>
          <input value={mathExpression} onChange={(e) => setMathExpression(e.target.value)} placeholder="e.g., x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}" className="h-9 w-full rounded-md border bg-background px-3 text-xs font-mono" />
          {mathExpression && (
            <div className="mt-2 rounded-md border bg-muted/30 p-3">
              <MathText expression={mathExpression} displayMode />
            </div>
          )}
        </div>

        {/* Options editor */}
        {(type === 'single_mcq' || type === 'multiple_mcq') && (
          <div className="space-y-2 border-t pt-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold">Answer Options ({type === 'single_mcq' ? 'Select 1 correct' : 'Select all correct'})</label>
              <button
                type="button"
                onClick={() => setOptions((o) => [...o, { id: `opt_${Date.now()}`, text: '', isCorrect: false }])}
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <Plus className="h-3 w-3" /> Add Option
              </button>
            </div>
            {options.map((opt, idx) => (
              <div key={opt.id} className="flex items-center gap-2">
                <input
                  type={type === 'single_mcq' ? 'radio' : 'checkbox'}
                  name="correct_opt"
                  checked={!!opt.isCorrect}
                  onChange={() => {
                    if (type === 'single_mcq') {
                      setOptions((prev) => prev.map((p, i) => ({ ...p, isCorrect: i === idx })));
                    } else {
                      setOptions((prev) => prev.map((p, i) => (i === idx ? { ...p, isCorrect: !p.isCorrect } : p)));
                    }
                  }}
                />
                <input
                  value={opt.text}
                  onChange={(e) => setOptions((prev) => prev.map((p, i) => (i === idx ? { ...p, text: e.target.value } : p)))}
                  placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                  className="h-8 flex-1 rounded-md border bg-background px-2.5 text-sm"
                  required
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-muted-foreground hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {type === 'true_false' && (
          <div className="flex items-center gap-4 border-t pt-3 text-sm">
            <span className="text-xs font-semibold">Correct Answer:</span>
            <label className="flex items-center gap-1.5"><input type="radio" checked={trueFalseAnswer} onChange={() => setTrueFalseAnswer(true)} /> True</label>
            <label className="flex items-center gap-1.5"><input type="radio" checked={!trueFalseAnswer} onChange={() => setTrueFalseAnswer(false)} /> False</label>
          </div>
        )}

        {type === 'numerical' && (
          <div className="border-t pt-3">
            <label className="text-xs font-medium block mb-1">Expected Numerical Answer</label>
            <input type="number" step="any" value={numericalAnswer} onChange={(e) => setNumericalAnswer(Number(e.target.value))} className="h-9 w-48 rounded-md border bg-background px-3 text-sm font-mono" />
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t pt-3">
          <div>
            <label className="text-xs font-medium block mb-1">Positive Marks</label>
            <input type="number" step="0.5" min={0} value={positiveMarks} onChange={(e) => setPositiveMarks(Number(e.target.value))} className="h-9 w-full rounded-md border bg-background px-3 text-sm font-mono" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Negative Penalty</label>
            <input type="number" step="0.25" min={0} value={negativeMarks} onChange={(e) => setNegativeMarks(Number(e.target.value))} className="h-9 w-full rounded-md border bg-background px-3 text-sm font-mono" />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1">Answer Explanation / Evaluation Guidance</label>
          <textarea rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} className="w-full rounded-md border bg-background p-2.5 text-sm" />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t">
          <Link to="/question-bank" className="inline-flex h-9 items-center rounded-md border px-4 text-xs font-medium">Cancel</Link>
          <button type="submit" className="inline-flex h-9 items-center rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
            Save Question
          </button>
        </div>
      </form>
    </div>
  );
};
