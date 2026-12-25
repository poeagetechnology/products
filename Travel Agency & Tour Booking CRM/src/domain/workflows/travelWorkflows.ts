import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { logActivity } from '@/domain/services/activityService';
import { calculateCancellationSummary, calculateCommission } from '@/domain/calculations/tourMath';
import { checkDepartureCapacity } from '@/domain/validators/rules';
import { uid } from '@/utils/cn';
import { addDaysISO, roundMoney, toISODate } from '@/utils/format';
import type {
  Booking,
  CancellationRecord,
  CommissionRecord,
  Customer,
  Enquiry,
  Invoice,
  Lead,
  Payment,
  Quotation,
  Refund,
} from '@/types/models';

export async function convertLeadToEnquiry(leadId: string): Promise<{ enquiry: Enquiry; customer: Customer }> {
  return db.transaction(
    'rw',
    [db.leads, db.leadActivities, db.customers, db.enquiries, db.counters, db.settings, db.activityLogs],
    async () => {
      const lead = await db.leads.get(leadId);
      if (!lead) throw new Error('Lead not found.');
      if (lead.enquiryId) {
        const existingEnq = await db.enquiries.get(lead.enquiryId);
        const existingCus = existingEnq ? await db.customers.get(existingEnq.customerId) : undefined;
        if (existingEnq && existingCus) {
          return { enquiry: existingEnq, customer: existingCus };
        }
      }

      let customer: Customer | undefined;
      if (lead.customerId) {
        customer = await db.customers.get(lead.customerId);
      }
      if (!customer) {
        const cusRef = await nextReference('customer');
        const now = new Date().toISOString();
        customer = {
          id: uid('cus'),
          referenceNumber: cusRef,
          branchId: lead.branchId,
          name: lead.customerName,
          phone: lead.phone,
          email: lead.email,
          city: lead.homeCity,
          district: lead.homeCity,
          state: 'Tamil Nadu',
          preferredLanguage: 'English',
          preferredDestinations: [lead.destinationInterest],
          travelPreferences: lead.requirements,
          category: 'Individual',
          assignedConsultantId: lead.assignedConsultantId,
          notes: `Auto-created from lead ${lead.referenceNumber}`,
          status: 'Active',
          createdAt: now,
          updatedAt: now,
          createdBy: 'System',
          updatedBy: 'System',
        };
        await db.customers.add(customer);
      }

      const enqRef = await nextReference('enquiry');
      const now = new Date().toISOString();
      const start = lead.preferredStartDate || addDaysISO(toISODate(), 30);
      const end = lead.preferredEndDate || addDaysISO(start, 4);
      const enquiry: Enquiry = {
        id: uid('enq'),
        referenceNumber: enqRef,
        branchId: lead.branchId,
        leadId: lead.id,
        customerId: customer.id,
        customerName: customer.name,
        destination: lead.destinationInterest,
        alternativeDestinations: '',
        originCity: lead.homeCity,
        travelCategory: lead.travelCategory,
        startDate: start,
        endDate: end,
        flexibleDates: true,
        adults: lead.adults,
        children: lead.children,
        infants: 0,
        accommodationCategory: '3-Star Standard',
        mealPlan: 'MAP (Breakfast & Dinner)',
        transportPreference: 'Private AC Vehicle',
        sightseeingPreferences: lead.requirements,
        budgetMin: Math.round(lead.approxBudget * 0.85),
        budgetMax: lead.approxBudget,
        specialRequirements: lead.notes,
        assignedConsultantId: lead.assignedConsultantId,
        status: 'Open',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
      await db.enquiries.add(enquiry);

      await db.leads.update(lead.id, {
        customerId: customer.id,
        enquiryId: enquiry.id,
        stage: lead.stage === 'New Lead' || lead.stage === 'Contacted' ? 'Qualified' : lead.stage,
        status: 'Converted',
        updatedAt: now,
      });

      await db.leadActivities.add({
        id: uid('la'),
        leadId: lead.id,
        type: 'Conversion',
        description: `Converted to Enquiry ${enqRef} (Customer ${customer.referenceNumber}).`,
        performedBy: 'System',
        timestamp: now,
      });

      await logActivity({
        module: 'Leads',
        action: 'Converted to Enquiry',
        relatedRef: enqRef,
        description: `Lead ${lead.referenceNumber} converted to Enquiry ${enqRef}.`,
        branchId: lead.branchId,
      });

      return { enquiry, customer };
    },
  );
}

export async function reviseQuotation(quotationId: string): Promise<Quotation> {
  return db.transaction('rw', [db.quotations, db.counters, db.settings, db.activityLogs], async () => {
    const original = await db.quotations.get(quotationId);
    if (!original) throw new Error('Quotation not found.');
    const ref = await nextReference('quotation');
    const now = new Date().toISOString();
    const revised: Quotation = {
      ...original,
      id: uid('quo'),
      referenceNumber: ref,
      parentQuotationId: original.parentQuotationId || original.id,
      version: (original.version || 1) + 1,
      convertedBookingId: undefined,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
    };
    await db.quotations.add(revised);
    await logActivity({
      module: 'Quotations',
      action: 'Revision Created',
      relatedRef: ref,
      description: `Created revision v${revised.version} from ${original.referenceNumber}.`,
      branchId: original.branchId,
    });
    return revised;
  });
}

export async function convertQuotationToBooking(
  quotationId: string,
  options: { departureId?: string; coordinatorId?: string } = {},
): Promise<Booking> {
  return db.transaction(
    'rw',
    [db.quotations, db.bookings, db.departures, db.invoices, db.tasks, db.counters, db.settings, db.activityLogs],
    async () => {
      const quo = await db.quotations.get(quotationId);
      if (!quo) throw new Error('Quotation not found.');
      if (quo.convertedBookingId || quo.status === 'Converted to Booking') {
        throw new Error(`Quotation ${quo.referenceNumber} has already been converted to a booking.`);
      }

      if (options.departureId) {
        const dep = await db.departures.get(options.departureId);
        if (!dep) throw new Error('Selected departure not found.');
        const totalPax = quo.adults + quo.children + quo.infants;
        const cap = checkDepartureCapacity(dep, totalPax);
        if (!cap.allowed) throw new Error(cap.reason || 'Departure capacity exceeded.');
        await db.departures.update(dep.id, {
          confirmedTravelers: dep.confirmedTravelers + totalPax,
          availableCapacity: Math.max(0, dep.totalCapacity - (dep.confirmedTravelers + totalPax) - dep.tentativeTravelers),
          status:
            dep.totalCapacity - (dep.confirmedTravelers + totalPax) - dep.tentativeTravelers <= 0
              ? 'Fully Booked'
              : dep.status,
          updatedAt: new Date().toISOString(),
        });
      }

      const bkRef = await nextReference('booking');
      const invRef = await nextReference('invoice');
      const tskRef = await nextReference('task');
      const now = new Date().toISOString();
      const today = toISODate();
      const totalPax = quo.adults + quo.children + quo.infants;
      const netSelling = roundMoney(quo.subtotal - quo.discount);

      const booking: Booking = {
        id: uid('bk'),
        referenceNumber: bkRef,
        branchId: quo.branchId,
        customerId: quo.customerId,
        customerName: quo.customerName,
        quotationId: quo.id,
        packageId: quo.packageId,
        packageName: quo.title.replace(/\s+Quotation$/i, ''),
        itineraryId: quo.itineraryId,
        departureId: options.departureId,
        destinationName: quo.destinationName,
        scope: 'Domestic',
        travelCategory: 'Customized Holiday',
        bookingDate: today,
        departureDate: quo.travelStartDate,
        returnDate: quo.travelEndDate,
        adults: quo.adults,
        children: quo.children,
        infants: quo.infants,
        totalTravelers: totalPax,
        grossSellingAmount: quo.subtotal,
        discount: quo.discount,
        netSellingAmount: netSelling,
        taxAmount: quo.taxAmount,
        totalBookingValue: quo.totalAmount,
        depositRequired: quo.depositRequired,
        amountPaid: 0,
        outstandingAmount: quo.totalAmount,
        estimatedSupplierCost: quo.estimatedSupplierCost,
        confirmedSupplierCost: 0,
        directExpenses: 0,
        assignedConsultantId: quo.assignedConsultantId,
        assignedCoordinatorId: options.coordinatorId,
        supplierStatus: 'Pending',
        specialRequirements: quo.notes,
        status: 'Pending Deposit',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
      await db.bookings.add(booking);

      const invoice: Invoice = {
        id: uid('inv'),
        referenceNumber: invRef,
        branchId: booking.branchId,
        customerId: booking.customerId,
        customerName: booking.customerName,
        bookingId: booking.id,
        bookingRef: bkRef,
        destinationName: booking.destinationName,
        invoiceDate: today,
        dueDate: addDaysISO(booking.departureDate, -7),
        lines: [
          {
            id: uid('inl'),
            category: 'Tour Package',
            description: `${booking.packageName} (${totalPax} Travelers)`,
            quantity: 1,
            unitPrice: booking.grossSellingAmount,
            discount: booking.discount,
            taxRate: quo.taxRate,
            lineTotal: netSelling,
            taxAmount: booking.taxAmount,
          },
        ],
        subtotal: booking.grossSellingAmount,
        discountTotal: booking.discount,
        taxTotal: booking.taxAmount,
        totalAmount: booking.totalBookingValue,
        amountPaid: 0,
        creditAdjusted: 0,
        outstandingAmount: booking.totalBookingValue,
        paymentTerms: quo.paymentTerms,
        notes: `Generated from quotation ${quo.referenceNumber} (Demo).`,
        status: 'Issued',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
      await db.invoices.add(invoice);

      await db.tasks.add({
        id: uid('tsk'),
        referenceNumber: tskRef,
        branchId: booking.branchId,
        title: `Collect traveler records & deposit for ${bkRef}`,
        description: `Complete initial booking onboarding for ${booking.customerName} (${booking.destinationName}).`,
        assignedEmployeeId: options.coordinatorId || booking.assignedConsultantId,
        dueDate: addDaysISO(today, 3),
        priority: 'High',
        relatedEntityType: 'Booking',
        relatedEntityId: booking.id,
        relatedRef: bkRef,
        category: 'Booking Onboarding',
        notes: 'Auto-created on booking conversion.',
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      });

      await db.quotations.update(quo.id, {
        status: 'Converted to Booking',
        convertedBookingId: booking.id,
        updatedAt: now,
      });

      await logActivity({
        module: 'Bookings',
        action: 'Converted from Quotation',
        relatedRef: bkRef,
        description: `Quotation ${quo.referenceNumber} converted to Booking ${bkRef} with Invoice ${invRef}.`,
        branchId: booking.branchId,
      });

      return booking;
    },
  );
}

export async function recordCustomerPayment(input: {
  bookingId: string;
  invoiceId?: string;
  amount: number;
  method: string;
  isDeposit: boolean;
  paymentDate: string;
  transactionRef?: string;
  notes?: string;
}): Promise<Payment> {
  if (input.amount <= 0) throw new Error('Payment amount must be greater than zero.');
  return db.transaction(
    'rw',
    [db.bookings, db.invoices, db.payments, db.counters, db.settings, db.activityLogs],
    async () => {
      const bk = await db.bookings.get(input.bookingId);
      if (!bk) throw new Error('Booking not found.');
      if (input.amount > bk.outstandingAmount + 0.01) {
        throw new Error(`Payment exceeds booking outstanding balance (₹${bk.outstandingAmount.toFixed(2)}).`);
      }

      const ref = await nextReference('receipt');
      const now = new Date().toISOString();
      const inv = input.invoiceId
        ? await db.invoices.get(input.invoiceId)
        : (await db.invoices.where('bookingId').equals(bk.id).first());

      const payment: Payment = {
        id: uid('pmt'),
        referenceNumber: ref,
        branchId: bk.branchId,
        customerId: bk.customerId,
        customerName: bk.customerName,
        bookingId: bk.id,
        bookingRef: bk.referenceNumber,
        invoiceId: inv?.id,
        invoiceRef: inv?.referenceNumber,
        isDeposit: input.isDeposit,
        amount: roundMoney(input.amount),
        paymentDate: input.paymentDate,
        method: input.method,
        transactionRef: input.transactionRef || `DEMO-${Date.now().toString().slice(-6)}`,
        notes: input.notes || 'Simulated payment record.',
        status: 'Recorded — Demo',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
      await db.payments.add(payment);

      const newPaid = roundMoney(bk.amountPaid + payment.amount);
      const newOut = roundMoney(Math.max(0, bk.totalBookingValue - newPaid));
      await db.bookings.update(bk.id, {
        amountPaid: newPaid,
        outstandingAmount: newOut,
        status: bk.status === 'Pending Deposit' && newPaid >= bk.depositRequired ? 'Confirmed' : bk.status,
        updatedAt: now,
      });

      if (inv) {
        const invPaid = roundMoney(inv.amountPaid + payment.amount);
        const invOut = roundMoney(Math.max(0, inv.totalAmount - invPaid - inv.creditAdjusted));
        await db.invoices.update(inv.id, {
          amountPaid: invPaid,
          outstandingAmount: invOut,
          status: invOut <= 0 ? 'Paid' : 'Partially Paid',
          updatedAt: now,
        });
      }

      await logActivity({
        module: 'Payments',
        action: 'Payment Recorded',
        relatedRef: ref,
        description: `Recorded simulated payment of ₹${payment.amount} for ${bk.referenceNumber}.`,
        branchId: bk.branchId,
      });

      return payment;
    },
  );
}

export async function cancelBookingWorkflow(input: {
  bookingId: string;
  reason: string;
  supplierCharges: number;
  adminFee: number;
  notes?: string;
}): Promise<{ cancellation: CancellationRecord; refund: Refund | null }> {
  return db.transaction(
    'rw',
    [db.bookings, db.departures, db.cancellations, db.refunds, db.counters, db.settings, db.activityLogs],
    async () => {
      const bk = await db.bookings.get(input.bookingId);
      if (!bk) throw new Error('Booking not found.');
      if (bk.status === 'Cancelled') throw new Error('Booking is already cancelled.');

      const calc = calculateCancellationSummary({
        amountPaid: bk.amountPaid,
        supplierCharges: input.supplierCharges,
        adminFee: input.adminFee,
      });

      const canRef = await nextReference('cancellation');
      const now = new Date().toISOString();
      const today = toISODate();

      const cancellation: CancellationRecord = {
        id: uid('can'),
        referenceNumber: canRef,
        branchId: bk.branchId,
        bookingId: bk.id,
        bookingRef: bk.referenceNumber,
        customerId: bk.customerId,
        customerName: bk.customerName,
        cancellationDate: today,
        reason: input.reason,
        policyLabel: 'Standard Configured Demo Policy',
        amountPaid: calc.amountPaid,
        supplierCharges: roundMoney(input.supplierCharges),
        adminFee: roundMoney(input.adminFee),
        proposedCredit: 0,
        proposedRefund: calc.proposedRefund,
        notes: input.notes || '',
        status: 'Approved',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
      await db.cancellations.add(cancellation);

      await db.bookings.update(bk.id, {
        status: 'Cancelled',
        updatedAt: now,
      });

      if (bk.departureId) {
        const dep = await db.departures.get(bk.departureId);
        if (dep) {
          const newConf = Math.max(0, dep.confirmedTravelers - bk.totalTravelers);
          const newAvail = Math.max(0, dep.totalCapacity - newConf - dep.tentativeTravelers);
          await db.departures.update(dep.id, {
            confirmedTravelers: newConf,
            availableCapacity: newAvail,
            status: dep.status === 'Fully Booked' && newAvail > 0 ? 'Open for Booking — Demo' : dep.status,
            updatedAt: now,
          });
        }
      }

      let refund: Refund | null = null;
      if (calc.proposedRefund > 0) {
        const rfdRef = await nextReference('refund');
        refund = {
          id: uid('rfd'),
          referenceNumber: rfdRef,
          branchId: bk.branchId,
          cancellationId: cancellation.id,
          bookingId: bk.id,
          bookingRef: bk.referenceNumber,
          customerId: bk.customerId,
          customerName: bk.customerName,
          amount: calc.proposedRefund,
          refundDate: today,
          method: 'Bank Transfer — Simulated',
          reason: input.reason,
          notes: `Eligible refund calculated from cancellation ${canRef}.`,
          status: 'Requested',
          createdAt: now,
          updatedAt: now,
          createdBy: 'System',
          updatedBy: 'System',
        };
        await db.refunds.add(refund);
      }

      await logActivity({
        module: 'Cancellations',
        action: 'Booking Cancelled',
        relatedRef: canRef,
        description: `Cancelled ${bk.referenceNumber} and released departure seats where applicable.`,
        branchId: bk.branchId,
      });

      return { cancellation, refund };
    },
  );
}

export async function generateCommissionForBooking(bookingId: string): Promise<CommissionRecord> {
  return db.transaction(
    'rw',
    [db.bookings, db.employees, db.commissionRules, db.commissions, db.counters, db.settings, db.activityLogs],
    async () => {
      const bk = await db.bookings.get(bookingId);
      if (!bk) throw new Error('Booking not found.');
      const existing = await db.commissions.where('bookingId').equals(bookingId).first();
      if (existing && existing.status !== 'Cancelled') {
        throw new Error(`Commission already exists for booking ${bk.referenceNumber} (${existing.referenceNumber}).`);
      }
      const emp = await db.employees.get(bk.assignedConsultantId);
      if (!emp) throw new Error('Assigned consultant not found.');
      const rule = (await db.commissionRules.toArray()).find((r) => r.isActive);
      if (!rule) throw new Error('No active commission rule configured.');

      const costBasis = bk.confirmedSupplierCost > 0 ? bk.confirmedSupplierCost : bk.estimatedSupplierCost;
      const gp = Math.max(0, bk.netSellingAmount - costBasis);
      const res = calculateCommission(rule, {
        netSellingAmount: bk.netSellingAmount,
        estimatedGrossProfit: gp,
        amountPaid: bk.amountPaid,
      });
      if (res.commissionAmount <= 0) {
        throw new Error('Booking does not meet minimum commission eligibility threshold.');
      }

      const ref = await nextReference('commission');
      const now = new Date().toISOString();
      const record: CommissionRecord = {
        id: uid('com'),
        referenceNumber: ref,
        branchId: bk.branchId,
        employeeId: emp.id,
        employeeName: emp.name,
        bookingId: bk.id,
        bookingRef: bk.referenceNumber,
        ruleName: rule.name,
        basisAmount: res.basisAmount,
        commissionAmount: res.commissionAmount,
        period: toISODate().slice(0, 7),
        notes: 'Generated by domain workflow (Demo).',
        status: 'Pending Approval',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
      await db.commissions.add(record);
      await logActivity({
        module: 'Commissions',
        action: 'Commission Generated',
        relatedRef: ref,
        description: `Calculated ₹${res.commissionAmount} commission for ${emp.name} on ${bk.referenceNumber}.`,
        branchId: bk.branchId,
      });
      return record;
    },
  );
}
