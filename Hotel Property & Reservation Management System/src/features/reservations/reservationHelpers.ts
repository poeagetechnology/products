import { db } from '@/database/db';
import { logActivity } from '@/domain/services/pmsService';
import type { ReservationStatus } from '@/types/models';

export async function updateDocStatus(
  reservationId: string,
  newStatus: ReservationStatus,
  reason?: string
): Promise<void> {
  const res = await db.reservations.get(reservationId);
  if (!res) return;
  const now = new Date().toISOString();
  await db.reservations.update(reservationId, {
    status: newStatus,
    cancellationReason: newStatus === 'cancelled' || newStatus === 'no_show' ? reason : res.cancellationReason,
    updatedAt: now,
  });
  await logActivity({
    propertyId: res.propertyId,
    businessDate: res.checkInDate,
    module: 'Reservations',
    action: `Status → ${newStatus}`,
    reference: res.referenceNumber,
    description: `${res.guestName} reservation changed from ${res.status} to ${newStatus}. ${reason ?? ''}`,
    linkPath: '/reservations',
  });
}
