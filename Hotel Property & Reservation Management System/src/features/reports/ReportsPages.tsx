import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { calculateHospitalityKPIs } from '@/domain/calculations/hospitality';
import { PageHeader, KpiCard } from '@/components/shared/PagePrimitives';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { formatINR, formatPercent } from '@/utils/format';
import { BedDouble, IndianRupee, Percent, TrendingUp } from 'lucide-react';

export function ReportsPage({ mode = 'all' }: { mode?: 'all' | 'revenue' | 'occupancy' }) {
  const { propertyId, propertyName, isAllProperties } = usePropertyScope();

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(a: T[]) => isAllProperties ? a : a.filter((x) => x.propertyId === propertyId);
    const [rooms, roomTypes, stays, reservations, charges, payments] = await Promise.all([
      db.rooms.toArray(),
      db.roomTypes.toArray(),
      db.stays.toArray(),
      db.reservations.toArray(),
      db.folioCharges.toArray(),
      db.payments.toArray(),
    ]);
    return {
      rooms: scope(rooms).filter((r) => r.status === 'active'),
      roomTypes: scope(roomTypes),
      stays: scope(stays),
      reservations: scope(reservations),
      charges: scope(charges),
      payments: scope(payments),
    };
  }, [propertyId, isAllProperties]);

  const summary = useMemo(() => {
    if (!data) return null;
    const activeStays = data.stays.filter((s) => s.status === 'active');
    const completedStays = data.stays.filter((s) => s.status === 'checked_out');
    const roomRevenue = data.charges.filter((c) => !c.isCredit && c.category === 'accommodation').reduce((s, c) => s + c.totalAmount, 0);
    const totalCollected = data.payments.filter((p) => p.paymentType === 'payment').reduce((s, p) => s + p.amount, 0);
    const soldNights = activeStays.reduce((s, st) => s + st.nights, 0) + completedStays.reduce((s, st) => s + st.nights, 0);
    const availNights = Math.max(1, data.rooms.length * 14);

    const kpis = calculateHospitalityKPIs({
      availableRoomNights: availNights,
      soldRoomNights: Math.min(availNights, soldNights),
      roomRevenue,
      completedStaysCount: completedStays.length,
      completedStayNights: completedStays.reduce((s, st) => s + st.nights, 0),
      cancelledReservationsCount: data.reservations.filter((r) => r.status === 'cancelled').length,
      totalReservationsCount: data.reservations.length,
      confirmedValue: data.reservations.filter((r) => r.status !== 'cancelled').reduce((s, r) => s + r.totalAmount, 0),
      confirmedCount: data.reservations.filter((r) => r.status !== 'cancelled').length,
    });

    const byRoomType = data.roomTypes.map((rt) => {
      const rtRooms = data.rooms.filter((r) => r.roomTypeId === rt.id).length;
      const rtRes = data.reservations.filter((r) => r.roomTypeId === rt.id && r.status !== 'cancelled');
      const rtRevenue = rtRes.reduce((s, r) => s + r.totalAmount, 0);
      return {
        id: rt.id,
        roomType: rt.name,
        code: rt.code,
        totalRooms: rtRooms,
        bookings: rtRes.length,
        avgRate: rt.baseRate,
        revenue: Math.round(rtRevenue),
      };
    });

    return { roomRevenue, totalCollected, kpis, byRoomType };
  }, [data]);

  const title = mode === 'revenue' ? 'Revenue Reports' : mode === 'occupancy' ? 'Occupancy Reports' : 'Business Intelligence & Reports';

  const cols: SimpleColumn<{ id: string; roomType: string; code: string; totalRooms: number; bookings: number; avgRate: number; revenue: number }>[] = [
    { key: 'code', header: 'Code', className: 'font-mono font-semibold' },
    { key: 'roomType', header: 'Room Type', className: 'font-medium' },
    { key: 'totalRooms', header: 'Inventory', align: 'right' },
    { key: 'bookings', header: 'Reservations', align: 'right' },
    { key: 'avgRate', header: 'Base Rate', align: 'right', render: (r) => formatINR(r.avgRate) },
    { key: 'revenue', header: 'Total Value', align: 'right', render: (r) => formatINR(r.revenue) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={title} description={`${propertyName} • Computed dynamically from persisted IndexedDB records.`} />
      {summary && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard label="Total Room Revenue" value={formatINR(summary.roomRevenue)} icon={IndianRupee} tone="default" />
            <KpiCard label="Total Collected" value={formatINR(summary.totalCollected)} icon={TrendingUp} tone="success" />
            <KpiCard label="Occupancy (14D Est.)" value={formatPercent(summary.kpis.occupancyRate)} icon={Percent} tone="info" />
            <KpiCard label="Avg Length of Stay" value={`${summary.kpis.alos.toFixed(1)} nts`} icon={BedDouble} tone="champagne" />
          </div>

          <Card>
            <CardHeader><CardTitle>Room Type Revenue Performance</CardTitle></CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.byRoomType} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="code" tick={{ fontSize: 11.5, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                  <Bar dataKey="revenue" fill="#205B49" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <DataTable data={summary.byRoomType} columns={cols} exportTitle={title} exportFilename={`poeage-report-${mode}`} />
        </>
      )}
    </div>
  );
}
