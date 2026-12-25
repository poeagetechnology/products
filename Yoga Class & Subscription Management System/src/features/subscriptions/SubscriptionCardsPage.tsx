import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { QRCodeSVG } from 'qrcode.react'
import { Printer } from 'lucide-react'
import { db } from '@/database/db'
import { BRAND } from '@/config/brand'
import { formatDate } from '@/utils/format'
import { OfficialLogo, PoweredByAttribution } from '@/components/layout/Logo'
import { PageHeader, Card, Button, StatusBadge, Input } from '@/components/ui/primitives'

export default function SubscriptionCardsPage() {
  const subs = useLiveQuery(() => db.subscriptions.where('status').equals('Active').toArray(), []) ?? []
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const [search, setSearch] = useState('')

  const filtered = subs
    .filter((s) => !search.trim() || `${s.studentName} ${s.ref} ${s.planSnapshot.name}`.toLowerCase().includes(search.toLowerCase()))
    .slice(0, 12)

  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? 'Poeage Yoga Studio'

  return (
    <div className="space-y-5">
      <PageHeader
        title="Digital Student Subscription Cards"
        description="Printable membership cards with harmless local reference QR codes. Not a real-world secure credential."
        actions={
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print Cards
          </Button>
        }
      />

      <div className="max-w-sm no-print">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student or subscription ref…" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((sub) => (
          <Card key={sub.id} className="overflow-hidden print-card border-[var(--primary)]/25">
            <div className="bg-[var(--sidebar-bg)] px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-[8px] bg-white p-1 shrink-0">
                  <OfficialLogo className="h-full w-full" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#F2F7F1] truncate">{BRAND.shortName}</p>
                  <p className="text-[11px] text-[var(--sidebar-muted)] truncate">{branchName(sub.branchId)}</p>
                </div>
              </div>
              <StatusBadge status={sub.status} />
            </div>
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <p className="text-base font-bold text-[var(--text-primary)] truncate">{sub.studentName}</p>
                <p className="text-xs font-mono text-[var(--text-muted)]">{sub.ref}</p>
                <p className="text-xs font-medium text-[var(--primary)]">{sub.planSnapshot.name}</p>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  Valid: {formatDate(sub.activationDate)} – {formatDate(sub.expiryDate)}
                </p>
                <PoweredByAttribution className="pt-2" />
              </div>
              <div className="p-2 bg-white rounded-[8px] border border-[var(--border-color)] shrink-0">
                <QRCodeSVG value={`POEAGE-YOGA-DEMO:${sub.ref}`} size={72} />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
