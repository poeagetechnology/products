import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, Plus, ArrowRightCircle } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import type { Customer, Lead, Quotation, SalesOrder } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader, KpiCard } from '@/components/common/PageHeader';
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { addDaysISO, formatDate, formatINR, nowISO, rupeesToPaise, todayISO } from '@/utils/format';
import { createId } from '@/utils/ids';

/* ===================== LEADS & ENQUIRIES ===================== */
export function LeadsPage() {
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(25);
  const [deliveryDate, setDeliveryDate] = useState(addDaysISO(todayISO(), 21));

  const handleCreate = async () => {
    if (!companyName.trim() || !contactPerson.trim() || qty <= 0) {
      toast.error('Please enter company name, contact person, and positive quantity.');
      return;
    }
    const prod = products.find((p) => p.id === productId) ?? products[0];
    const leadNumber = await nextRef('POEAGE-LD');
    const ts = nowISO();
    const record: Lead = {
      id: createId(),
      leadNumber,
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim(),
      contactPlaceholder: '+91 98XXX XXXXX',
      industryCategory: 'Industrial Equipment Company',
      requiredProductName: prod?.name ?? 'Custom Industrial Assembly',
      productId: prod?.id,
      estimatedQuantity: qty,
      requestedDeliveryDate: deliveryDate,
      estimatedValuePaise: (prod?.sellingPricePaise ?? rupeesToPaise(2500)) * qty,
      assignedExecutive: 'Meenakshi Sundaram',
      followUpDate: addDaysISO(todayISO(), 3),
      status: 'New',
      createdAt: ts,
      updatedAt: ts,
    };
    await db.leads.add(record);
    await logActivity('Leads', 'create', leadNumber, `Created enquiry for ${companyName}.`);
    toast.success(`Enquiry ${leadNumber} created.`);
    setOpen(false);
    setCompanyName('');
    setContactPerson('');
  };

  const columns: ColumnDef<Lead, unknown>[] = [
    { accessorKey: 'leadNumber', header: 'Lead #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'companyName', header: 'Company' },
    { accessorKey: 'contactPerson', header: 'Contact' },
    { accessorKey: 'requiredProductName', header: 'Required Product' },
    { accessorKey: 'estimatedQuantity', header: 'Est. Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'estimatedValuePaise', header: 'Est. Value', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'followUpDate', header: 'Follow-up', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leads & Enquiries"
        subtitle="Track industrial customer enquiries, commercial requirements, follow-ups, and conversions."
        actions={
          <Button variant="accent" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Enquiry
          </Button>
        }
      />
      <DataTable
        data={leads as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-leads"
        exportTitle="Leads & Enquiries"
        statusFilterKey="status"
        statusOptions={['New', 'Requirements Recorded', 'Under Commercial Review', 'Quotation Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold']}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Customer Enquiry">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><Label>Company Name *</Label><Input className="mt-1" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Bharath Engineering Works" /></div>
          <div><Label>Contact Person *</Label><Input className="mt-1" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="e.g. Arun Kumar" /></div>
          <div><Label>Required Product</Label><Select className="mt-1" value={productId} onChange={(e) => setProductId(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.productCode} — {p.name}</option>)}</Select></div>
          <div><Label>Estimated Quantity *</Label><Input className="mt-1" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></div>
          <div className="sm:col-span-2"><Label>Requested Delivery Date</Label><Input className="mt-1" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Save Enquiry</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ===================== CUSTOMERS ===================== */
export function CustomersPage() {
  const navigate = useNavigate();
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [city, setCity] = useState('Coimbatore');
  const [category, setCategory] = useState<Customer['industryCategory']>('Industrial Equipment Company');
  const [paymentTerms, setPaymentTerms] = useState(30);

  const getBalance = (custId: string) =>
    invoices
      .filter((i) => i.customerId === custId && i.status !== 'Voided' && i.status !== 'Draft')
      .reduce((s, i) => s + Math.max(0, i.totalPaise - i.paidPaise - i.creditPaise), 0);

  const handleCreate = async () => {
    if (!companyName.trim() || !contactPerson.trim()) {
      toast.error('Company name and contact person are required.');
      return;
    }
    const customerCode = await nextRef('POEAGE-CUS');
    const ts = nowISO();
    await db.customers.add({
      id: createId(),
      customerCode,
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim(),
      phonePlaceholder: '+91 98XXX XXXXX',
      email: 'contact@example.com',
      billingAddress: `Industrial Estate, ${city}`,
      deliveryAddress: `Factory Gate, ${city}`,
      city,
      state: 'Tamil Nadu',
      sampleTaxRef: `DEMO-GST-${customerCode}`,
      industryCategory: category,
      paymentTermsDays: paymentTerms,
      creditLimitPaise: rupeesToPaise(1000000),
      assignedExecutive: 'Meenakshi Sundaram',
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity('Customers', 'create', customerCode, `Added customer ${companyName}.`);
    toast.success(`Customer ${customerCode} added.`);
    setOpen(false);
    setCompanyName('');
    setContactPerson('');
  };

  const columns: ColumnDef<Customer, unknown>[] = [
    { accessorKey: 'customerCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'companyName', header: 'Company Name' },
    { accessorKey: 'industryCategory', header: 'Industry' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'contactPerson', header: 'Contact' },
    { id: 'balance', header: 'Outstanding', accessorFn: (r) => getBalance(r.id), cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        subtitle="Manage industrial accounts, credit settings, payment terms, and live receivable balances."
        actions={<Button variant="accent" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Customer</Button>}
      />
      <DataTable
        data={customers as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-customers"
        exportTitle="Customers Directory"
        statusFilterKey="status"
        statusOptions={['Active', 'On Hold', 'Archived']}
        onRowClick={(r) => navigate(`/customers/${String(r.id)}`)}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Industrial Customer">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><Label>Company Name *</Label><Input className="mt-1" value={companyName} onChange={(e) => setCompanyName(e.target.value)} /></div>
          <div><Label>Contact Person *</Label><Input className="mt-1" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} /></div>
          <div><Label>City</Label><Input className="mt-1" value={city} onChange={(e) => setCity(e.target.value)} /></div>
          <div><Label>Payment Terms (Days)</Label><Input className="mt-1" type="number" min={0} value={paymentTerms} onChange={(e) => setPaymentTerms(Number(e.target.value))} /></div>
          <div className="sm:col-span-2">
            <Label>Industry Category</Label>
            <Select className="mt-1" value={category} onChange={(e) => setCategory(e.target.value as Customer['industryCategory'])}>
              {['Automotive Component Company', 'Industrial Equipment Company', 'Engineering Contractor', 'Electrical Equipment Company', 'Manufacturing Distributor', 'Construction Equipment Company', 'Original Equipment Manufacturer', 'General Industrial Customer'].map((c) => <option key={c}>{c}</option>)}
            </Select>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Create Customer</Button>
        </div>
      </Modal>
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const customer = useLiveQuery(() => (id ? db.customers.get(id) : undefined), [id]);
  const orders = useLiveQuery(() => (id ? db.salesOrders.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const invoices = useLiveQuery(() => (id ? db.invoices.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const payments = useLiveQuery(() => (id ? db.customerPayments.where('customerId').equals(id).toArray() : []), [id]) ?? [];

  if (!customer) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/customers')}><ArrowLeft className="h-3.5 w-3.5" /> Back to Customers</Button>
        <p className="text-sm text-muted-foreground">Customer record not found.</p>
      </div>
    );
  }

  const totalInvoiced = invoices.reduce((s, i) => s + i.totalPaise, 0);
  const totalPaid = payments.filter((p) => p.status === 'Posted').reduce((s, p) => s + p.amountPaise, 0);
  const outstanding = Math.max(0, totalInvoiced - totalPaid);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => navigate('/customers')}><ArrowLeft className="h-3.5 w-3.5" /> Customers</Button>
      </div>
      <PageHeader
        title={customer.companyName}
        subtitle={`${customer.industryCategory} • ${customer.city}, ${customer.state} • ${customer.contactPerson}`}
        badge={customer.customerCode}
        actions={<StatusBadge status={customer.status} />}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Sales Orders" value={orders.length} icon={<ArrowRightCircle className="h-4 w-4" />} tone="blue" />
        <KpiCard label="Total Invoiced" value={formatINR(totalInvoiced, true)} icon={<ArrowRightCircle className="h-4 w-4" />} tone="green" />
        <KpiCard label="Outstanding Balance" value={formatINR(outstanding, true)} icon={<ArrowRightCircle className="h-4 w-4" />} tone={outstanding > 0 ? 'orange' : 'green'} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Sales Orders</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {orders.length === 0 ? <p className="text-muted-foreground">No sales orders yet.</p> : orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded border border-border p-2">
                <div><div className="font-mono font-medium">{o.orderNumber}</div><div className="text-[11px] text-muted-foreground">Due {formatDate(o.promisedDeliveryDate)}</div></div>
                <div className="flex items-center gap-2"><span className="font-tabular">{formatINR(o.totalPaise, true)}</span><StatusBadge status={o.status} /></div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Invoices & Payments</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {invoices.length === 0 ? <p className="text-muted-foreground">No invoices recorded.</p> : invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded border border-border p-2">
                <div><div className="font-mono font-medium">{inv.invoiceNumber}</div><div className="text-[11px] text-muted-foreground">Due {formatDate(inv.dueDate)}</div></div>
                <div className="flex items-center gap-2"><span className="font-tabular">{formatINR(inv.totalPaise, true)}</span><StatusBadge status={inv.status} /></div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ===================== QUOTATIONS ===================== */
export function QuotationsPage() {
  const quotations = useLiveQuery(() => db.quotations.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(20);

  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));

  const handleCreate = async () => {
    const cust = customers.find((c) => c.id === customerId) ?? customers[0];
    const prod = products.find((p) => p.id === productId) ?? products[0];
    if (!cust || !prod || qty <= 0) {
      toast.error('Select a customer, product, and positive quantity.');
      return;
    }
    const qn = await nextRef('POEAGE-QTN');
    const subtotal = qty * prod.sellingPricePaise;
    const tax = Math.round(subtotal * 0.18);
    const ts = nowISO();
    const record: Quotation = {
      id: createId(),
      quotationNumber: qn,
      customerId: cust.id,
      revision: 1,
      quotationDate: todayISO(),
      validUntil: addDaysISO(todayISO(), 30),
      items: [{
        id: createId(),
        productId: prod.id,
        productName: prod.name,
        productRevision: prod.revision,
        quantity: qty,
        unitPricePaise: prod.sellingPricePaise,
        estMaterialCostPaise: Math.round(prod.standardCostPaise * 0.65),
        estLabourCostPaise: Math.round(prod.standardCostPaise * 0.18),
        estMachineCostPaise: Math.round(prod.standardCostPaise * 0.12),
        estSubcontractCostPaise: Math.round(prod.standardCostPaise * 0.05),
        discountPercent: 0,
        taxPercent: 18,
      }],
      packagingChargesPaise: 0,
      transportChargesPaise: 0,
      subtotalPaise: subtotal,
      discountPaise: 0,
      taxPaise: tax,
      totalPaise: subtotal + tax,
      estimatedDeliveryDays: prod.leadTimeDays + 5,
      commercialTerms: '30 Days Net (Demo Terms)',
      status: 'Issued',
      createdAt: ts,
      updatedAt: ts,
    };
    await db.quotations.add(record);
    await logActivity('Quotations', 'create', qn, `Prepared quotation for ${cust.companyName}.`);
    toast.success(`Quotation ${qn} created.`);
    setOpen(false);
  };

  const columns: ColumnDef<Quotation, unknown>[] = [
    { accessorKey: 'quotationNumber', header: 'Quotation #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'customer', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
    { id: 'product', header: 'Product', accessorFn: (r) => r.items[0]?.productName ?? '—' },
    { id: 'qty', header: 'Qty', accessorFn: (r) => r.items[0]?.quantity ?? 0, cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'totalPaise', header: 'Total (INR)', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Industrial Quotations"
        subtitle="Prepare commercial quotations with estimated material, labour, machine, and subcontract cost snapshots."
        actions={<Button variant="accent" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> New Quotation</Button>}
      />
      <DataTable
        data={quotations as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-quotations"
        exportTitle="Industrial Quotations"
        statusFilterKey="status"
        statusOptions={['Draft', 'Internal Review', 'Issued', 'Negotiation', 'Approved', 'Rejected', 'Expired', 'Converted']}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Quotation">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><Label>Customer</Label><Select className="mt-1" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>{customers.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}</Select></div>
          <div><Label>Product</Label><Select className="mt-1" value={productId} onChange={(e) => setProductId(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.productCode} — {p.name}</option>)}</Select></div>
          <div><Label>Quantity</Label><Input className="mt-1" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Save Quotation</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ===================== SALES ORDERS ===================== */
export function SalesOrdersPage() {
  const salesOrders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const plants = useLiveQuery(() => db.plants.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [plantId, setPlantId] = useState('');
  const [customerPoRef, setCustomerPoRef] = useState('PO-CUST-NEW');
  const [qty, setQty] = useState(15);
  const [promisedDate, setPromisedDate] = useState(addDaysISO(todayISO(), 18));
  const [priority, setPriority] = useState<SalesOrder['priority']>('Normal');

  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));

  const handleCreate = async () => {
    const cust = customers.find((c) => c.id === customerId) ?? customers[0];
    const prod = products.find((p) => p.id === productId) ?? products[0];
    const plant = plants.find((p) => p.id === plantId) ?? plants[0];
    if (!cust || !prod || !plant || qty <= 0) {
      toast.error('Select valid customer, product, plant, and positive quantity.');
      return;
    }
    const orderNumber = await nextRef('POEAGE-SO');
    const planNumber = await nextRef('POEAGE-PLN');
    const subtotal = qty * prod.sellingPricePaise;
    const tax = Math.round(subtotal * 0.18);
    const ts = nowISO();
    const soId = createId();

    await db.transaction('rw', db.salesOrders, db.productionPlans, async () => {
      await db.salesOrders.add({
        id: soId,
        orderNumber,
        customerId: cust.id,
        customerPoRef: customerPoRef.trim() || 'PO-PENDING',
        orderDate: todayISO(),
        promisedDeliveryDate: promisedDate,
        plantId: plant.id,
        priority,
        items: [{
          id: createId(),
          productId: prod.id,
          productName: prod.name,
          productRevision: prod.revision,
          quantity: qty,
          allocatedFgQty: 0,
          producedQty: 0,
          dispatchedQty: 0,
          unitPricePaise: prod.sellingPricePaise,
          taxPercent: 18,
          promisedDate,
        }],
        subtotalPaise: subtotal,
        taxPaise: tax,
        totalPaise: subtotal + tax,
        commercialTerms: `${cust.paymentTermsDays} Days Net (Demo)`,
        status: 'Confirmed',
        createdAt: ts,
        updatedAt: ts,
      });

      // Automatically generate linked Production Plan demand!
      await db.productionPlans.add({
        id: createId(),
        planNumber,
        productId: prod.id,
        demandSourceType: 'sales_order',
        demandSourceRef: orderNumber,
        salesOrderId: soId,
        requiredQty: qty,
        availableFgStock: 0,
        reservedFgStock: 0,
        netRequirementQty: qty,
        requiredDate: promisedDate,
        proposedStartDate: addDaysISO(promisedDate, -prod.leadTimeDays),
        leadTimeDays: prod.leadTimeDays,
        plantId: plant.id,
        status: 'Draft',
        createdAt: ts,
        updatedAt: ts,
      });
    });

    await logActivity('Sales Orders', 'create', orderNumber, `Created confirmed sales order and generated demand plan ${planNumber}.`);
    toast.success(`Sales Order ${orderNumber} created & linked demand plan ${planNumber} generated.`);
    setOpen(false);
  };

  const columns: ColumnDef<SalesOrder, unknown>[] = [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'customer', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) ?? '—' },
    { accessorKey: 'customerPoRef', header: 'Cust. PO', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { id: 'product', header: 'Product', accessorFn: (r) => r.items[0]?.productName ?? '—' },
    { id: 'qty', header: 'Qty', accessorFn: (r) => r.items[0]?.quantity ?? 0, cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'promisedDeliveryDate', header: 'Promised Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <PriorityBadge priority={String(getValue())} /> },
    { accessorKey: 'totalPaise', header: 'Total (INR)', cell: ({ getValue }) => <span className="font-tabular font-medium">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Orders"
        subtitle="Confirmed sales orders automatically generate linked production demand for planning and MRP."
        actions={<Button variant="accent" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Create Sales Order</Button>}
      />
      <DataTable
        data={salesOrders as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-sales-orders"
        exportTitle="Sales Orders"
        statusFilterKey="status"
        statusOptions={['Draft', 'Confirmed', 'Planning Pending', 'Production Planned', 'In Production', 'Partially Fulfilled', 'Ready for Dispatch', 'Dispatched', 'Completed', 'Cancelled']}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Sales Order & Generate Demand">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><Label>Customer</Label><Select className="mt-1" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>{customers.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}</Select></div>
          <div><Label>Customer PO Ref</Label><Input className="mt-1" value={customerPoRef} onChange={(e) => setCustomerPoRef(e.target.value)} /></div>
          <div><Label>Product</Label><Select className="mt-1" value={productId} onChange={(e) => setProductId(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.productCode} — {p.name}</option>)}</Select></div>
          <div><Label>Quantity</Label><Input className="mt-1" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></div>
          <div><Label>Manufacturing Plant</Label><Select className="mt-1" value={plantId} onChange={(e) => setPlantId(e.target.value)}>{plants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
          <div><Label>Promised Delivery Date</Label><Input className="mt-1" type="date" value={promisedDate} onChange={(e) => setPromisedDate(e.target.value)} /></div>
          <div className="sm:col-span-2"><Label>Priority</Label><Select className="mt-1" value={priority} onChange={(e) => setPriority(e.target.value as SalesOrder['priority'])}><option>Low</option><option>Normal</option><option>High</option><option>Urgent</option></Select></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Confirm & Create Demand</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ===================== ORDER SCHEDULE ===================== */
export function OrderSchedulePage() {
  const salesOrders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = new Map(customers.map((c) => [c.id, c.companyName]));
  const today = todayISO();

  const rows = salesOrders.flatMap((so) =>
    so.items.map((item) => ({
      id: item.id,
      orderNumber: so.orderNumber,
      customer: custMap.get(so.customerId) ?? '—',
      product: item.productName,
      requiredQty: item.quantity,
      allocatedFgQty: item.allocatedFgQty,
      dispatchedQty: item.dispatchedQty,
      remainingQty: Math.max(0, item.quantity - item.dispatchedQty),
      promisedDate: item.promisedDate,
      scheduleStatus:
        item.dispatchedQty >= item.quantity
          ? 'Completed'
          : item.promisedDate < today
          ? 'Overdue'
          : item.promisedDate === today
          ? 'Due Today'
          : 'In Progress',
    }))
  );

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'orderNumber', header: 'Sales Order', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'customer', header: 'Customer' },
    { accessorKey: 'product', header: 'Product' },
    { accessorKey: 'requiredQty', header: 'Required', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'allocatedFgQty', header: 'Allocated FG', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'dispatchedQty', header: 'Dispatched', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'remainingQty', header: 'Remaining', cell: ({ getValue }) => <span className="font-tabular font-semibold">{String(getValue())}</span> },
    { accessorKey: 'promisedDate', header: 'Promised Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'scheduleStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Order Schedule"
        subtitle="Track delivery commitments, delayed orders, partial fulfilments, and remaining production-dependent quantities."
      />
      <DataTable
        data={rows as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-order-schedule"
        exportTitle="Customer Order Schedule"
        statusFilterKey="scheduleStatus"
        statusOptions={['Overdue', 'Due Today', 'In Progress', 'Completed']}
      />
    </div>
  );
}
