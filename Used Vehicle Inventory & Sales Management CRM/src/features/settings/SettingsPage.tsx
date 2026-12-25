import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { Button, Card, Field, Input, PageHeader, Select } from '@/components/ui/Primitives';
import type { AppSettings } from '@/types/models';

export function SettingsPage() {
  const saved = useLiveQuery(() => db.settings.get('default'), []);
  const { theme, setTheme, tableDensity, setTableDensity } = useAppStore();
  const [form, setForm] = useState<AppSettings | null>(null);

  useEffect(() => {
    if (saved && !form) setForm(saved);
  }, [saved, form]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    await db.settings.put(form);
    toast.success('Settings saved locally.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Application Settings"
        description="Configure valuation defaults, approval thresholds, demonstration tax rate, appearance, and numbering prefixes."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          {form && (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Company Name">
                  <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                </Field>
                <Field label="Demo Tax Rate (%)">
                  <Input type="number" value={form.demoTaxRate} onChange={(e) => setForm({ ...form, demoTaxRate: Number(e.target.value) })} />
                </Field>
                <Field label="Target Gross Margin (%)">
                  <Input type="number" value={form.targetGrossMarginPct} onChange={(e) => setForm({ ...form, targetGrossMarginPct: Number(e.target.value) })} />
                </Field>
                <Field label="Purchase Approval Threshold (₹)">
                  <Input type="number" value={form.purchaseApprovalThreshold} onChange={(e) => setForm({ ...form, purchaseApprovalThreshold: Number(e.target.value) })} />
                </Field>
                <Field label="Min Margin Approval (%)">
                  <Input type="number" value={form.minMarginApprovalPct} onChange={(e) => setForm({ ...form, minMarginApprovalPct: Number(e.target.value) })} />
                </Field>
                <Field label="Reservation Duration (Days)">
                  <Input type="number" value={form.reservationDurationDays} onChange={(e) => setForm({ ...form, reservationDurationDays: Number(e.target.value) })} />
                </Field>
                <Field label="Stock Ref Prefix">
                  <Input value={form.stockRefPrefix} onChange={(e) => setForm({ ...form, stockRefPrefix: e.target.value })} />
                </Field>
                <Field label="Invoice Prefix">
                  <Input value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm"><Save className="h-3.5 w-3.5" /> Save Configuration</Button>
              </div>
            </form>
          )}
        </Card>

        <Card className="p-4 space-y-3 h-fit">
          <h2 className="text-sm font-heading font-bold">Appearance Preferences</h2>
          <Field label="Theme Mode">
            <Select value={theme} onChange={(e) => setTheme(e.target.value as any)}>
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
              <option value="system">System Default</option>
            </Select>
          </Field>
          <Field label="Table Density">
            <Select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as any)}>
              <option value="compact">Compact (Enterprise)</option>
              <option value="comfortable">Comfortable</option>
            </Select>
          </Field>
        </Card>
      </div>
    </div>
  );
}
