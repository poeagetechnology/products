import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { calculateNetDemand, splitInstallments } from '@/services/business';
import { formatINR, generateId, nowISO, rupeesToPaise, todayISO } from '@/utils/format';

export function NewAdmissionPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const enquiryId = params.get('enquiryId');

  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    dob: '2003-05-15',
    qualification: 'B.Sc CS',
    address: 'Salem, Tamil Nadu',
    branchId: 'BR-SLM',
    courseId: 'CRS-016',
    batchId: '',
    trainingMode: 'Practical Lab' as const,
    discountRupees: 0,
    installments: 2,
  });

  useEffect(() => {
    if (!enquiryId) return;
    const enq = enquiries.find((e) => e.id === enquiryId);
    if (enq) {
      setForm((f) => ({
        ...f,
        name: enq.studentName,
        mobile: enq.mobile,
        email: enq.email,
        qualification: enq.qualification,
        branchId: enq.branchId,
        courseId: enq.interestedCourseId,
      }));
    }
  }, [enquiryId, enquiries]);

  const selectedCourse = courses.find((c) => c.id === form.courseId);
  const compatibleBatches = batches.filter((b) => b.branchId === form.branchId && b.status !== 'Completed');
  const grossPaise = selectedCourse?.standardFeePaise ?? 0;
  const discountPaise = rupeesToPaise(form.discountRupees);
  const netPaise = calculateNetDemand(grossPaise, discountPaise, 0);
  const plan = splitInstallments(netPaise, form.installments);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.mobile.trim() || !selectedCourse) {
      toast.error('Please complete required student and course fields.');
      return;
    }
    const existingCount = await db.students.count();
    const br = branches.find((b) => b.id === form.branchId);
    const stuId = generateId('STU');
    const enrId = generateId('ENR');
    const chosenBatchId = form.batchId || compatibleBatches[0]?.id;
    const now = nowISO();
    const today = todayISO();

    await db.transaction('rw', [db.students, db.enrollments, db.batchMemberships, db.feeDemands, db.enquiries, db.activityLogs], async () => {
      await db.students.put({
        id: stuId,
        studentId: `POEAGE-26-${br?.code ?? 'SLM'}-${String(existingCount + 1).padStart(4, '0')}`,
        admissionNo: `ADM-26-${String(existingCount + 1).padStart(4, '0')}`,
        admissionDate: today,
        name: form.name.trim(),
        dob: form.dob,
        email: form.email.trim() || 'student@demo.example',
        mobile: form.mobile.trim(),
        address: form.address,
        district: br?.city ?? 'Salem',
        state: 'Tamil Nadu',
        qualification: form.qualification,
        occupation: 'Student',
        branchId: form.branchId,
        existingSkills: [],
        enquiryId: enquiryId ?? undefined,
        academicStatus: 'Active',
        careerStatus: 'Not Registered',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });

      await db.enrollments.put({
        id: enrId,
        studentId: stuId,
        courseId: selectedCourse.id,
        courseVersion: selectedCourse.version,
        branchId: form.branchId,
        batchId: chosenBatchId,
        trainingMode: form.trainingMode,
        startDate: today,
        expectedEndDate: today,
        grossFeePaise: grossPaise,
        discountPaise,
        scholarshipPaise: 0,
        netFeePaise: netPaise,
        theoryProgressPct: 0,
        practicalHoursVerified: 0,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });

      if (chosenBatchId) {
        await db.batchMemberships.put({
          id: generateId('BM'),
          batchId: chosenBatchId,
          enrollmentId: enrId,
          studentId: stuId,
          joinedDate: today,
          status: 'Active',
          createdAt: now,
          updatedAt: now,
          createdBy: 'Demo Admin',
          updatedBy: 'Demo Admin',
        });
      }

      for (let i = 0; i < plan.length; i++) {
        await db.feeDemands.put({
          id: generateId('DEM'),
          demandNo: `INV-26-${Date.now().toString().slice(-5)}${i + 1}`,
          studentId: stuId,
          enrollmentId: enrId,
          branchId: form.branchId,
          category: 'Course Tuition Fee',
          description: `${selectedCourse.name} — Installment ${i + 1} of ${plan.length}`,
          dueDate: today,
          grossAmountPaise: Math.round(grossPaise / plan.length),
          discountPaise: Math.round(discountPaise / plan.length),
          scholarshipPaise: 0,
          netAmountPaise: plan[i],
          paidAmountPaise: 0,
          balancePaise: plan[i],
          status: i === 0 ? 'Due' : 'Upcoming',
          createdAt: now,
          updatedAt: now,
          createdBy: 'Demo Admin',
          updatedBy: 'Demo Admin',
        });
      }

      if (enquiryId) {
        await db.enquiries.update(enquiryId, {
          status: 'Admission Confirmed',
          linkedStudentId: stuId,
          updatedAt: now,
        });
      }

      await db.activityLogs.put({
        id: generateId('LOG'),
        timestamp: now,
        user: 'Aravindhan Sundaram',
        role: 'Super Administrator',
        branchId: form.branchId,
        module: 'Admissions',
        action: 'Admission Confirmed',
        recordRef: stuId,
        description: `Admitted ${form.name} into ${selectedCourse.name} with ${plan.length} fee installment(s).`,
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });
    });

    toast.success(`Admission confirmed for ${form.name}! Linked enrollment & fee demands generated.`);
    navigate(`/students/${stuId}`);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="New Student Admission"
        subtitle="Atomically creates student profile, course enrollment, batch membership, installment demands, and updates CRM conversion."
        badge={enquiryId ? `Linked Enquiry: ${enquiryId}` : 'Direct Admission'}
      />

      <form onSubmit={handleSubmit} className="surface-card p-5 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Student Full Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Mobile Number *</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Date of Birth</label>
            <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Branch</label>
            <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value, batchId: '' })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Course</label>
            <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name} ({formatINR(c.standardFeePaise)})</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Batch Allocation</label>
            <select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              <option value="">Auto-select first available branch batch</option>
              {compatibleBatches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name} ({b.batchType})</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Approved Discount (₹)</label>
            <input type="number" min={0} value={form.discountRupees} onChange={(e) => setForm({ ...form, discountRupees: Number(e.target.value) })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Installments</label>
            <select value={form.installments} onChange={(e) => setForm({ ...form, installments: Number(e.target.value) })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              <option value={1}>1 — Full One-Time Payment</option>
              <option value={2}>2 — Two Installments</option>
              <option value={3}>3 — Three Installments</option>
              <option value={4}>4 — Four Installments</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Qualification</label>
            <input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
        </div>

        {/* Fee Preview Summary */}
        <div className="surface-elevated p-4 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Standard Course Fee</span>
            <span className="font-mono-num font-medium">{formatINR(grossPaise, true)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Approved Discount</span>
            <span className="font-mono-num text-emerald-600">- {formatINR(discountPaise, true)}</span>
          </div>
          <div className="flex justify-between border-t pt-2 text-sm font-bold">
            <span>Net Collectible Demand</span>
            <span className="font-mono-num text-blue-700 dark:text-sky-300">{formatINR(netPaise, true)}</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {plan.map((amt, i) => (
              <span key={i} className="rounded bg-[var(--bg-surface)] border px-2 py-1 font-mono-num text-[11px]">
                Inst {i + 1}: {formatINR(amt, true)}
              </span>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => navigate('/students')} className="rounded-lg border px-4 py-2 text-xs font-medium">Cancel</button>
          <button type="submit" className="rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800">
            Confirm Admission & Generate Demands
          </button>
        </div>
      </form>
    </div>
  );
}
