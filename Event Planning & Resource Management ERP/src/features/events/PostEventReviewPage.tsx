import { useLiveQuery } from 'dexie-react-hooks';
import { Award, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { btnSecondary } from '@/components/ui/Modal';
import { generateBrandedPdf } from '@/utils/export';
import { formatDate } from '@/utils/format';

export function PostEventReviewPage() {
  const reviews = useLiveQuery(() => db.eventReviews.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];

  const exportReport = async (rev: (typeof reviews)[number]) => {
    const evt = events.find((e) => e.id === rev.eventId);
    await generateBrandedPdf({
      title: 'Event Completion & Review Report',
      subtitle: evt?.name || rev.eventId,
      refNumber: evt?.refNumber,
      metaPairs: [
        { label: 'Completion Date', value: formatDate(rev.completionDate) },
        { label: 'Actual Attendees', value: String(rev.actualAttendees) },
        { label: 'Overall Score', value: `${rev.overallScore} / 5` },
        { label: 'Schedule Score', value: `${rev.scheduleScore} / 5` },
      ],
      headers: ['Dimension', 'Score / Summary'],
      rows: [
        ['Resource Performance', `${rev.resourceScore} / 5`],
        ['Vendor Performance', `${rev.vendorScore} / 5`],
        ['Team Performance', `${rev.teamScore} / 5`],
        ['Client Feedback (Demo)', rev.clientFeedbackSummary],
        ['Major Issues', rev.majorIssues],
        ['Lessons Learned', rev.lessonsLearned],
        ['Recommendations', rev.recommendations],
      ],
      filename: `completion-report-${rev.eventId}.pdf`,
    });
    toast.success('Event Completion Report PDF downloaded');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Post-Event Review & Closure"
        description="Evaluate schedule, vendor, resource and team performance using fictional demonstration feedback."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {reviews.map((rev) => {
          const evt = events.find((e) => e.id === rev.eventId);
          return (
            <SectionCard
              key={rev.id}
              title={evt?.name || rev.eventId}
              subtitle={`Completed ${formatDate(rev.completionDate)} · ${rev.actualAttendees} actual attendees`}
              action={
                <button type="button" onClick={() => exportReport(rev)} className={btnSecondary}>
                  <FileDown className="h-3.5 w-3.5" /> Report PDF
                </button>
              }
            >
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <StatusBadge status={rev.status} />
                <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                  <Award className="h-3.5 w-3.5" /> Overall {rev.overallScore}/5
                </span>
              </div>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p><strong className="text-foreground">Feedback:</strong> {rev.clientFeedbackSummary}</p>
                <p><strong className="text-foreground">Lessons Learned:</strong> {rev.lessonsLearned}</p>
                <p><strong className="text-foreground">Recommendations:</strong> {rev.recommendations}</p>
              </div>
            </SectionCard>
          );
        })}
      </div>
    </div>
  );
}
