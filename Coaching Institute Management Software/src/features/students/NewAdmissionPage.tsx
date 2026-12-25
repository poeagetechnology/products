import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { PageHeader } from '@/components/common/PageHeader';
import { Button, Field, inputCls, selectCls, textareaCls } from '@/components/common/Button';
import { calculateNetFeeDemand, canEnrolInBatch, validateDiscount } from '@/services/business.service';
import { logActivity, pushNotification } from '@/services/activity.service';
import { formatINR, rupeesToPaise } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';

export function NewAdmissionPage() {
  const [params] = useSearchParams();
  const enquiryId = params.get('enquiryId');
  const navigate = useNavigate();

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const packages = useLiveQuery(() => db.coursePackages.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const enrolments = useLiveQuery(() => db.enrolments.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const linkedEnquiry = useLiveQuery(() => (enquiryId ? db.enquiries.get(enquiryId) : undefined), [enquiryId]);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    dob: '2006-05-15',
    guardianName: '',
    guardianPhone: '',
    address: '',
    branchId: 'br-salem',
    courseId: '',
    packageId: '',
    batchId: '',
    discountRupees: '0',
    initialPaymentRupees: '0',
    paymentMethod: 'UPI' as 'Cash' | 'UPI' | 'Bank transfer' | 'Card reference',
    notes: '',
  });

  useEffect(() => {
    if (linkedEnquiry) {
      setForm((f) => ({
        ...f,
        name: linkedEnquiry.studentName,
        phone: linkedEnquiry.phone,
        email: linkedEnquiry.email,
        guardianName: linkedEnquiry.guardianName,
        guardianPhone: linkedEnquiry.guardianPhone,
        branchId: linkedEnquiry.branchId,
        courseId: linkedEnquiry.courseId,
      }));
    }
  }, [linkedEnquiry]);

  const coursePackages = packages.filter((p) => p.courseId === form.courseId);
  const availableBatches = batches.filter((b) => b.courseId === form.courseId && b.branchId === form.branchId);
  const selectedPkg = packages.find((p) => p.id === form.packageId) ?? coursePackages[0];
  const selectedBatch = batches.find((b) => b.id === form.batchId);
  const batchEnrolledCount = selectedBatch
    ? enrolments.filter((e) => e.batchId === selectedBatch.id && e.status === 'Active').length
    : 0;

  const grossPaise = selectedPkg?.baseFeePaise ?? 0;
  const discountPaise = rupeesToPaise(form.discountRupees);
  const netPaise = calculateNetFeeDemand(grossPaise, discountPaise, 0);
  const initialPayPaise = Math.min(netPaise, rupeesToPaise(form.initialPaymentRupees));

  const handleConfirm = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.courseId || !form.batchId) {
      toast.error('Please fill student name, phone, course, and batch.');
      return;
    }
    const batch = batches.find((b) => b.id === form.batchId)!;
    const capCheck = canEnrolInBatch(batch, batchEnrolledCount);
    if (!capCheck.allowed) {
      toast.error(capCheck.reason);
      return;
    }
    const discCheck = validateDiscount(grossPaise, 'Fixed', discountPaise);
    if (!discCheck.valid) {
      toast.error(discCheck.error);
      return;
    }

    const now = new Date().toISOString();
    const stuId = makeId('stu');
    const studentNo = makeCode('Poeage', students.length + 1);
    const enrId = makeId('enr');
    const demId = makeId('dem');

    await db.transaction('rw', [db.students, db.enrolments, db.feeDemands, db.payments, db.enquiries], async () => {
      await db.students.put({
        id: stuId,
        createdAt: now,
        updatedAt: now,
        createdBy: 'demo-admin',
        updatedBy: 'demo-admin',
        studentNo,
        name: form.name.trim(),
        dob: form.dob,
        email: form.email.trim() || `${studentNo.toLowerCase()}@poeageaspire.demo`,
        phone: form.phone.trim(),
        address: form.address.trim() || 'Salem, Tamil Nadu',
        district: branches.find((b) => b.id === form.branchId)?.district ?? 'Salem',
        state: 'Tamil Nadu',
        postalCode: '636004',
        guardianName: form.guardianName.trim() || 'Parent / Guardian',
        guardianPhone: form.guardianPhone.trim() || form.phone.trim(),
        guardianRelation: 'Parent',
        educationLevel: 'HSC / Degree',
        currentInstitution: '',
        targetExam: courses.find((c) => c.id === form.courseId)?.targetExam ?? '',
        branchId: form.branchId,
        admissionDate: BRAND.demoReferenceDate,
        enquiryId: enquiryId ?? undefined,
        assignedCounsellor: linkedEnquiry?.assignedCounsellor ?? 'Priya Venkatesh',
        status: 'Active',
        notes: form.notes,
      });

      await db.enrolments.put({
        id: enrId,
        createdAt: now,
        updatedAt: now,
        createdBy: 'demo-admin',
        updatedBy: 'demo-admin',
        enrolmentNo: makeCode('ENR', enrolments.length + 1),
        studentId: stuId,
        courseId: form.courseId,
        packageId: selectedPkg?.id ?? '',
        branchId: form.branchId,
        batchId: form.batchId,
        learningMode: batch.learningMode,
        startDate: BRAND.demoReferenceDate,
        expectedEndDate: batch.endDate,
        grossFeePaise: grossPaise,
        discountPaise,
        scholarshipPaise: 0,
        netFeePaise: netPaise,
        courseVersion: 1,
        status: 'Active',
      });

      await db.feeDemands.put({
        id: demId,
        createdAt: now,
        updatedAt: now,
        createdBy: 'demo-admin',
        updatedBy: 'demo-admin',
        invoiceNo: makeCode('INV', Date.now() % 9999),
        studentId: stuId,
        enrolmentId: enrId,
        branchId: form.branchId,
        courseId: form.courseId,
        category: 'Course tuition fee',
        grossAmountPaise: grossPaise,
        discountPaise,
        scholarshipPaise: 0,
        netAmountPaise: netPaise,
        paidAmountPaise: initialPayPaise,
        refundedAmountPaise: 0,
        dueDate: BRAND.demoReferenceDate,
        description: `${selectedPkg?.name ?? 'Course'} fee demand`,
        status: initialPayPaise >= netPaise ? 'Paid' : initialPayPaise > 0 ? 'Partially Paid' : 'Due',
      });

      if (initialPayPaise > 0) {
        await db.payments.put({
          id: makeId('pay'),
          createdAt: now,
          updatedAt: now,
          createdBy: 'demo-admin',
          updatedBy: 'demo-admin',
          receiptNo: makeCode('RCP', Date.now() % 9999),
          studentId: stuId,
          feeDemandId: demId,
          branchId: form.branchId,
          amountPaise: initialPayPaise,
          paymentDate: BRAND.demoReferenceDate,
          method: form.paymentMethod,
          transactionRef: `ADM-${Date.now().toString().slice(-6)}`,
          collectedBy: 'Demo Admin',
          remarks: 'Initial admission payment',
          reversed: false,
        });
      }

      if (enquiryId) {
        await db.enquiries.update(enquiryId, {
          stage: 'Admission Confirmed',
          status: 'Converted',
          convertedStudentId: stuId,
          updatedAt: now,
        });
      }
    });

    await logActivity({
      module: 'Admissions',
      action: 'Confirmed Admission',
      relatedRecord: studentNo,
      description: `Admitted ${form.name} into ${batch.name}. Fee demand generated: ${formatINR(netPaise)}.`,
      branchId: form.branchId,
    });
    await pushNotification({
      title: 'New Admission Confirmed',
      message: `${form.name} (${studentNo}) enrolled in ${batch.code}.`,
      category: 'Admission',
      link: `/students/${stuId}`,
      branchId: form.branchId,
    });
    toast.success(`Admission confirmed! Student ID: ${studentNo}`);
    navigate(`/students/${stuId}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Student Admission"
        description={linkedEnquiry ? `Converting enquiry ${linkedEnquiry.enquiryNo} into a confirmed student enrolment.` : 'Register student, validate batch capacity, and generate fee demand in one transaction.'}
        actions={<Button variant="outline" size="sm" onClick={() => navigate(-1)}><ArrowLeft className="h-3.5 w-3.5" />Back</Button>}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-surface space-y-4 p-5 lg:col-span-2">
          <h2 className="font-display text-sm font-bold">Student & Guardian Details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Student Full Name" required><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Mobile Number" required><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Email"><input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Date of Birth"><input type="date" className={inputCls} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></Field>
            <Field label="Guardian Name"><input className={inputCls} value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></Field>
            <Field label="Guardian Phone"><input className={inputCls} value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} /></Field>
          </div>

          <h2 className="pt-2 font-display text-sm font-bold">Course, Package & Batch</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Branch" required>
              <select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value, batchId: '' })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Course" required>
              <select className={selectCls} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value, packageId: '', batchId: '' })}>
                <option value="">Select course…</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Package">
              <select className={selectCls} value={form.packageId || (coursePackages[0]?.id ?? '')} onChange={(e) => setForm({ ...form, packageId: e.target.value })}>
                {coursePackages.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.baseFeePaise)})</option>)}
              </select>
            </Field>
            <Field label="Available Batch" required>
              <select className={selectCls} value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
                <option value="">Select batch…</option>
                {availableBatches.map((b) => {
                  const occ = enrolments.filter((e) => e.batchId === b.id && e.status === 'Active').length;
                  return <option key={b.id} value={b.id}>{b.code} – {b.category} ({occ}/{b.maxCapacity} seats)</option>;
                })}
              </select>
            </Field>
            <Field label="Approved Discount (₹)"><input type="number" min="0" className={inputCls} value={form.discountRupees} onChange={(e) => setForm({ ...form, discountRupees: e.target.value })} /></Field>
            <Field label="Initial Payment (₹)"><input type="number" min="0" className={inputCls} value={form.initialPaymentRupees} onChange={(e) => setForm({ ...form, initialPaymentRupees: e.target.value })} /></Field>
          </div>
          <Field label="Admission Notes"><textarea rows={2} className={textareaCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </div>

        <div className="card-surface h-fit space-y-3 p-5">
          <h2 className="font-display text-sm font-bold">Fee Summary</h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Package Fee</span><span className="font-num font-semibold">{formatINR(grossPaise)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Discount</span><span className="font-num text-emerald-600">- {formatINR(discountPaise)}</span></div>
            <div className="flex justify-between border-t border-[var(--border-color)] pt-2 text-sm font-bold"><span>Net Payable</span><span className="font-num text-[var(--primary)]">{formatINR(netPaise)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Paying Now</span><span className="font-num font-semibold">{formatINR(initialPayPaise)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Balance Due</span><span className="font-num font-semibold text-[#DC2626]">{formatINR(Math.max(0, netPaise - initialPayPaise))}</span></div>
          </div>
          {selectedBatch && (
            <div className="rounded-lg bg-[var(--bg)] p-2.5 text-[11px] text-[var(--text-secondary)]">
              Batch occupancy: <strong className="text-[var(--text-primary)]">{batchEnrolledCount}/{selectedBatch.maxCapacity}</strong> seats filled.
            </div>
          )}
          <Button className="w-full" onClick={handleConfirm}>
            <CheckCircle2 className="h-4 w-4" /> Confirm Admission
          </Button>
        </div>
      </div>
    </div>
  );
}
