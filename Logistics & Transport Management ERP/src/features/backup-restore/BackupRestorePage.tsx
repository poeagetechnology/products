import { useState } from 'react'
import { Download, RotateCcw, Upload, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/ui/PageHeader'
import {
  createBackupPayload,
  restoreBackupPayload,
  validateBackupPayload,
  type BackupPayload,
} from '@/database/backup'
import { resetAndReseedDatabase } from '@/database/seed/seedData'

export function BackupRestorePage() {
  const [resetText, setResetText] = useState('')
  const [busy, setBusy] = useState(false)

  const handleDownloadBackup = async () => {
    setBusy(true)
    try {
      const payload = await createBackupPayload()
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `POEAGE-FreightFlow-Backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('JSON backup exported successfully.')
    } finally {
      setBusy(false)
    }
  }

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const check = validateBackupPayload(parsed)
      if (!check.valid) {
        toast.error(check.error ?? 'Backup validation failed.')
        return
      }
      await restoreBackupPayload(parsed as BackupPayload)
      toast.success(`Restored ${check.recordCount} records across ${check.tableCount} tables.`)
    } catch {
      toast.error('Failed to read or parse backup JSON file.')
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Please type RESET in capital letters to confirm.')
      return
    }
    setBusy(true)
    try {
      await resetAndReseedDatabase()
      setResetText('')
      toast.success('Demonstration data has been reset and reseeded.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title="Backup, Restore & Demo Reset"
        badge="IndexedDB"
        subtitle="Browser-local database tools. Data stays in your browser and is not automatically shared across devices."
      />

      <div className="poeage-card p-5 space-y-3">
        <h2 className="font-display text-[18px] font-semibold">Export Versioned JSON Backup</h2>
        <p className="text-[13px] text-[var(--color-text-secondary)]">
          Downloads all local operational, fleet, custody, finance, settings and activity tables into a validated JSON snapshot.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={handleDownloadBackup}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-[#162638] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Download Backup (.json)
        </button>
      </div>

      <div className="poeage-card p-5 space-y-3">
        <h2 className="font-display text-[18px] font-semibold">Restore from Backup</h2>
        <p className="text-[13px] text-[var(--color-text-secondary)]">
          Validates schema version and record integrity before replacing local records transactionally.
        </p>
        <label className="inline-flex items-center gap-2 h-9 px-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-border)]/40 text-[13px] font-medium cursor-pointer">
          <Upload className="w-4 h-4" /> Select Backup File
          <input type="file" accept="application/json" onChange={handleRestoreFile} className="hidden" />
        </label>
      </div>

      <div className="poeage-card p-5 border-[#C74343]/40 space-y-3">
        <div className="flex items-center gap-2 text-[#C74343]">
          <AlertTriangle className="w-5 h-5" />
          <h2 className="font-display text-[18px] font-semibold">Reset Demonstration Data</h2>
        </div>
        <p className="text-[13px] text-[var(--color-text-secondary)]">
          Clears all local changes and restores the default interconnected demo dataset. Export a backup first if you wish to keep changes. Type <strong>RESET</strong> below to confirm.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            value={resetText}
            onChange={(e) => setResetText(e.target.value)}
            placeholder="Type RESET to confirm"
            className="h-9 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] font-mono-id text-[13px]"
          />
          <button
            type="button"
            disabled={busy || resetText.trim() !== 'RESET'}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#C74343] text-white text-[13px] font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" /> Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  )
}
