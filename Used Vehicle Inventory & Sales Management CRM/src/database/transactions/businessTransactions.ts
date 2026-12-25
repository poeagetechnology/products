import { db, logActivity } from '@/database/db';
import type {
  PurchaseOffer,
  SalesBooking,
  SalesInvoice,
  SellerEnquiry,
  UserRole,
  VehicleAcquisition,
  VehicleStock,
  WorkshopJob,
} from '@/types/models';
import { findDuplicateIdentifier } from '@/domain/inventory/ageingEngine';
import { getVehicleStudioThumbnail } from '@/utils/vehicleImages';
import { generateId } from '@/utils/format';

/**
 * Transactional finalisation of a vehicle acquisition.
 * Ensures duplicate identifiers are rejected, vehicle stock is registered exactly once,
 * seller payment / cost ledger / initial movement / activity log are recorded atomically.
 */
export async function finalizeAcquisitionTransaction(params: {
  enquiry: SellerEnquiry;
  offer?: PurchaseOffer;
  branchId: string;
  stockyardId: string;
  agreedAmount: number;
  brokerageAmount: number;
  initialDirectExpenses: number;
  amountPaid: number;
  demoRegRef: string;
  demoVinRef: string;
  askingPrice: number;
  color: string;
  conditionGrade: VehicleStock['conditionGrade'];
  actorName: string;
  actorRole: UserRole;
}): Promise<{ acquisition: VehicleAcquisition; vehicle: VehicleStock }> {
  return db.transaction(
    'rw',
    [
      db.vehicles,
      db.acquisitions,
      db.sellerEnquiries,
      db.purchaseOffers,
      db.sellerPayments,
      db.costEntries,
      db.movements,
      db.payments,
      db.activityLogs,
    ],
    async () => {
      if (params.enquiry.vehicleId) {
        throw new Error('This seller enquiry has already been converted to a vehicle acquisition.');
      }

      const allVehicles = await db.vehicles.toArray();
      const dupErr = findDuplicateIdentifier(allVehicles, params.demoRegRef, params.demoVinRef);
      if (dupErr) throw new Error(dupErr);

      const nextNum = allVehicles.length + 1;
      const stockRef = `POEAGE-UV-${String(nextNum).padStart(4, '0')}`;
      const acqRef = `ACQ-${String(nextNum + 100).padStart(4, '0')}`;
      const today = new Date().toISOString().slice(0, 10);

      const vehicleId = generateId();
      const acquisitionId = generateId();
      const label = `${params.enquiry.brand} ${params.enquiry.model} ${params.enquiry.manufacturingYear}`;

      const vehicle: VehicleStock = {
        id: vehicleId,
        stockRef,
        brand: params.enquiry.brand,
        model: params.enquiry.model,
        variant: params.enquiry.variant,
        category: params.enquiry.category,
        manufacturingYear: params.enquiry.manufacturingYear,
        registrationYear: params.enquiry.registrationYear,
        color: params.color || 'Graphite Grey',
        fuelType: params.enquiry.fuelType,
        transmission: params.enquiry.transmission,
        odometerKm: params.enquiry.odometerKm,
        ownershipCount: params.enquiry.ownershipCount,
        demoRegRef: params.demoRegRef.toUpperCase(),
        demoVinRef: params.demoVinRef.toUpperCase(),
        ownershipClass: 'Dealership-Owned',
        status: 'Acquired',
        source: params.enquiry.source,
        sellerId: params.enquiry.sellerId,
        sellerName: params.enquiry.sellerName,
        acquisitionId,
        acquisitionRef: acqRef,
        acquisitionDate: today,
        branchId: params.branchId,
        stockyardId: params.stockyardId,
        conditionGrade: params.conditionGrade,
        acquisitionCost: params.agreedAmount,
        brokerageCost: params.brokerageAmount,
        refurbishmentCost: 0,
        otherAttributableCosts: params.initialDirectExpenses,
        expectedSellingExpenses: Math.round(params.askingPrice * 0.015),
        askingPrice: params.askingPrice,
        minApprovedPrice: Math.round(params.askingPrice * 0.94),
        documentationStatus: 'In Progress',
        thumbnailUrl: getVehicleStudioThumbnail(
          params.enquiry.category,
          params.color || 'Graphite Grey',
          `${params.enquiry.brand} ${params.enquiry.model}`,
          `${params.enquiry.manufacturingYear} • ${params.enquiry.fuelType}`
        ),
        photos: [],
        features: ['Air Conditioning', 'Power Steering', 'ABS (Demo)', 'Recorded Service Check'],
        conditionDisclosure: params.enquiry.conditionDescription || 'Standard pre-owned observations recorded (demo).',
        enquiryCount: 0,
        testDriveCount: 0,
        assignedStaffName: params.actorName,
      };

      const acquisition: VehicleAcquisition = {
        id: acquisitionId,
        reference: acqRef,
        sellerId: params.enquiry.sellerId,
        sellerName: params.enquiry.sellerName,
        enquiryId: params.enquiry.id,
        vehicleId,
        branchId: params.branchId,
        stockyardId: params.stockyardId,
        agreedAmount: params.agreedAmount,
        brokerageAmount: params.brokerageAmount,
        initialDirectExpenses: params.initialDirectExpenses,
        amountPaid: params.amountPaid,
        acquisitionDate: today,
        physicalReceiptDate: today,
        documentationStatus: 'Checklist Pending',
        conditionGrade: params.conditionGrade,
        source: params.enquiry.source,
      };

      await db.vehicles.add(vehicle);
      await db.acquisitions.add(acquisition);

      await db.costEntries.add({
        id: generateId(),
        vehicleId,
        stockRef,
        date: today,
        category: 'Acquisition Purchase',
        classification: 'Capitalised',
        description: `Initial vehicle acquisition from ${params.enquiry.sellerName} (${acqRef})`,
        amount: params.agreedAmount,
        supplierName: params.enquiry.sellerName,
        paymentStatus: params.amountPaid >= params.agreedAmount ? 'Paid' : 'Posted',
      });

      if (params.brokerageAmount > 0) {
        await db.costEntries.add({
          id: generateId(),
          vehicleId,
          stockRef,
          date: today,
          category: 'Acquisition Brokerage',
          classification: 'Capitalised',
          description: `Brokerage charge for ${acqRef}`,
          amount: params.brokerageAmount,
          supplierName: 'Sourcing Broker',
          paymentStatus: 'Posted',
        });
      }

      if (params.initialDirectExpenses > 0) {
        await db.costEntries.add({
          id: generateId(),
          vehicleId,
          stockRef,
          date: today,
          category: 'Transportation',
          classification: 'Capitalised',
          description: `Initial acquisition logistics & receipt expenses (${acqRef})`,
          amount: params.initialDirectExpenses,
          supplierName: 'Logistics Vendor',
          paymentStatus: 'Posted',
        });
      }

      if (params.amountPaid > 0) {
        const voucherRef = `SPV-${Date.now().toString().slice(-5)}`;
        await db.sellerPayments.add({
          id: generateId(),
          voucherRef,
          sellerId: params.enquiry.sellerId,
          sellerName: params.enquiry.sellerName,
          acquisitionId,
          acquisitionRef: acqRef,
          amount: params.amountPaid,
          paymentDate: today,
          paymentMethod: 'Bank Transfer',
          demoTransactionRef: `DEMO-TXN-${Date.now().toString().slice(-6)}`,
        });
        await db.payments.add({
          id: generateId(),
          reference: voucherRef,
          direction: 'Outgoing',
          partyType: 'Seller',
          partyId: params.enquiry.sellerId,
          partyName: params.enquiry.sellerName,
          relatedRef: acqRef,
          relatedId: acquisitionId,
          branchId: params.branchId,
          date: today,
          amount: params.amountPaid,
          method: 'Bank Transfer',
          category: 'Seller Payment',
        });
      }

      await db.movements.add({
        id: generateId(),
        reference: `MOV-${Date.now().toString().slice(-5)}`,
        vehicleId,
        stockRef,
        date: new Date().toISOString(),
        origin: params.enquiry.sellerName,
        destination: 'Showroom Stockyard',
        type: 'Acquisition Receipt',
        documentRef: acqRef,
        staffName: params.actorName,
        notes: `Registered ${label} into owned inventory.`,
      });

      await db.sellerEnquiries.update(params.enquiry.id, {
        status: 'Acquired',
        vehicleId,
        stageHistory: [
          ...params.enquiry.stageHistory,
          { stage: 'Acquired', date: today, note: `Converted to ${stockRef} (${acqRef})` },
        ],
      });

      if (params.offer) {
        await db.purchaseOffers.update(params.offer.id, {
          status: 'Converted to Acquisition',
        });
      }

      await logActivity({
        actorName: params.actorName,
        actorRole: params.actorRole,
        module: 'Acquisitions',
        action: 'Acquisition Finalised',
        entityRef: acqRef,
        details: `Acquired ${label} as ${stockRef} for ₹${params.agreedAmount.toLocaleString('en-IN')}.`,
      });

      return { acquisition, vehicle };
    }
  );
}

/**
 * Post actual cost from a completed workshop job into vehicle cost ledger exactly once.
 */
export async function postWorkshopJobCost(
  job: WorkshopJob,
  actualAmount: number,
  actorName: string,
  actorRole: UserRole
) {
  return db.transaction(
    'rw',
    [db.workshopJobs, db.vehicles, db.costEntries, db.activityLogs],
    async () => {
      const fresh = await db.workshopJobs.get(job.id);
      if (!fresh) throw new Error('Workshop job not found.');
      if (fresh.postedToCostLedger) {
        throw new Error('This workshop job cost has already been posted to the vehicle cost ledger.');
      }

      const vehicle = await db.vehicles.get(fresh.vehicleId);
      if (!vehicle) throw new Error('Associated vehicle not found.');

      const today = new Date().toISOString().slice(0, 10);

      await db.costEntries.add({
        id: generateId(),
        vehicleId: vehicle.id,
        stockRef: vehicle.stockRef,
        date: today,
        category: 'Labour',
        classification: 'Capitalised',
        description: `Workshop job ${fresh.reference} (${fresh.workCategory}) — ${fresh.workshopName}`,
        amount: actualAmount,
        supplierName: fresh.workshopName,
        workshopJobId: fresh.id,
        paymentStatus: 'Posted',
      });

      await db.vehicles.update(vehicle.id, {
        refurbishmentCost: (vehicle.refurbishmentCost || 0) + actualAmount,
      });

      await db.workshopJobs.update(fresh.id, {
        actualCost: actualAmount,
        status: 'Completed',
        actualCompletionDate: today,
        postedToCostLedger: true,
      });

      await logActivity({
        actorName,
        actorRole,
        module: 'Refurbishment',
        action: 'Workshop Cost Posted',
        entityRef: fresh.reference,
        details: `Posted ₹${actualAmount.toLocaleString('en-IN')} to ${vehicle.stockRef}.`,
      });
    }
  );
}

/**
 * Finalise a sales invoice transactionally, preserving cost snapshots and updating vehicle status.
 */
export async function finalizeSalesInvoiceTransaction(params: {
  booking: SalesBooking;
  discount: number;
  additionalCharges: number;
  demoTaxRate: number;
  allocatedCredits: number;
  immediatePayment: number;
  actorName: string;
  actorRole: UserRole;
}): Promise<SalesInvoice> {
  return db.transaction(
    'rw',
    [db.vehicles, db.bookings, db.invoices, db.payments, db.movements, db.activityLogs],
    async () => {
      const vehicle = await db.vehicles.get(params.booking.vehicleId);
      if (!vehicle) throw new Error('Vehicle record not found.');
      if (vehicle.status === 'Sold') {
        throw new Error(`Vehicle ${vehicle.stockRef} is already marked Sold.`);
      }

      const existingCount = await db.invoices.count();
      const invoiceNumber = `INV-Poeage-${String(existingCount + 1001).padStart(4, '0')}`;
      const today = new Date().toISOString().slice(0, 10);

      const sellingAmount = params.booking.agreedSellingPrice;
      const taxable = Math.max(0, sellingAmount - params.discount + params.additionalCharges);
      const demoTaxAmount = Math.round(taxable * (params.demoTaxRate / 100));
      const invoiceTotal = taxable + demoTaxAmount;
      const totalPaid = params.allocatedCredits + params.immediatePayment;
      const outstandingBalance = Math.max(0, invoiceTotal - totalPaid);

      const status: SalesInvoice['status'] =
        outstandingBalance === 0 ? 'Paid' : totalPaid > 0 ? 'Partially Paid' : 'Issued';

      const invoice: SalesInvoice = {
        id: generateId(),
        invoiceNumber,
        buyerId: params.booking.buyerId,
        buyerName: params.booking.buyerName,
        vehicleId: vehicle.id,
        stockRef: vehicle.stockRef,
        vehicleLabel: `${vehicle.brand} ${vehicle.model} ${vehicle.manufacturingYear}`,
        branchId: params.booking.branchId,
        bookingId: params.booking.id,
        invoiceDate: today,
        sellingAmount,
        discount: params.discount,
        additionalCharges: params.additionalCharges,
        demoTaxAmount,
        invoiceTotal,
        allocatedCredits: params.allocatedCredits,
        amountPaid: params.immediatePayment,
        outstandingBalance,
        acquisitionCostSnapshot: vehicle.acquisitionCost,
        capitalisedCostSnapshot:
          vehicle.brokerageCost + vehicle.refurbishmentCost + vehicle.otherAttributableCosts,
        directSellingExpenseSnapshot: vehicle.expectedSellingExpenses,
        conditionDisclosureSnapshot: vehicle.conditionDisclosure,
        ownershipClassSnapshot: vehicle.ownershipClass,
        status,
      };

      await db.invoices.add(invoice);
      await db.bookings.update(params.booking.id, { status: 'Delivered' });
      await db.vehicles.update(vehicle.id, { status: 'Sold', soldDate: today });

      if (params.immediatePayment > 0) {
        await db.payments.add({
          id: generateId(),
          reference: `RCP-${Date.now().toString().slice(-5)}`,
          direction: 'Incoming',
          partyType: 'Buyer',
          partyId: params.booking.buyerId,
          partyName: params.booking.buyerName,
          relatedRef: invoiceNumber,
          relatedId: invoice.id,
          branchId: params.booking.branchId,
          date: today,
          amount: params.immediatePayment,
          method: 'Bank Transfer',
          category: 'Invoice Payment',
        });
      }

      await db.movements.add({
        id: generateId(),
        reference: `MOV-${Date.now().toString().slice(-5)}`,
        vehicleId: vehicle.id,
        stockRef: vehicle.stockRef,
        date: new Date().toISOString(),
        origin: 'Showroom',
        destination: params.booking.buyerName,
        type: 'Delivery',
        documentRef: invoiceNumber,
        staffName: params.actorName,
      });

      await logActivity({
        actorName: params.actorName,
        actorRole: params.actorRole,
        module: 'Sales Invoices',
        action: 'Invoice Finalised',
        entityRef: invoiceNumber,
        details: `Sold ${vehicle.stockRef} to ${params.booking.buyerName} for ₹${invoiceTotal.toLocaleString('en-IN')}.`,
      });

      return invoice;
    }
  );
}
