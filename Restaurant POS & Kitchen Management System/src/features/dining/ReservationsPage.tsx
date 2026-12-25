import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Plus, UserPlus } from "lucide-react";
import { db, broadcastDataChange } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { formatTime, todayISO, uid } from "@/lib/utils";
import type { TableReservation, WaitingListEntry } from "@/types";

export function ReservationsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    customerName: "",
    contactRef: "",
    guestCount: 4,
    reservationDate: todayISO(),
    startTime: "19:30",
    specialRequest: "",
  });

  const rows = useLiveQuery(
    () =>
      db.reservations
        .toArray()
        .then((r) => r.filter((x) => activeBranchId === "all" || x.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];
  const areas = useLiveQuery(() => db.diningAreas.where("branchId").equals(branchId).toArray(), [branchId]) ?? [];

  const handleSave = async () => {
    if (!form.customerName.trim() || !form.contactRef.trim()) {
      toast.error("Customer name and contact reference are required.");
      return;
    }
    const conflict = rows.find(
      (r) =>
        r.branchId === branchId &&
        r.reservationDate === form.reservationDate &&
        r.startTime === form.startTime &&
        r.status === "confirmed" &&
        r.customerName.toLowerCase() === form.customerName.trim().toLowerCase()
    );
    if (conflict) {
      toast.error("A confirmed reservation already exists for this guest and time.");
      return;
    }
    const now = new Date().toISOString();
    await db.reservations.put({
      id: uid("res"),
      branchId,
      areaId: areas[0]?.id ?? "area_default",
      customerName: form.customerName.trim(),
      contactRef: form.contactRef.trim(),
      guestCount: Number(form.guestCount),
      reservationDate: form.reservationDate,
      startTime: form.startTime,
      durationMinutes: 90,
      specialRequest: form.specialRequest || undefined,
      status: "confirmed",
      createdAt: now,
      updatedAt: now,
    });
    broadcastDataChange("reservations");
    toast.success("Reservation created locally (no external SMS sent).");
    setOpen(false);
    setForm({ customerName: "", contactRef: "", guestCount: 4, reservationDate: todayISO(), startTime: "19:30", specialRequest: "" });
  };

  const columns: ColumnDef<TableReservation>[] = [
    { key: "customer", header: "Guest", sortable: true, sortValue: (r) => r.customerName, render: (r) => <div><div className="font-semibold">{r.customerName}</div><div className="text-[11px] text-muted-foreground">{r.contactRef}</div></div> },
    { key: "date", header: "Date & Time", sortable: true, sortValue: (r) => `${r.reservationDate} ${r.startTime}`, render: (r) => <span className="font-mono-num text-xs">{r.reservationDate} • {r.startTime}</span> },
    { key: "guests", header: "Guests", align: "center", render: (r) => <span className="font-mono-num font-semibold">{r.guestCount}</span> },
    { key: "notes", header: "Special Request", render: (r) => <span className="text-xs text-muted-foreground">{r.specialRequest ?? "—"}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <div className="flex justify-end gap-1">
          {r.status === "confirmed" && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => db.reservations.update(r.id, { status: "seated" })}>
              Seat
            </Button>
          )}
          {r.status !== "cancelled" && r.status !== "seated" && (
            <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => db.reservations.update(r.id, { status: "cancelled" })}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Table Reservations"
        description="Booking calendar records, capacity checks, and conflict prevention."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />New Reservation</Button>}
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search guest or phone..." exportFilename="reservations" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Reservation</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Guest Name</Label><Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} /></div>
            <div><Label>Contact Reference</Label><Input value={form.contactRef} onChange={(e) => setForm({ ...form, contactRef: e.target.value })} placeholder="+91 98..." /></div>
            <div className="grid grid-cols-3 gap-2">
              <div><Label>Guests</Label><Input type="number" min={1} value={form.guestCount} onChange={(e) => setForm({ ...form, guestCount: Number(e.target.value) })} /></div>
              <div><Label>Date</Label><Input type="date" value={form.reservationDate} onChange={(e) => setForm({ ...form, reservationDate: e.target.value })} /></div>
              <div><Label>Time</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
            </div>
            <div><Label>Special Request</Label><Input value={form.specialRequest} onChange={(e) => setForm({ ...form, specialRequest: e.target.value })} placeholder="Window seat, birthday..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Confirm Booking</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function WaitingListPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const [name, setName] = React.useState("");
  const [guests, setGuests] = React.useState(2);
  const [wait, setWait] = React.useState(15);

  const entries = useLiveQuery(
    () =>
      db.waitingList
        .toArray()
        .then((r) => r.filter((x) => activeBranchId === "all" || x.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];

  const addEntry = async () => {
    if (!name.trim()) return toast.error("Enter guest name.");
    const now = new Date().toISOString();
    await db.waitingList.put({
      id: uid("wl"),
      branchId,
      queueNumber: entries.length + 1,
      customerName: name.trim(),
      guestCount: guests,
      arrivalTime: now,
      estimatedWaitMinutes: wait,
      contactRef: "Walk-in",
      status: "waiting",
      createdAt: now,
      updatedAt: now,
    });
    setName("");
    toast.success("Added to waiting queue.");
  };

  const columns: ColumnDef<WaitingListEntry>[] = [
    { key: "q", header: "Queue #", render: (e) => <span className="font-mono-num font-bold text-primary">Q-{e.queueNumber}</span> },
    { key: "name", header: "Guest Name", render: (e) => <span className="font-semibold">{e.customerName}</span> },
    { key: "pax", header: "Guests", align: "center", render: (e) => <span className="font-mono-num">{e.guestCount}</span> },
    { key: "arr", header: "Arrived", render: (e) => <span className="font-mono-num text-xs">{formatTime(e.arrivalTime)}</span> },
    { key: "est", header: "Est. Wait (Staff)", render: (e) => <span className="text-xs">{e.estimatedWaitMinutes} min</span> },
    { key: "status", header: "Status", render: (e) => <StatusBadge status={e.status} /> },
    {
      key: "act",
      header: "Action",
      align: "right",
      render: (e) => (
        <div className="flex justify-end gap-1">
          {e.status === "waiting" && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => db.waitingList.update(e.id, { status: "seated" })}>
              Seat
            </Button>
          )}
          <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => db.waitingList.update(e.id, { status: "cancelled" })}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Waiting List"
        description="Manage walk-in guest queue with staff-entered estimated wait times."
      />
      <div className="flex flex-wrap gap-2 items-end rounded-xl border border-border bg-card p-3.5">
        <div className="flex-1 min-w-[160px]"><Label>Guest Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" /></div>
        <div className="w-24"><Label>Guests</Label><Input type="number" min={1} value={guests} onChange={(e) => setGuests(Number(e.target.value))} /></div>
        <div className="w-28"><Label>Est. Wait (m)</Label><Input type="number" min={1} value={wait} onChange={(e) => setWait(Number(e.target.value))} /></div>
        <Button onClick={addEntry}><UserPlus className="h-4 w-4" />Add to Queue</Button>
      </div>
      <DataTable data={entries} columns={columns} searchPlaceholder="Search queue..." />
    </div>
  );
}
