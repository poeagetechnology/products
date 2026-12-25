import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, Upload, RotateCcw, Save } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { ensureSeeded } from '@/database/seed'
import { BRAND } from '@/config/brand'
import { useAppStore } from '@/store/useAppStore'
import { exportDatabaseBackup, downloadBackupFile, validateBackupPayload, restoreDatabaseBackup } from '@/services/backup.service'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable } from '@/components/tables/DataTable'
import { formatDateTime } from '@/utils/format'
import type { ActivityLog } from '@/types/erp'

export function SettingsPage({ mode = 'general' }: { mode?: 'general' | 'logs' | 'backup' }) {
  const { theme, setTheme, tableDensity, setTableDensity } = useAppStore()
  const institution = useLiveQuery(() => db.institutions.get(BRAND.defaultInstitution.id), [])
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) || []
  const [instName, setInstName] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSaveInstitution = async () => {
    if (!institution) return
    await db.institutions.update(institution.id, {
      name: instName || institution.name,
      updatedAt: new Date().toISOString(),
    })
    toast.success('Institution profile updated.')
  }

  const handleBackup = async () => {
    setBusy(true)
    try {
      const payload = await exportDatabaseBackup()
      downloadBackupFile(payload)
      toast.success('Complete JSON backup downloaded.')
    } finally {
      setBusy(false)
    }
  }

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const check = validateBackupPayload(parsed)
      if (!check.valid || !check.payload) {
        return toast.error(check.error || 'Invalid backup file.')
      }
      setBusy(true)
      await restoreDatabaseBackup(check.payload)
      toast.success('Backup restored successfully! Reloading...')
      setTimeout(() => window.location.reload(), 800)
    } catch {
      toast.error('Failed to parse or restore backup file.')
    } finally {
      setBusy(false)
    }
  }

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all local data back to the original seeded demonstration dataset?')) return
    setBusy(true)
    try {
      await ensureSeeded(true)
      toast.success('Demo dataset reset cleanly.')
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'logs') {
    const cols: ColumnDef<ActivityLog, any>[] = [
      { accessorKey: 'timestamp', header: 'Time', cell: (i) => <span className="font-numeric">{formatDateTime(i.getValue())}</span> },
      { accessorKey: 'user', header: 'User' },
      { accessorKey: 'role', header: 'Role' },
      { accessorKey: 'module', header: 'Module' },
      { accessorKey: 'action', header: 'Action', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'description', header: 'Description' },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Activity Logs" subtitle="Local demonstration activity history (not a tamper-proof security audit system)" />
        <DataTable data={logs} columns={cols} searchPlaceholder="Search activity logs..." exportFilename="poeage-activity-logs" />
      </div>
    )
  }

  if (mode === 'backup') {
    return (
      <div className="space-y-4">
        <PageHeader title="Backup, Restore & Demo Reset" subtitle="Complete JSON export and validated restoration of local IndexedDB storage" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="erp-card p-5 space-y-3">
            <h3 className="text-sm font-bold">Export JSON Backup</h3>
            <p className="text-xs text-[var(--text-secondary)]">Download all tables, settings, and relationships as a versioned JSON archive.</p>
            <button type="button" disabled={busy} onClick={handleBackup} className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-4 py-2 text-xs font-medium text-white cursor-pointer disabled:opacity-50">
              <Download className="h-3.5 w-3.5" /> Export Backup
            </button>
          </div>

          <div className="erp-card p-5 space-y-3">
            <h3 className="text-sm font-bold">Restore from Backup</h3>
            <p className="text-xs text-[var(--text-secondary)]">Select a valid Poeage Campus360 JSON backup file to restore local records.</p>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-4 py-2 text-xs font-medium cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Choose Backup JSON
              <input type="file" accept="application/json" onChange={handleRestore} className="hidden" />
            </label>
          </div>

          <div className="erp-card p-5 space-y-3 border-rose-200 dark:border-rose-900">
            <h3 className="text-sm font-bold text-rose-600">Reset Demo Data</h3>
            <p className="text-xs text-[var(--text-secondary)]">Clear all local modifications and regenerate the deterministic seeded college dataset.</p>
            <button type="button" disabled={busy} onClick={handleResetDemo} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white cursor-pointer disabled:opacity-50">
              <RotateCcw className="h-3.5 w-3.5" /> Reset Dataset
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Institution & Appearance Settings" subtitle="Configure institution branding, theme preferences, and table density" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="erp-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Institution Profile</h3>
          <div>
            <label className="text-xs text-[var(--text-secondary)]">Institution Name</label>
            <input
              defaultValue={institution?.name || BRAND.defaultInstitution.name}
              onChange={(e) => setInstName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs"
            />
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">Address: {institution?.address || BRAND.defaultInstitution.address}</p>
          <button type="button" onClick={handleSaveInstitution} className="inline-flex items-center gap-1.5 rounded-lg bg-[#193B60] px-4 py-2 text-xs font-medium text-white cursor-pointer">
            <Save className="h-3.5 w-3.5" /> Save Institution
          </button>
        </div>

        <div className="erp-card p-5 space-y-4">
          <h3 className="text-sm font-bold">Appearance Preferences</h3>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Theme Mode</label>
            <div className="mt-2 flex gap-2">
              {(['light', 'dark', 'system'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`rounded-lg border px-3 py-1.5 text-xs capitalize cursor-pointer ${theme === t ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300' : 'border-[var(--border)]'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Table Density</label>
            <div className="mt-2 flex gap-2">
              {(['compact', 'comfortable'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTableDensity(d)}
                  className={`rounded-lg border px-3 py-1.5 text-xs capitalize cursor-pointer ${tableDensity === d ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300' : 'border-[var(--border)]'}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
