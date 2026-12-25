import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import type { FeedbackTicket } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const FeedbackPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [category, setCategory] = useState<FeedbackTicket['category']>('Reception');
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');

  const tickets = useLiveQuery(() => db.feedbackTickets.toArray(), [], []);
  if (!tickets) return <LoadingSkeleton rows={4} />;

  const rows = tickets
    .filter((t) => selectedBranchId === 'all' || t.branchId === selectedBranchId)
    .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate));

  const avgRating =
    rows.length > 0
      ? (rows.reduce((s, t) => s + t.rating, 0) / rows.length).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-4">
      <PageHeader
        title="Patient Feedback & Help Desk (Demo)"
        description={`Fictional service feedback tickets (not verified customer testimonials). Average Rating: ${avgRating} / 5.0.`}
        actions={
          can('feedback', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Demo Feedback
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Ticket ID</th><th className="py-2 text-left">Patient Ref</th><th className="py-2 text-left">Category</th><th className="py-2 text-left">Date</th><th className="py-2 text-right">Rating</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Action</th></tr></thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 font-mono">{t.referenceNumber}</td>
                  <td className="py-2 font-medium">{t.patientReferenceName}</td>
                  <td className="py-2">{t.category}</td>
                  <td className="py-2">{t.submittedDate}</td>
                  <td className="py-2 text-right">{t.rating} / 5</td>
                  <td className="py-2"><StatusBadge status={t.status} /></td>
                  <td className="py-2">
                    {t.status !== 'Resolved' && can('feedback', 'edit') && (
                      <Button size="sm" variant="outline" onClick={() => db.feedbackTickets.update(t.id, { status: 'Resolved' })}>
                        Resolve
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Create Demo Feedback Ticket</DialogTitle></DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const now = new Date().toISOString();
              const ref = await generateNextReference('feedback');
              await db.feedbackTickets.add({
                id: crypto.randomUUID(),
                referenceNumber: ref,
                patientReferenceName: patientName || 'Fictional Visitor',
                category,
                submittedDate: now.slice(0, 10),
                rating,
                comments,
                branchId: effectiveBranchId,
                status: 'Open',
                createdAt: now,
                updatedAt: now,
                createdBy: actor.name,
                updatedBy: actor.name,
                archivedAt: null,
                revision: 1,
              });
              toast.success(`Created ticket ${ref}`);
              setNewOpen(false);
            }}
            className="space-y-3"
          >
            <div><Label required>Fictional Patient / Visitor Name</Label><Input value={patientName} onChange={(e) => setPatientName(e.target.value)} required /></div>
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as FeedbackTicket['category'])}>
                {['Reception', 'Waiting Time', 'Billing', 'Pharmacy', 'Ward Experience', 'Facilities', 'Staff Communication', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div><Label>Rating (1-5)</Label><Input type="number" min={1} max={5} value={rating} onChange={(e) => setRating(Number(e.target.value))} /></div>
            <div><Label required>Comments</Label><Textarea value={comments} onChange={(e) => setComments(e.target.value)} required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Submit</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
