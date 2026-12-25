import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import type { Supplier } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const SuppliersPage: React.FC = () => {
  const { actor, can, effectiveBranchId } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Pharmaceuticals');
  const [contactPerson, setContactPerson] = useState('');
  const [city, setCity] = useState('Erode');

  const suppliers = useLiveQuery(() => db.suppliers.toArray(), [], []);
  if (!suppliers) return <LoadingSkeleton rows={5} />;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const now = new Date().toISOString();
    const sup: Supplier = {
      id: crypto.randomUUID(),
      code: `SUP-${String(suppliers.length + 1).padStart(3, '0')}`,
      name: name.trim(),
      category,
      contactPerson: contactPerson || 'Demo Contact',
      phone: '+91 94XXX XX000',
      email: `vendor.${suppliers.length + 1}@example.com`,
      city,
      state: 'Tamil Nadu',
      paymentTerms: 'Net 30 Days (Demo)',
      outstandingBalancePaise: 0,
      branchId: effectiveBranchId,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.suppliers.add(sup);
    toast.success(`Added supplier ${sup.name}`);
    setNewOpen(false);
    setName('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Suppliers Directory"
        description="Fictional medical and general hospital suppliers using masked demo contacts and example.com emails."
        actions={
          can('suppliers', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> Add Supplier
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">ID</th><th className="py-2 text-left">Supplier Name</th><th className="py-2 text-left">Category</th><th className="py-2 text-left">City</th><th className="py-2 text-right">Outstanding</th><th className="py-2 text-left">Status</th></tr></thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td className="py-2 font-mono">{s.code}</td>
                  <td className="py-2 font-medium">{s.name}</td>
                  <td className="py-2">{s.category}</td>
                  <td className="py-2">{s.city}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(s.outstandingBalancePaise)}</td>
                  <td className="py-2"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Add Fictional Supplier</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div><Label required>Fictional Company Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Pharmaceuticals">Pharmaceuticals</option>
                <option value="Medical Consumables">Medical Consumables</option>
                <option value="General & Equipment">General & Equipment</option>
              </Select>
            </div>
            <div><Label>Contact Person</Label><Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} /></div>
            <div><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Save Supplier</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
