import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { hasModulePermission } from '@/config/permissions';
import { DEFAULT_APP_SETTINGS, DEFAULT_HOSPITAL_PROFILE } from '@/database/seed/seedConstants';
import { useUIStore } from '@/stores/uiStore';
import type { Capability, ModuleKey } from '@/types/permissions';

export function useAppContext() {
  const activeRole = useUIStore((s) => s.activeRole);
  const activeDemoUserName = useUIStore((s) => s.activeDemoUserName);
  const selectedBranchId = useUIStore((s) => s.selectedBranchId);

  const settings = useLiveQuery(() => db.appSettings.get('singleton'), []);
  const hospitalProfile = useLiveQuery(() => db.hospitalProfiles.get('singleton'), []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);

  const resolvedSettings = settings ?? DEFAULT_APP_SETTINGS;
  const resolvedProfile = hospitalProfile ?? DEFAULT_HOSPITAL_PROFILE;

  const can = (module: ModuleKey, capability: Capability = 'view') =>
    hasModulePermission(resolvedSettings.permissionsMatrix, activeRole, module, capability);

  const effectiveBranchId =
    selectedBranchId && selectedBranchId !== 'all'
      ? selectedBranchId
      : branches.find((b) => b.isPrimary)?.id ?? branches[0]?.id ?? 'br-erode';

  return {
    settings: resolvedSettings,
    hospitalProfile: resolvedProfile,
    branches,
    selectedBranchId,
    effectiveBranchId,
    activeRole,
    actor: {
      name: activeDemoUserName,
      role: activeRole,
    },
    can,
  };
}
