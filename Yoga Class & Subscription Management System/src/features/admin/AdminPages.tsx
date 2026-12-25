import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { Bell, CheckCheck, Download, RotateCcw, Sun, Moon, ExternalLink } from 'lucide-react'
import { db } from '@/database/db'
import { ensureDatabaseSeeded } from '@/database/seed/seedData'
import { BRAND } from '@/config/brand'
import { useAppStore } from '@/stores/appStore'
import { formatDateTime } from '@/utils/format'
import { OfficialLogo, PoweredByAttribution } from '@/components/layout/Logo'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, Button, StatusBadge, Input, Label } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { StudioDocument, ActivityLog } from '@/types/models'

export function NotificationsPage() {
  const notifs = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? []

  const markAllRead = async () => {
    await db.transaction('rw', db.notifications, async () => {
      await db.notifications.toCollection().modify({ isRead: true, status: 'Read' })
    })
    toast.success('All notifications marked as read.')
  }

  const toggleRead = async (id: string, isRead: boolean) => {
    await db.notifications.update(id, { isRead: !isRead, status: !isRead ? 'Read' : 'Unread' })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications Centre"
        description="Local demonstration operational alerts. No SMS, WhatsApp, or email messages are sent."
        actions={<Button variant="outline" onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />
      <Card>
        <CardContent className="divide-y divide-[var(--border-color)]">
          {notifs.map((n) => (
            <div key={n.id} className={`py-3 flex flex-wrap items-start justify-between gap-3 ${!n.isRead ? 'bg-[var(--primary)]/4 -mx-5 px-5' : ''}`}>
              <div className="flex items-start gap-3">
                <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${!n.isRead ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'}`} />
                <div>
                  <p className={`text-sm ${!n.isRead ? 'font-semibold' : 'font-medium'}`}>{n.title}</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">{n.ref} • {formatDateTime(n.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={n.priority} />
                <Button size="sm" variant="ghost" onClick={() => toggleRead(n.id, n.isRead)}>
                  {n.isRead ? 'Unread' : 'Mark Read'}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

export function DocumentsPage() {
  const docs = useLiveQuery(() => db.documents.toArray(), []) ?? []
  const columns: Column<StudioDocument>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'title', header: 'Document Title', accessor: (r) => r.title, render: (r) => <span className="font-medium">{r.title}</span> },
    { key: 'cat', header: 'Category', accessor: (r) => r.category },
    { key: 'file', header: 'File Name', accessor: (r) => r.fileName, mono: true },
    { key: 'size', header: 'Size', accessor: (r) => `${Math.round(r.sizeBytes / 1024)} KB` },
    { key: 'ver', header: 'Ver', accessor: (r) => `v${r.version}` },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Document Library" description="Centralized local studio document records stored inside IndexedDB." />
      <DataTable title="Documents" data={docs} columns={columns} exportFilename="poeage-yoga-documents" />
    </div>
  )
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) ?? []
  const columns: Column<ActivityLog>[] = [
    { key: 'time', header: 'Timestamp', accessor: (r) => r.timestamp, render: (r) => formatDateTime(r.timestamp), mono: true },
    { key: 'user', header: 'Demo User', accessor: (r) => r.userName },
    { key: 'module', header: 'Module', accessor: (r) => r.module },
    { key: 'ref', header: 'Record Ref', accessor: (r) => r.recordRef, mono: true },
    { key: 'action', header: 'Action', accessor: (r) => r.action, render: (r) => <StatusBadge status={r.action} /> },
    { key: 'summary', header: 'Summary', accessor: (r) => r.summary },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Local Activity History" description="Local demonstration log of studio operations (not a regulatory audit trail)." />
      <DataTable title="Activity History" data={logs} columns={columns} exportFilename="poeage-yoga-activity" />
    </div>
  )
}

export function SettingsPage() {
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)
  const [resetText, setResetText] = useState('')
  const [resetting, setResetting] = useState(false)

  const handleBackup = async () => {
    const dump: Record<string, unknown> = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      app: BRAND.fullName,
      tables: {},
    }
    const tablesObj: Record<string, unknown[]> = {}
    for (const table of db.tables) {
      tablesObj[table.name] = await table.toArray()
    }
    dump.tables = tablesObj
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `poeage-yoga-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('JSON backup downloaded successfully.')
  }

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Please type RESET in capital letters to confirm.')
      return
    }
    setResetting(true)
    try {
      await ensureDatabaseSeeded(true)
      setResetText('')
      toast.success('Demo database has been reset to fresh fictional records.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="Settings & Data Management" description="Configure studio appearance, backup/restore local IndexedDB data, or reset demonstration records." />

      <Card>
        <CardHeader><CardTitle>Appearance &amp; Theme</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button variant={theme === 'light' ? 'primary' : 'outline'} onClick={() => setTheme('light')}>
            <Sun className="h-4 w-4" /> Light Theme (Default)
          </Button>
          <Button variant={theme === 'dark' ? 'primary' : 'outline'} onClick={() => setTheme('dark')}>
            <Moon className="h-4 w-4" /> Dark Theme
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Local Database Backup</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-[var(--text-secondary)]">
            All data is stored locally in your browser's IndexedDB. Export a versioned JSON backup before clearing browser storage or resetting demo data.
          </p>
          <Button variant="outline" onClick={handleBackup}>
            <Download className="h-4 w-4" /> Download Full JSON Backup
          </Button>
        </CardContent>
      </Card>

      <Card className="border-[var(--error)]/40">
        <CardHeader><CardTitle className="text-[var(--error)]">Reset Demo Data</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Type <strong>RESET</strong> below to wipe current local modifications and re-seed fresh fictional demonstration data.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="max-w-xs flex-1">
              <Label>Confirmation</Label>
              <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
            </div>
            <Button variant="danger" disabled={resetting || resetText.trim() !== 'RESET'} onClick={handleReset}>
              <RotateCcw className="h-4 w-4" /> {resetting ? 'Resetting…' : 'Reset Demo Data'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Help & About Software" description="Official product identity, attribution, and frontend-only demonstration disclosures." />
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-[12px] bg-white border border-[var(--border-color)] p-2 flex items-center justify-center shrink-0">
            <OfficialLogo className="h-full w-full" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">{BRAND.fullName}</h2>
            <p className="text-sm text-[var(--primary)] font-medium">{BRAND.tagline}</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">Version {BRAND.version} • Developed by {BRAND.company}</p>
          </div>
        </div>

        <div className="text-sm text-[var(--text-secondary)] space-y-2 border-t border-[var(--border-color)] pt-4">
          <p><strong>Company Tagline:</strong> {BRAND.companyTagline}</p>
          <p><strong>Default Currency:</strong> {BRAND.currency} ({BRAND.currencySymbol}) • <strong>Timezone:</strong> {BRAND.timezone} • <strong>Date Format:</strong> DD/MM/YYYY</p>
          <p>
            <strong>Official Website:</strong>{' '}
            <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] underline inline-flex items-center gap-1">
              {BRAND.websiteUrl} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </p>
        </div>

        <div className="rounded-[10px] bg-[var(--secondary)] p-4 text-xs text-[var(--text-secondary)] space-y-1.5">
          <p className="font-semibold text-[var(--text-primary)]">Demonstration &amp; Wellness Limitations</p>
          <p>• {BRAND.demoDisclosure}</p>
          <p>• No real payment gateway, SMS/WhatsApp/Email delivery, live video broadcast, or backend database is connected.</p>
          <p>• This software is a yoga business administration demonstration — not a medical, diagnostic, or automated yoga therapy system.</p>
          <p>• Simulated role switching is for demonstration only and does not represent production authentication.</p>
        </div>

        <div className="pt-2 border-t border-[var(--border-color)]">
          <PoweredByAttribution />
        </div>
      </Card>
    </div>
  )
}
