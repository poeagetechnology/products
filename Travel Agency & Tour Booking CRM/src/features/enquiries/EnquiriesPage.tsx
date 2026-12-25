import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Route } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { ENQUIRY_STATUSES, TRAVEL_CATEGORIES, type TravelCategory } from '@/config/constants';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { addDaysISO, formatDate, formatINR, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { Enquiry } from '@/types/models';
import { toast } from 'sonner';

export const EnquiriesPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const destinations = useLiveQuery(() => db.destinations.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];

  const [form, setForm] = useState({
    customerId: 'cus-1',
    destination: 'Munnar',
    originCity: 'Erode',
    travelCategory: 'Family Holiday' as TravelCategory,
    startDate: addDaysISO(toISODate(), 21),
    endDate: addDaysISO(toISODate(), 25),
    adults: 2,
    children: 0,
    infants: 0,
    accommodationCategory: '3-Star Standard',
    mealPlan: 'MAP (Breakfast & Dinner)',
    transportPreference: 'Private AC Innova',
    budgetMax: 60000,
    specialRequirements: '',
  });

  const filtered = useMemo(() => {
    const base = branchId === 'all' ? enquiries : enquiries.filter((e) => e.branchId === branchId);
    return statusFilter === 'all' ? base : base.filter((e) => e.status === statusFilter);
  }, [enquiries, branchId, statusFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cus = customers.find((c) => c.id === form.customerId);
    if (!cus) return toast.error('Please select a customer.');
    const ref = await nextReference('enquiry');
    const now = new Date().toISOString();
    await db.enquiries.add({
      id: uid('enq'),
      referenceNumber: ref,
      branchId: branchId === 'all' ? cus.branchId : branchId,
      customerId: cus.id,
      customerName: cus.name,
      destination: form.destination,
      alternativeDestinations: '',
      originCity: form.originCity,
      travelCategory: form.travelCategory,
      startDate: form.startDate,
      endDate: form.endDate,
      flexibleDates: true,
      adults: form.adults,
      children: form.children,
      infants: form.infants,
      accommodationCategory: form.accommodationCategory,
      mealPlan: form.mealPlan,
      transportPreference: form.transportPreference,
      sightseeingPreferences: '',
      budgetMin: Math.round(form.budgetMax * 0.8),
      budgetMax: form.budgetMax,
      specialRequirements: form.specialRequirements,
      assignedConsultantId: cus.assignedConsultantId,
      status: 'Open',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Enquiry ${ref} created.`);
    setModalOpen(false);
  };

  const empName = (id: string) => employees.find((e) => e.id === id)?.name || 'Unassigned';

  const columns: ColumnDef<Enquiry>[] = [
    { accessorKey: 'referenceNumber', header: 'Enquiry #', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'destination', header: 'Destination' },
    { accessorKey: 'travelCategory', header: 'Category' },
    { accessorKey: 'originCity', header: 'Origin' },
    {
      id: 'dates',
      header: 'Travel Dates',
      cell: ({ row }) => <span className="tabular-nums text-xs">{formatDate(row.original.startDate)} – {formatDate(row.original.endDate)}</span>,
    },
    {
      id: 'pax',
      header: 'Pax',
      cell: ({ row }) => <span className="tabular-nums">{row.original.adults}A / {row.original.children}C</span>,
    },
    {
      accessorKey: 'budgetMax',
      header: 'Max Budget',
      cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span>,
    },
    { accessorKey: 'assignedConsultantId', header: 'Consultant', cell: ({ row }) => empName(row.original.assignedConsultantId) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/itineraries?enquiry=${row.original.id}`);
          }}
        >
          <Route className="h-3.5 w-3.5" /> Plan Itinerary
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Travel Enquiries"
        subtitle="Capture detailed travel requirements and transition directly into custom itineraries and quotations."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Enquiry
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search enquiries..."
        toolbarExtra={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
            <option value="all">All Statuses</option>
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Travel Enquiry" size="lg">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Customer *</Label>
              <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.referenceNumber})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Preferred Destination</Label>
              <Select value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })}>
                {destinations.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Origin City</Label>
              <Input value={form.originCity} onChange={(e) => setForm({ ...form, originCity: e.target.value })} />
            </div>
            <div>
              <Label>Travel Category</Label>
              <Select value={form.travelCategory} onChange={(e) => setForm({ ...form, travelCategory: e.target.value as TravelCategory })}>
                {TRAVEL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <Label>Return Date</Label>
              <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
            <div>
              <Label>Adults / Children</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" min={1} value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} />
                <Input type="number" min={0} value={form.children} onChange={(e) => setForm({ ...form, children: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <Label>Max Budget (INR)</Label>
              <Input type="number" min={0} value={form.budgetMax} onChange={(e) => setForm({ ...form, budgetMax: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Accommodation Category</Label>
              <Input value={form.accommodationCategory} onChange={(e) => setForm({ ...form, accommodationCategory: e.target.value })} />
            </div>
            <div>
              <Label>Meal Plan</Label>
              <Input value={form.mealPlan} onChange={(e) => setForm({ ...form, mealPlan: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Special Requirements</Label>
            <Textarea rows={2} value={form.specialRequirements} onChange={(e) => setForm({ ...form, specialRequirements: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Enquiry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
