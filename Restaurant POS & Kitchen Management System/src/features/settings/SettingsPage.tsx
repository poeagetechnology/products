import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Database, Download, RotateCcw, Save, Upload } from "lucide-react";
import { db } from "@/database/db";
import { seedDatabaseIfEmpty } from "@/database/seed";
import { exportFullBackupJSON, restoreFromBackupJSON, validateBackupJSON } from "@/services/backup.service";
import { useAppStore } from "@/store/useAppStore";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";
import type { AppSettings } from "@/types";

export function SettingsPage() {
  const { theme, setTheme } = useAppStore();
  const savedSettings = useLiveQuery(() => db.settings.get("global"), []);
  const logs = useLiveQuery(() => db.activityLogs.orderBy("timestamp").reverse().limit(15).toArray(), []) ?? [];
  const [form, setForm] = React.useState<AppSettings | null>(null);
  const [resetOpen, setResetOpen] = React.useState(false);

  React.useEffect(() => {
    if (savedSettings) setForm(savedSettings);
  }, [savedSettings]);

  const handleSave = async () => {
    if (!form) return;
    await db.settings.put(form);
    toast.success("Application settings saved to IndexedDB.");
  };

  const handleBackup = async () => {
    const payload = await exportFullBackupJSON();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poeage-dineflow360-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Full JSON backup downloaded.");
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupJSON(parsed);
      if (!check.valid || !check.payload) {
        toast.error(check.error ?? "Invalid backup file.");
        return;
      }
      await restoreFromBackupJSON(check.payload);
      toast.success("Database restored from backup successfully!");
    } catch {
      toast.error("Failed to parse JSON backup file.");
    }
    e.target.value = "";
  };

  const handleResetDemo = async () => {
    await seedDatabaseIfEmpty(true);
    toast.success("Demo dataset reset to fresh initial state.");
  };

  if (!form) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Settings & Data Management"
        description="Configure restaurant branding, POS/KDS rules, theme, JSON backup/restore, and activity logs."
        actions={<Button onClick={handleSave}><Save className="h-4 w-4" />Save Settings</Button>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Restaurant Profile & Branding</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><Label>Restaurant Name</Label><Input value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} /></div>
            <div><Label>Address</Label><Input value={form.restaurantAddress} onChange={(e) => setForm({ ...form, restaurantAddress: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Phone</Label><Input value={form.restaurantPhone} onChange={(e) => setForm({ ...form, restaurantPhone: e.target.value })} /></div>
              <div><Label>Restaurant Type</Label><Input value={form.restaurantType} onChange={(e) => setForm({ ...form, restaurantType: e.target.value })} /></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">POS, Billing & Kitchen Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Theme Mode</Label>
                <Select value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark" | "system")}>
                  <option value="light">Warm Light</option>
                  <option value="dark">Culinary Dark</option>
                  <option value="system">System</option>
                </Select>
              </div>
              <div>
                <Label>Rounding Mode</Label>
                <Select value={form.roundingMode} onChange={(e) => setForm({ ...form, roundingMode: e.target.value as AppSettings["roundingMode"] })}>
                  <option value="nearest_rupee">Nearest Rupee</option>
                  <option value="nearest_50_paise">Nearest 50 Paise</option>
                  <option value="none">No Rounding</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>KOT Delay Warning (min)</Label><Input type="number" min={5} value={form.kotDelayWarningMinutes} onChange={(e) => setForm({ ...form, kotDelayWarningMinutes: Number(e.target.value) })} /></div>
              <div><Label>Takeaway Packaging (₹)</Label><Input type="number" min={0} value={form.packagingChargeDefault} onChange={(e) => setForm({ ...form, packagingChargeDefault: Number(e.target.value) })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Loyalty Earn / ₹100</Label><Input type="number" min={0} value={form.loyaltyEarnPer100} onChange={(e) => setForm({ ...form, loyaltyEarnPer100: Number(e.target.value) })} /></div>
              <div>
                <Label>Receipt Template</Label>
                <Select value={form.receiptTemplate} onChange={(e) => setForm({ ...form, receiptTemplate: e.target.value as AppSettings["receiptTemplate"] })}>
                  <option value="80mm">80mm Thermal</option>
                  <option value="58mm">58mm Thermal</option>
                  <option value="a4">A4 Invoice</option>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Database className="h-4 w-4 text-primary" />Local Backup, Restore & Reset</CardTitle>
            <CardDescription>All data resides in your browser's local IndexedDB database.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2.5">
            <Button variant="outline" onClick={handleBackup}><Download className="h-4 w-4" />Download JSON Backup</Button>
            <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted">
              <Upload className="h-4 w-4" />
              Restore Backup
              <input type="file" accept="application/json" className="hidden" onChange={handleRestore} />
            </label>
            <Button variant="destructive" onClick={() => setResetOpen(true)}><RotateCcw className="h-4 w-4" />Reset Demo Data</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent Activity Logs</CardTitle></CardHeader>
          <CardContent className="max-h-[220px] overflow-y-auto space-y-2 text-xs">
            {logs.map((l) => (
              <div key={l.id} className="border-b border-border/60 pb-1.5 last:border-0">
                <div className="flex justify-between font-medium"><span>{l.action} • {l.module}</span><span className="text-muted-foreground font-mono-num">{formatDateTime(l.timestamp)}</span></div>
                <div className="text-muted-foreground">{l.description}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset All Demonstration Data?"
        description="This clears your local IndexedDB database and re-seeds the initial Poeage Spice & Stone demonstration dataset."
        confirmLabel="Reset Data"
        destructive
        onConfirm={handleResetDemo}
      />
    </div>
  );
}
