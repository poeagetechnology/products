import { db } from '@/database/db'
import { BRAND } from '@/config/brand'

export interface BackupPayload {
  format: 'poeage-campus360-backup'
  appVersion: string
  schemaVersion: number
  exportedAt: string
  recordCounts: Record<string, number>
  data: Record<string, unknown[]>
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const data: Record<string, unknown[]> = {}
  const recordCounts: Record<string, number> = {}

  for (const table of db.tables) {
    const rows = await table.toArray()
    data[table.name] = rows
    recordCounts[table.name] = rows.length
  }

  return {
    format: 'poeage-campus360-backup',
    appVersion: BRAND.version,
    schemaVersion: BRAND.schemaVersion,
    exportedAt: new Date().toISOString(),
    recordCounts,
    data,
  }
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean
  error?: string
  payload?: BackupPayload
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' }
  }
  const obj = raw as Record<string, unknown>
  if (obj.format !== 'poeage-campus360-backup') {
    return { valid: false, error: 'Unrecognized backup format identifier.' }
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BRAND.schemaVersion) {
    return {
      valid: false,
      error: `Unsupported schema version (${String(obj.schemaVersion)}). Expected <= ${BRAND.schemaVersion}.`,
    }
  }
  if (!obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: 'Backup is missing required data section.' }
  }
  return { valid: true, payload: obj as unknown as BackupPayload }
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const incoming = payload.data[table.name]
      if (Array.isArray(incoming)) {
        await table.clear()
        if (incoming.length > 0) {
          await table.bulkAdd(incoming)
        }
      }
    }
  })
}

export function downloadBackupFile(payload: BackupPayload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `poeage-campus360-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
