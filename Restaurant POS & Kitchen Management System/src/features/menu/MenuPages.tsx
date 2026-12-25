import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { db } from "@/database/db";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { formatINR, uid } from "@/lib/utils";
import type { MenuCategory, MenuItem } from "@/types";

export function MenuItemsPage() {
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    localName: "",
    categoryId: "cat_south",
    dietary: "veg" as MenuItem["dietary"],
    basePrice: 120,
    prepTimeMinutes: 10,
  });

  const items = useLiveQuery(() => db.menuItems.toArray(), []) ?? [];
  const categories = useLiveQuery(() => db.menuCategories.orderBy("displayOrder").toArray(), []) ?? [];
  const stations = useLiveQuery(() => db.kitchenStations.toArray(), []) ?? [];

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error("Dish name is required.");
    const now = new Date().toISOString();
    await db.menuItems.put({
      id: uid("item"),
      code: `MNU-${String(items.length + 1).padStart(3, "0")}`,
      name: form.name.trim(),
      localName: form.localName || undefined,
      categoryId: form.categoryId,
      description: `Prepared fresh to order.`,
      dietary: form.dietary,
      basePrice: Number(form.basePrice),
      taxGroupId: "tax_gst5",
      variations: [],
      modifierGroupIds: ["mod_spice"],
      stationId: stations[0]?.id ?? "st_br_salem_1",
      prepTimeMinutes: Number(form.prepTimeMinutes),
      requiresKitchen: true,
      availability: "available",
      isBestseller: false,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Added "${form.name}" to the menu.`);
    setOpen(false);
    setForm({ name: "", localName: "", categoryId: "cat_south", dietary: "veg", basePrice: 120, prepTimeMinutes: 10 });
  };

  const toggleSoldOut = async (m: MenuItem) => {
    const next = m.availability === "available" ? "sold_out" : "available";
    await db.menuItems.update(m.id, { availability: next, updatedAt: new Date().toISOString() });
    toast.success(`${m.name} marked ${next.replace("_", " ")}.`);
  };

  const columns: ColumnDef<MenuItem>[] = [
    { key: "code", header: "Code", render: (m) => <span className="font-mono-num text-xs text-muted-foreground">{m.code}</span>, exportValue: (m) => m.code },
    {
      key: "name",
      header: "Dish Name",
      sortable: true,
      sortValue: (m) => m.name,
      render: (m) => (
        <div>
          <div className="font-semibold text-foreground">{m.name}</div>
          {m.localName && <div className="font-tamil text-[11px] text-muted-foreground">{m.localName}</div>}
        </div>
      ),
      exportValue: (m) => m.name,
    },
    { key: "cat", header: "Category", render: (m) => <span className="text-xs">{categories.find((c) => c.id === m.categoryId)?.name ?? "—"}</span> },
    { key: "diet", header: "Diet", render: (m) => <Badge variant={m.dietary === "non_veg" ? "danger" : m.dietary === "egg" ? "warning" : "success"}>{m.dietary.replace("_", " ")}</Badge> },
    { key: "price", header: "Price", align: "right", sortable: true, sortValue: (m) => m.basePrice, render: (m) => <span className="font-mono-num font-bold">{formatINR(m.basePrice)}</span>, exportValue: (m) => m.basePrice },
    { key: "avail", header: "Availability", render: (m) => <StatusBadge status={m.availability} /> },
    {
      key: "act",
      header: "Actions",
      align: "right",
      render: (m) => (
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => toggleSoldOut(m)}>
          {m.availability === "available" ? "Mark Sold Out" : "Set Available"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Menu Items Management"
        description={`${items.length} menu items with Tamil local names, dietary tags, variations, and live availability.`}
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add Menu Item</Button>}
      />
      <DataTable data={items} columns={columns} searchPlaceholder="Search dish, code, Tamil name..." exportFilename="poeage-menu-items" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Menu Item</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Item Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Local Language Name (Tamil)</Label><Input value={form.localName} onChange={(e) => setForm({ ...form, localName: e.target.value })} className="font-tamil" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Category</Label>
                <Select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Dietary</Label>
                <Select value={form.dietary} onChange={(e) => setForm({ ...form, dietary: e.target.value as MenuItem["dietary"] })}>
                  <option value="veg">Vegetarian</option>
                  <option value="vegan">Vegan</option>
                  <option value="egg">Egg</option>
                  <option value="non_veg">Non-Vegetarian</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Base Price (₹)</Label><Input type="number" min={1} value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })} /></div>
              <div><Label>Prep Time (min)</Label><Input type="number" min={1} value={form.prepTimeMinutes} onChange={(e) => setForm({ ...form, prepTimeMinutes: Number(e.target.value) })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Item</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function MenuCategoriesPage() {
  const categories = useLiveQuery(() => db.menuCategories.orderBy("displayOrder").toArray(), []) ?? [];
  const items = useLiveQuery(() => db.menuItems.toArray(), []) ?? [];
  const [name, setName] = React.useState("");

  const addCat = async () => {
    if (!name.trim()) return;
    const now = new Date().toISOString();
    await db.menuCategories.put({
      id: uid("cat"),
      name: name.trim(),
      displayOrder: categories.length + 1,
      availability: "available",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    setName("");
    toast.success("Category added.");
  };

  const cols: ColumnDef<MenuCategory>[] = [
    { key: "ord", header: "Order", render: (c) => <span className="font-mono-num">{c.displayOrder}</span> },
    { key: "name", header: "Category Name", render: (c) => <span className="font-semibold">{c.name}</span> },
    { key: "count", header: "Items", align: "center", render: (c) => <Badge variant="outline">{items.filter((i) => i.categoryId === c.id).length}</Badge> },
    { key: "status", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Menu Categories" description="Organize menu sections displayed in the POS terminal." />
      <div className="flex gap-2 max-w-md">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name..." />
        <Button onClick={addCat}><Plus className="h-4 w-4" />Add</Button>
      </div>
      <DataTable data={categories} columns={cols} searchPlaceholder="Search categories..." />
    </div>
  );
}

export function ModifiersPage() {
  const groups = useLiveQuery(() => db.modifierGroups.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Modifier Groups & Add-ons" description="Customizable options routed to kitchen tickets with pricing." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups.map((g) => (
          <Card key={g.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{g.name}</CardTitle>
                <Badge variant="outline" className="capitalize">{g.selectionType} choice</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {g.options.map((o) => (
                <div key={o.id} className="rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs">
                  <span className="font-medium">{o.name}</span>
                  {o.price > 0 && <span className="ml-1.5 font-mono-num text-primary">+{formatINR(o.price)}</span>}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CombosPage() {
  const combos = useLiveQuery(() => db.combos.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Combos & Meal Packages" description="Bundled meals with explicit component definitions and savings." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {combos.map((c) => (
          <Card key={c.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{c.name}</CardTitle>
                <Badge variant="success" className="font-mono-num">{formatINR(c.comboPrice)}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{c.description}</p>
            </CardHeader>
            <CardContent className="space-y-1 text-xs">
              {c.components.map((comp, i) => (
                <div key={i} className="flex justify-between border-b border-border/60 py-1 last:border-0">
                  <span>{comp.itemName}</span>
                  <span className="font-mono-num text-muted-foreground">× {comp.quantity}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
