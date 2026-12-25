import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { todayISODate } from '@/utils/format';

export function usePropertyScope() {
  const selectedPropertyId = useAppStore((s) => s.selectedPropertyId);
  const properties = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const activeProperty =
    properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
  const propertyId = selectedPropertyId === 'all' ? 'all' : activeProperty?.id ?? 'prop-poeage-erode';
  const businessDate = activeProperty?.businessDate ?? todayISODate();

  return {
    properties,
    activeProperty,
    propertyId,
    businessDate,
    isAllProperties: propertyId === 'all',
    propertyName:
      propertyId === 'all'
        ? 'All Properties (Poeage Group)'
        : activeProperty?.name ?? 'Poeage Grand Erode',
  };
}
