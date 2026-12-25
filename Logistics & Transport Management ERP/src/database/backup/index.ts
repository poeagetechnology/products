import { db } from '@/database/db'

export interface BackupPayload {
  app: 'Poeage FreightFlow'
  schemaVersion: number
  exportedAt: string
  tables: Record<string, unknown[]>
}

export async function createBackupPayload(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {}
  for (const table of db.tables) {
    tables[table.name] = await table.toArray()
  }
  return {
    app: 'Poeage FreightFlow',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    tables,
  }
}

export function validateBackupPayload(data: unknown): { valid: boolean; error?: string; tableCount?: number; recordCount?: number } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Invalid JSON backup structure.' }
  }
  const obj = data as Partial<BackupPayload>
  if (obj.app !== 'Poeage FreightFlow') {
    return { valid: false, error: 'Backup file does not belong to Poeage FreightFlow.' }
  }
  if (obj.schemaVersion !== 1) {
    return { valid: false, error: `Unsupported schema version: ${String(obj.schemaVersion)}` }
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Missing tables payload.' }
  }
  const tableNames = Object.keys(obj.tables)
  let recordCount = 0
  for (const name of tableNames) {
    const rows = obj.tables[name]
    if (!Array.isArray(rows)) {
      return { valid: false, error: `Table "${name}" is not a valid array.` }
    }
    recordCount += rows.length
  }
  return { valid: true, tableCount: tableNames.length, recordCount }
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const incoming = payload.tables[table.name]
      if (Array.isArray(incoming)) {
        await table.clear()
        if (incoming.length > 0) {
          await table.bulkPut(incoming as never[])
        }
      }
    }
  })
}
