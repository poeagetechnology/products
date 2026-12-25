import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Save } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { PageHeader } from '@/components/ui/PageHeader'
import type { AppSettings } from '@/types'

export function SettingsPage() {
  const existing = useLiveQuery(() => db.settings.get('default-settings'), [], undefined)
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)
  const [form, setForm] = useState<AppSettings | null>(null)

  useEffect(() => {
    if (existing && !form) setForm(existing)
  }, [existing, form])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    await db.settings.put({ ...form, updatedAt: new Date().toISOString() })
    toast.success('Application settings saved locally.')
  }

  if (!form) return null

  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader
        title="System Settings"
        badge="Persistent"
        subtitle="Configure business profile, volumetric factors, taxes, turnaround buffers, and appearance. Historical records remain unchanged."
      />

      <form onSubmit={handleSave} className="space-y-4">
        <div className="poeage-card p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[13px]">
          <h3 className="font-display text-[17px] font-semibold md:col-span-2">Business Profile (Demo)</h3>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Company Name</span>
            <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]" />
          </label>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Business Hours</span>
            <input value={form.businessHours} onChange={(e) => setForm({ ...form, businessHours: e.target.value })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]" />
          </label>
          <label className="block md:col-span-2">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Address Placeholder</span>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]" />
          </label>
        </div>

        <div className="poeage-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3.5 text-[13px]">
          <h3 className="font-display text-[17px] font-semibold md:col-span-3">Freight Pricing &amp; Fleet Rules</h3>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Volumetric Factor (kg/m³)</span>
            <input type="number" step="0.01" value={form.defaultVolumetricFactor} onChange={(e) => setForm({ ...form, defaultVolumetricFactor: Number(e.target.value) })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
          </label>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Default Demo Tax (%)</span>
            <input type="number" step="0.5" value={form.defaultTaxRatePercent} onChange={(e) => setForm({ ...form, defaultTaxRatePercent: Number(e.target.value) })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
          </label>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Turnaround Buffer (min)</span>
            <input type="number" value={form.turnaroundBufferMinutes} onChange={(e) => setForm({ ...form, turnaroundBufferMinutes: Number(e.target.value) })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
          </label>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Theme Mode</span>
            <select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]">
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
              <option value="system">System Default</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">Invoice Prefix</span>
            <input value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono-id" />
          </label>
          <label className="block">
            <span className="text-[11.5px] text-[var(--color-text-muted)]">LR Prefix</span>
            <input value={form.lrPrefix} onChange={(e) => setForm({ ...form, lrPrefix: e.target.value })} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] font-mono-id" />
          </label>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center gap-1.5 h-9 px-5 rounded-md bg-[#C95618] hover:bg-[#A84412] text-white text-[13px] font-medium cursor-pointer">
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </form>
    </div>
  )
}
