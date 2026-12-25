import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate, formatINR } from '@/config/regional';
import { useAppStore } from '@/stores/useAppStore';
import { issueLibraryBook, returnLibraryBook } from '@/services/erpServices';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

// LIBRARY
export function LibraryCataloguePage() {
  const books = useLiveQuery(() => db.bookTitles.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Library Book Catalogue" description="Titles separated from physical accession copies." />
      <DataTable title="Book Catalogue" exportFilename="library-catalogue" rows={books} searchKeys={(r) => `${r.title} ${r.author} ${r.category} ${r.language}`} columns={[
        { key: 'title', header: 'Title', exportValue: (r) => r.title, render: (r) => <span className="font-medium">{r.title}</span> },
        { key: 'author', header: 'Author', exportValue: (r) => r.author, render: (r) => r.author },
        { key: 'cat', header: 'Category', exportValue: (r) => r.category, render: (r) => r.category },
        { key: 'lang', header: 'Language', exportValue: (r) => r.language, render: (r) => r.language },
        { key: 'shelf', header: 'Shelf', render: (r) => <span className="font-mono text-xs">{r.shelfLocation}</span> },
        { key: 'avail', header: 'Available / Total', align: 'center', render: (r) => <strong className={r.availableCopies > 0 ? 'text-[#059669]' : 'text-[#DC2626]'}>{r.availableCopies} / {r.totalCopies}</strong> },
      ]} />
    </div>
  );
}

export function LibraryCopiesPage() {
  const copies = useLiveQuery(() => db.bookCopies.toArray(), []) ?? [];
  const books = useLiveQuery(() => db.bookTitles.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Book Copies & Accession Register" description="Individual physical copy barcodes and availability statuses." />
      <DataTable title="Book Copies" rows={copies} searchKeys={(r) => `${r.accessionNo} ${r.status}`} columns={[
        { key: 'acc', header: 'Accession #', render: (r) => <span className="font-mono text-xs font-semibold">{r.accessionNo}</span> },
        { key: 'title', header: 'Book Title', render: (r) => books.find((b) => b.id === r.bookTitleId)?.title ?? r.bookTitleId },
        { key: 'cond', header: 'Condition', render: (r) => r.condition },
        { key: 'price', header: 'Price', align: 'right', render: (r) => formatINR(r.pricePaise) },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function LibraryIssuePage() {
  const { demoRole } = useAppStore();
  const availCopies = useLiveQuery(() => db.bookCopies.where('status').equals('Available').toArray(), []) ?? [];
  const books = useLiveQuery(() => db.bookTitles.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.limit(40).toArray(), []) ?? [];
  const [copyId, setCopyId] = useState('');
  const [stuId, setStuId] = useState('');
  const [dueDate, setDueDate] = useState('2027-01-05');

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const cId = copyId || availCopies[0]?.id;
    const stu = students.find((s) => s.id === (stuId || students[0]?.id));
    if (!cId || !stu) return;
    try {
      await issueLibraryBook({ bookCopyId: cId, memberId: stu.id, memberName: stu.fullName, memberType: 'Student', dueDate, role: demoRole });
      toast.success(`Issued book to ${stu.fullName}.`);
      setCopyId('');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Issue Library Book" description="Validates copy availability and member borrowing limits transactionally." />
      <Card className="p-5 max-w-xl">
        <form onSubmit={handleIssue} className="space-y-4">
          <Field label="Available Book Copy" required>
            <Select value={copyId || availCopies[0]?.id || ''} onChange={(e) => setCopyId(e.target.value)}>
              {availCopies.slice(0, 40).map((c) => (
                <option key={c.id} value={c.id}>{c.accessionNo} — {books.find((b) => b.id === c.bookTitleId)?.title ?? ''}</option>
              ))}
            </Select>
          </Field>
          <Field label="Student Member" required>
            <Select value={stuId || students[0]?.id || ''} onChange={(e) => setStuId(e.target.value)}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNo})</option>)}
            </Select>
          </Field>
          <Field label="Due Date" required><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
          <Button type="submit"><BookOpen className="h-4 w-4" /> Issue Book</Button>
        </form>
      </Card>
    </div>
  );
}

export function LibraryReturnPage({ overdueOnly = false }: { overdueOnly?: boolean }) {
  const { demoRole } = useAppStore();
  const loans = useLiveQuery(() => db.libraryLoans.toArray(), []) ?? [];
  const books = useLiveQuery(() => db.bookTitles.toArray(), []) ?? [];
  const list = overdueOnly ? loans.filter((l) => l.status === 'Overdue') : loans;

  return (
    <div className="space-y-5">
      <PageHeader title={overdueOnly ? 'Overdue Books & Fines' : 'Return & Renew Books'} description="Process returns with automatic overdue fine calculation." />
      <DataTable title="Library Loans" rows={list} searchKeys={(r) => `${r.memberName} ${r.status}`} columns={[
        { key: 'title', header: 'Book Title', render: (r) => books.find((b) => b.id === r.bookTitleId)?.title ?? r.bookTitleId },
        { key: 'mem', header: 'Borrower', render: (r) => <span className="font-medium">{r.memberName}</span> },
        { key: 'iss', header: 'Issued', render: (r) => formatDate(r.issueDate) },
        { key: 'due', header: 'Due Date', render: (r) => formatDate(r.dueDate) },
        { key: 'fine', header: 'Fine', align: 'right', render: (r) => <span className="font-mono text-xs">{formatINR(r.finePaise)}</span> },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'act',
          header: 'Action',
          render: (r) =>
            r.status !== 'Returned' ? (
              <Button size="sm" variant="success" onClick={() => returnLibraryBook(r.id, demoRole).then(() => toast.success('Book returned & availability updated.'))}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Return
              </Button>
            ) : null,
        },
      ]} />
    </div>
  );
}

export function LibraryReservationsPage() {
  const res = useLiveQuery(() => db.libraryReservations.toArray(), []) ?? [];
  const books = useLiveQuery(() => db.bookTitles.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Library Reservations" description="Active book reservation queue." />
      <DataTable title="Reservations" rows={res} columns={[
        { key: 'bk', header: 'Book Title', render: (r) => books.find((b) => b.id === r.bookTitleId)?.title ?? r.bookTitleId },
        { key: 'mem', header: 'Member', render: (r) => r.memberName },
        { key: 'date', header: 'Reserved Date', render: (r) => formatDate(r.reservationDate) },
        { key: 'exp', header: 'Expiry', render: (r) => formatDate(r.expiryDate) },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

// TRANSPORT
export function VehiclesPage() {
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Transport Vehicles" description="School fleet with manually maintained demonstration document reminders (no live GPS)." />
      <DataTable title="Vehicles" exportFilename="vehicles" rows={vehicles} columns={[
        { key: 'code', header: 'Code', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
        { key: 'reg', header: 'Registration (Demo)', exportValue: (r) => r.registrationNo, render: (r) => r.registrationNo },
        { key: 'model', header: 'Type & Model', render: (r) => `${r.vehicleType} · ${r.makeModel}` },
        { key: 'drv', header: 'Driver', exportValue: (r) => r.driverName, render: (r) => r.driverName },
        { key: 'cap', header: 'Capacity', align: 'center', render: (r) => r.capacity },
        { key: 'ins', header: 'Insurance Exp', render: (r) => formatDate(r.insuranceExpiry) },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function RoutesPage() {
  const routes = useLiveQuery(() => db.transportRoutes.toArray(), []) ?? [];
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) ?? [];
  const allocs = useLiveQuery(() => db.transportAllocations.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Routes & Stops" description="Fictional Salem & Tamil Nadu transport routes with stop timings." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {routes.map((rt) => {
          const veh = vehicles.find((v) => v.id === rt.vehicleId);
          const count = allocs.filter((a) => a.routeId === rt.id && a.status === 'Active').length;
          return (
            <Card key={rt.id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-mono text-xs text-[#4338CA] mr-2">{rt.code}</span>
                  <span className="text-sm font-bold">{rt.name}</span>
                </div>
                <span className="text-xs font-semibold">{count} / {veh?.capacity ?? 40} seats</span>
              </div>
              <div className="text-xs text-[#64748B]">Bus: {veh?.code} · {rt.startTime}–{rt.endTime} · Fee: {formatINR(rt.monthlyFeePaise)}/mo</div>
              <div className="pt-1 space-y-1">
                {rt.stops.map((st) => (
                  <div key={st.id} className="text-xs flex justify-between border-t pt-1 border-dashed border-[#E2E8F0] dark:border-[#334155]">
                    <span>{st.name} <span className="text-[#94A3B8]">({st.distanceKm} km)</span></span>
                    <span className="font-mono text-[11px]">{st.pickupTime} / {st.dropTime}</span>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function TransportAllocationsPage() {
  const allocs = useLiveQuery(() => db.transportAllocations.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const routes = useLiveQuery(() => db.transportRoutes.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Student Transport Allocations" description="Active route assignments and boarding stops." />
      <DataTable title="Transport Allocations" exportFilename="transport-allocations" rows={allocs} columns={[
        { key: 'stu', header: 'Student', exportValue: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? '', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'rt', header: 'Route', exportValue: (r) => routes.find((x) => x.id === r.routeId)?.name ?? '', render: (r) => routes.find((x) => x.id === r.routeId)?.name ?? r.routeId },
        { key: 'stop', header: 'Stop', exportValue: (r) => r.stopName, render: (r) => r.stopName },
        { key: 'type', header: 'Service', render: (r) => r.serviceType },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function VehicleMaintenancePage() {
  const maints = useLiveQuery(() => db.vehicleMaintenance.toArray(), []) ?? [];
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Vehicle Maintenance" description="Scheduled, completed, and overdue maintenance reminders." />
      <DataTable title="Maintenance Log" rows={maints} columns={[
        { key: 'veh', header: 'Vehicle', render: (r) => vehicles.find((v) => v.id === r.vehicleId)?.code ?? r.vehicleId },
        { key: 'type', header: 'Maintenance Type', render: (r) => r.maintenanceType },
        { key: 'date', header: 'Scheduled', render: (r) => formatDate(r.scheduledDate) },
        { key: 'cost', header: 'Est. Cost', align: 'right', render: (r) => formatINR(r.estimatedCostPaise) },
        { key: 'vendor', header: 'Vendor', render: (r) => r.vendorName },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

// HOSTEL
export function HostelsPage() {
  const hostels = useLiveQuery(() => db.hostels.toArray(), []) ?? [];
  const rooms = useLiveQuery(() => db.hostelRooms.toArray(), []) ?? [];
  const allocs = useLiveQuery(() => db.hostelAllocations.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Hostel Buildings & Occupancy" description="Optional residential accommodation module." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {hostels.map((h) => (
          <Card key={h.id} className="p-5 space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{h.name}</h3>
              <StatusBadge status={h.category} />
            </div>
            <p className="text-xs text-[#64748B]">Warden: {h.wardenName} · Fee: {formatINR(h.monthlyFeePaise)}/mo</p>
            <p className="text-xs">{h.facilities}</p>
            <div className="pt-2 flex gap-4 text-xs font-semibold">
              <span>Rooms: {rooms.filter((r) => r.hostelId === h.id).length}</span>
              <span>Occupied Beds: {allocs.filter((a) => a.hostelId === h.id && a.status === 'Active').length} / {h.capacity}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function HostelRoomsPage() {
  const rooms = useLiveQuery(() => db.hostelRooms.toArray(), []) ?? [];
  const hostels = useLiveQuery(() => db.hostels.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Hostel Rooms & Beds" description="Room-level bed occupancy tracking." />
      <DataTable title="Hostel Rooms" rows={rooms} columns={[
        { key: 'h', header: 'Hostel', render: (r) => hostels.find((h) => h.id === r.hostelId)?.name ?? '' },
        { key: 'rm', header: 'Room #', render: (r) => <span className="font-mono font-semibold">{r.roomNo}</span> },
        { key: 'fl', header: 'Floor', render: (r) => r.floor },
        { key: 'type', header: 'Type', render: (r) => r.roomType },
        { key: 'occ', header: 'Occupied / Cap', align: 'center', render: (r) => `${r.occupied} / ${r.capacity}` },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function HostelAllocationsPage() {
  const allocs = useLiveQuery(() => db.hostelAllocations.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const rooms = useLiveQuery(() => db.hostelRooms.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Hostel Student Allocations" description="Active resident allocations preventing duplicate bed occupancy." />
      <DataTable title="Allocations" rows={allocs} columns={[
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'rm', header: 'Room / Bed', render: (r) => `${rooms.find((x) => x.id === r.roomId)?.roomNo ?? r.roomId} · ${r.bedNo}` },
        { key: 'in', header: 'Check-In', render: (r) => formatDate(r.checkInDate) },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function HostelLeavePage() {
  const leaves = useLiveQuery(() => db.hostelLeaves.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Hostel Leave Register" description="Manually maintained resident departure and expected return records." />
      <DataTable title="Hostel Leaves" rows={leaves} columns={[
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'dep', header: 'Departure', render: (r) => formatDate(r.departureDate) },
        { key: 'ret', header: 'Expected Return', render: (r) => formatDate(r.expectedReturn) },
        { key: 'reason', header: 'Reason', render: (r) => r.reason },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

// WELFARE & ACTIVITIES
export function WelfarePage({ filterType }: { filterType?: 'Medical Visit' | 'Counselling' | 'Incident' | 'Achievement' }) {
  const records = useLiveQuery(() => db.welfareRecords.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const list = filterType ? records.filter((r) => r.recordType === filterType) : records;
  return (
    <div className="space-y-5">
      <PageHeader title={filterType ? `${filterType} Records` : 'Student Welfare'} description="Minimal fictional demonstration welfare records — excluded from general exports." />
      <DataTable title={filterType ?? 'Welfare'} rows={list} columns={[
        { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'title', header: 'Title', render: (r) => <span className="font-medium">{r.title}</span> },
        { key: 'notes', header: 'Notes', render: (r) => <span className="text-xs">{r.notes}</span> },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function HousesClubsPage() {
  const houses = useLiveQuery(() => db.schoolHouses.toArray(), []) ?? [];
  const clubs = useLiveQuery(() => db.schoolClubs.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="School Houses & Clubs" description="House point standings and co-curricular clubs." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {houses.map((h) => (
          <Card key={h.id} className="p-4 border-t-4" >
            <div className="flex items-center gap-2 mb-1">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: h.color }} />
              <span className="font-bold text-sm">{h.name}</span>
            </div>
            <div className="text-2xl font-bold font-heading">{h.points} pts</div>
            <div className="text-xs text-[#64748B] mt-1">Coordinator: {h.coordinatorName}</div>
          </Card>
        ))}
      </div>
      <DataTable title="Clubs & Societies" rows={clubs} columns={[
        { key: 'name', header: 'Club Name', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'cat', header: 'Category', render: (r) => r.category },
        { key: 'coord', header: 'Coordinator', render: (r) => r.coordinatorName },
        { key: 'sched', header: 'Schedule', render: (r) => r.meetingSchedule },
        { key: 'mem', header: 'Members / Cap', align: 'center', render: (r) => `${r.memberCount} / ${r.capacity}` },
      ]} />
    </div>
  );
}

// INVENTORY & PROCUREMENT
export function InventoryItemsPage() {
  const items = useLiveQuery(() => db.inventoryItems.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Inventory Items" description="Stock quantities reconciled from stock transactions with low-stock indicators." />
      <DataTable title="Inventory" exportFilename="inventory-items" rows={items} searchKeys={(r) => `${r.code} ${r.name} ${r.category}`} columns={[
        { key: 'code', header: 'Code', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Item Name', exportValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'cat', header: 'Category', exportValue: (r) => r.category, render: (r) => r.category },
        { key: 'stk', header: 'Available', align: 'right', exportValue: (r) => r.availableStock, render: (r) => <strong className={r.availableStock <= r.reorderLevel ? 'text-[#DC2626]' : 'text-[#059669]'}>{r.availableStock} {r.unit}</strong> },
        { key: 're', header: 'Reorder Level', align: 'right', render: (r) => r.reorderLevel },
        { key: 'val', header: 'Stock Value', align: 'right', exportValue: (r) => (r.availableStock * r.unitCostPaise) / 100, render: (r) => <span className="font-mono text-xs">{formatINR(r.availableStock * r.unitCostPaise)}</span> },
        { key: 'st', header: 'Alert', render: (r) => <StatusBadge status={r.availableStock <= r.reorderLevel ? 'Low Stock' : 'Active'} /> },
      ]} />
    </div>
  );
}

export function StockTransactionsPage() {
  const txns = useLiveQuery(() => db.stockTransactions.toArray(), []) ?? [];
  const items = useLiveQuery(() => db.inventoryItems.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Stock Transactions" description="Immutable audit trail of stock movements." />
      <DataTable title="Stock Ledger" rows={txns} columns={[
        { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
        { key: 'item', header: 'Item', render: (r) => items.find((i) => i.id === r.itemId)?.name ?? r.itemId },
        { key: 'type', header: 'Type', render: (r) => r.type },
        { key: 'qty', header: 'Qty', align: 'right', render: (r) => r.quantity },
        { key: 'ref', header: 'Reference', render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
      ]} />
    </div>
  );
}

export function SuppliersPage() {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Suppliers & Vendors" description="Vendors linked to purchase orders and expenses." />
      <DataTable title="Suppliers" rows={suppliers} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Supplier', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'cat', header: 'Category', render: (r) => r.category },
        { key: 'contact', header: 'Contact', render: (r) => `${r.contactPerson} · ${r.phone}` },
        { key: 'terms', header: 'Terms', render: (r) => r.paymentTerms },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Orders" description="Procurement orders connected to suppliers and goods receipts." />
      <DataTable title="Purchase Orders" rows={pos} columns={[
        { key: 'po', header: 'PO #', render: (r) => <span className="font-mono text-xs font-semibold">{r.poNo}</span> },
        { key: 'sup', header: 'Supplier', render: (r) => suppliers.find((s) => s.id === r.supplierId)?.name ?? r.supplierId },
        { key: 'date', header: 'Order Date', render: (r) => formatDate(r.orderDate) },
        { key: 'exp', header: 'Expected', render: (r) => formatDate(r.expectedDate) },
        { key: 'tot', header: 'Total', align: 'right', render: (r) => <strong className="font-mono">{formatINR(r.totalPaise)}</strong> },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function AssetsPage() {
  const assets = useLiveQuery(() => db.assets.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Asset Register" description="Fixed institutional assets, locations, warranty dates, and allocations." />
      <DataTable title="Assets" exportFilename="asset-register" rows={assets} columns={[
        { key: 'code', header: 'Asset ID', exportValue: (r) => r.assetCode, render: (r) => <span className="font-mono text-xs">{r.assetCode}</span> },
        { key: 'name', header: 'Asset Name', exportValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'cat', header: 'Category', exportValue: (r) => r.category, render: (r) => r.category },
        { key: 'loc', header: 'Location', render: (r) => r.location },
        { key: 'val', header: 'Purchase Value', align: 'right', exportValue: (r) => r.purchaseValuePaise / 100, render: (r) => <span className="font-mono text-xs">{formatINR(r.purchaseValuePaise)}</span> },
        { key: 'cond', header: 'Condition', render: (r) => <StatusBadge status={r.condition} /> },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}
