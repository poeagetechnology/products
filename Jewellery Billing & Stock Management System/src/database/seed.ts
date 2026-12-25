import { db } from './db';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { createId, relativeISO } from '@/utils/id';
import { calculateFineWeightMg, gramsToMg, caratsToMct, derivePurityRatePaise } from '@/domain/weights';
import { calculateLineSnapshot, calculateInvoiceTotals, rupeesToPaise } from '@/domain/pricing';
import { calculateOldGoldExchange } from '@/domain/exchange';
import { reconcileWorkshopMetal } from '@/domain/workshop';
import type {
  Branch,
  StaffMember,
  Category,
  MetalPurity,
  MetalRate,
  Supplier,
  Customer,
  JewelleryItem,
  GemstoneLot,
  StockMovement,
  StockTransfer,
  StockAudit,
  SalesInvoice,
  Estimate,
  PaymentRecord,
  SalesReturn,
  DiscountApproval,
  GoldExchange,
  PurchaseOrder,
  GoodsReceipt,
  PurchaseInvoice,
  PurchaseReturn,
  Reservation,
  CustomOrder,
  CustomerAdvance,
  SavingsPlan,
  SavingsEnrolment,
  RepairOrder,
  Goldsmith,
  JobWorkOrder,
  WorkshopMetalMovement,
  Expense,
  CashCounterSession,
  AppNotification,
  ActivityLog,
  MetalType,
  ExpenseCategory,
  PaymentMethodType,
  CustomOrderStage,
  RepairStatus,
} from '@/types';

// Deterministic pseudo-random generator for reproducible coherent seed data
function createRng(seed = 20261222) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export async function ensureDatabaseSeeded(forceReset = false): Promise<void> {
  if (!forceReset) {
    const existingSettings = await db.settings.get('default');
    const itemCount = await db.jewelleryItems.count();
    if (existingSettings && itemCount > 0) return;
  }

  const rng = createRng(20261222);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;

  // ==================== 1. BRANCHES ====================
  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'ERD',
      name: 'Poeage Jewellery — Erode Main Showroom',
      shortName: 'Erode Main',
      city: 'Erode',
      address: '42, Brough Road, Near Clock Tower, Erode, TN 638001',
      businessHours: '10:00 AM – 8:30 PM',
      managerName: 'Anitha Rajendran',
      phone: '+91 90000 10001',
      invoicePrefix: 'ERD',
      counters: ['Counter A — Gold', 'Counter B — Bridal', 'Counter C — Silver', 'Counter D — Diamond'],
      active: true,
      createdAt: relativeISO(-365),
    },
    {
      id: 'br-salem',
      code: 'SLM',
      name: 'Poeage Jewellery — Salem Showroom',
      shortName: 'Salem',
      city: 'Salem',
      address: '118, Five Roads Junction, Meyyanur, Salem, TN 636004',
      businessHours: '10:00 AM – 8:30 PM',
      managerName: 'Prakash Balasubramanian',
      phone: '+91 90000 10002',
      invoicePrefix: 'SLM',
      counters: ['Counter 1 — Gold', 'Counter 2 — Diamond', 'Counter 3 — Silver'],
      active: true,
      createdAt: relativeISO(-300),
    },
    {
      id: 'br-cbe',
      code: 'CBE',
      name: 'Poeage Jewellery — Coimbatore Showroom',
      shortName: 'Coimbatore',
      city: 'Coimbatore',
      address: '275, Cross Cut Road, Gandhipuram, Coimbatore, TN 641012',
      businessHours: '10:00 AM – 9:00 PM',
      managerName: 'Kavitha Natarajan',
      phone: '+91 90000 10003',
      invoicePrefix: 'CBE',
      counters: ['Counter 1 — Heritage', 'Counter 2 — Solitaire', 'Counter 3 — Silver'],
      active: true,
      createdAt: relativeISO(-240),
    },
  ];

  // ==================== 2. STAFF ====================
  const staff: StaffMember[] = [
    { id: 'st-01', employeeCode: 'EMP-001', name: 'Vetri Velmurugan', roleId: 'owner', designation: 'Managing Partner', branchId: 'br-erode', phone: '+91 90000 20001', email: 'vetri@demo.poeage', joiningDate: relativeISO(-900), active: true, createdAt: relativeISO(-900) },
    { id: 'st-02', employeeCode: 'EMP-002', name: 'Karthik Subramanian', roleId: 'admin', designation: 'Systems Administrator', branchId: 'br-erode', phone: '+91 90000 20002', email: 'karthik@demo.poeage', joiningDate: relativeISO(-820), active: true, createdAt: relativeISO(-820) },
    { id: 'st-03', employeeCode: 'EMP-003', name: 'Anitha Rajendran', roleId: 'manager', designation: 'Showroom Manager', branchId: 'br-erode', counter: 'Counter A — Gold', phone: '+91 90000 20003', email: 'anitha@demo.poeage', joiningDate: relativeISO(-760), active: true, createdAt: relativeISO(-760) },
    { id: 'st-04', employeeCode: 'EMP-004', name: 'Deepak Narayanan', roleId: 'billing', designation: 'Senior Billing Executive', branchId: 'br-erode', counter: 'Counter A — Gold', phone: '+91 90000 20004', email: 'deepak@demo.poeage', joiningDate: relativeISO(-600), active: true, createdAt: relativeISO(-600) },
    { id: 'st-05', employeeCode: 'EMP-005', name: 'Senthil Kumar', roleId: 'inventory', designation: 'Inventory Manager', branchId: 'br-erode', phone: '+91 90000 20005', email: 'senthil@demo.poeage', joiningDate: relativeISO(-550), active: true, createdAt: relativeISO(-550) },
    { id: 'st-06', employeeCode: 'EMP-006', name: 'Meenakshi Sundaram', roleId: 'purchase', designation: 'Purchase Manager', branchId: 'br-erode', phone: '+91 90000 20006', email: 'meenakshi@demo.poeage', joiningDate: relativeISO(-510), active: true, createdAt: relativeISO(-510) },
    { id: 'st-07', employeeCode: 'EMP-007', name: 'Murugan Achari', roleId: 'workshop', designation: 'Workshop Coordinator', branchId: 'br-erode', phone: '+91 90000 20007', email: 'murugan@demo.poeage', joiningDate: relativeISO(-490), active: true, createdAt: relativeISO(-490) },
    { id: 'st-08', employeeCode: 'EMP-008', name: 'Lakshmi Priya', roleId: 'accountant', designation: 'Senior Accountant', branchId: 'br-erode', phone: '+91 90000 20008', email: 'lakshmi@demo.poeage', joiningDate: relativeISO(-480), active: true, createdAt: relativeISO(-480) },
    { id: 'st-09', employeeCode: 'EMP-009', name: 'Prakash Balasubramanian', roleId: 'manager', designation: 'Branch Manager', branchId: 'br-salem', counter: 'Counter 1 — Gold', phone: '+91 90000 20009', email: 'prakash@demo.poeage', joiningDate: relativeISO(-400), active: true, createdAt: relativeISO(-400) },
    { id: 'st-10', employeeCode: 'EMP-010', name: 'Divya Bharathi', roleId: 'billing', designation: 'Billing Executive', branchId: 'br-salem', counter: 'Counter 2 — Diamond', phone: '+91 90000 20010', email: 'divya@demo.poeage', joiningDate: relativeISO(-360), active: true, createdAt: relativeISO(-360) },
    { id: 'st-11', employeeCode: 'EMP-011', name: 'Kavitha Natarajan', roleId: 'manager', designation: 'Branch Manager', branchId: 'br-cbe', counter: 'Counter 1 — Heritage', phone: '+91 90000 20011', email: 'kavitha@demo.poeage', joiningDate: relativeISO(-320), active: true, createdAt: relativeISO(-320) },
    { id: 'st-12', employeeCode: 'EMP-012', name: 'Arunachalam Pillai', roleId: 'billing', designation: 'Senior Sales Executive', branchId: 'br-cbe', counter: 'Counter 2 — Solitaire', phone: '+91 90000 20012', email: 'arun@demo.poeage', joiningDate: relativeISO(-280), active: true, createdAt: relativeISO(-280) },
  ];

  // ==================== 3. METAL & PURITY MASTERS ====================
  const metalPurities: MetalPurity[] = [
    { id: 'pur-g24', metal: 'GOLD', code: '24K', displayName: 'Gold 24K — 999', fineness: 999, weightUnit: 'g', rateSource: 'MANUAL', active: true, createdAt: relativeISO(-365) },
    { id: 'pur-g22', metal: 'GOLD', code: '22K', displayName: 'Gold 22K — 916', fineness: 916, weightUnit: 'g', rateSource: 'BASE_DERIVED', active: true, createdAt: relativeISO(-365) },
    { id: 'pur-g18', metal: 'GOLD', code: '18K', displayName: 'Gold 18K — 750', fineness: 750, weightUnit: 'g', rateSource: 'BASE_DERIVED', active: true, createdAt: relativeISO(-365) },
    { id: 'pur-g14', metal: 'GOLD', code: '14K', displayName: 'Gold 14K — 585', fineness: 585, weightUnit: 'g', rateSource: 'BASE_DERIVED', active: true, createdAt: relativeISO(-365) },
    { id: 'pur-s999', metal: 'SILVER', code: 'S999', displayName: 'Silver 999', fineness: 999, weightUnit: 'g', rateSource: 'MANUAL', active: true, createdAt: relativeISO(-365) },
    { id: 'pur-s925', metal: 'SILVER', code: 'S925', displayName: 'Silver 925', fineness: 925, weightUnit: 'g', rateSource: 'BASE_DERIVED', active: true, createdAt: relativeISO(-365) },
    { id: 'pur-pt950', metal: 'PLATINUM', code: 'PT950', displayName: 'Platinum 950', fineness: 950, weightUnit: 'g', rateSource: 'MANUAL', active: true, createdAt: relativeISO(-365) },
    { id: 'pur-g20', metal: 'GOLD', code: '20K', displayName: 'Gold 20K — 833', fineness: 833, weightUnit: 'g', rateSource: 'BASE_DERIVED', active: true, createdAt: relativeISO(-365) },
  ];

  // ==================== 4. 90-DAY DEMO METAL RATES ====================
  const metalRates: MetalRate[] = [];
  let gold24Base = 795000; // paise/g (₹7,950 demo)
  let silver999Base = 9200; // paise/g (₹92 demo)
  let pt950Base = 345000; // paise/g (₹3,450 demo)

  for (let dayOffset = 89; dayOffset >= 0; dayOffset--) {
    const prevG24 = gold24Base;
    const prevS999 = silver999Base;
    const prevPt = pt950Base;
    if (dayOffset < 89) {
      gold24Base = Math.max(720000, gold24Base + randInt(-6500, 8500));
      silver999Base = Math.max(8200, silver999Base + randInt(-200, 260));
      pt950Base = Math.max(310000, pt950Base + randInt(-3000, 3500));
    }
    const iso = relativeISO(-dayOffset, 9, 30);
    const dateStr = iso.slice(0, 10);
    const isLatest = dayOffset === 0;

    // For dayOffset === 0, set clean memorable demo rates
    const curG24 = isLatest ? 825000 : gold24Base;
    const curG22 = isLatest ? 756000 : derivePurityRatePaise(curG24, 916, 999);
    const curG18 = isLatest ? 619000 : derivePurityRatePaise(curG24, 750, 999);
    const curG14 = isLatest ? 483000 : derivePurityRatePaise(curG24, 585, 999);
    const curS999 = isLatest ? 9800 : silver999Base;
    const curS925 = isLatest ? 9100 : derivePurityRatePaise(curS999, 925, 999);
    const curPt = isLatest ? 358000 : pt950Base;

    const specs: { p: MetalPurity; rate: number; prev: number }[] = [
      { p: metalPurities[0], rate: curG24, prev: prevG24 },
      { p: metalPurities[1], rate: curG22, prev: derivePurityRatePaise(prevG24, 916, 999) },
      { p: metalPurities[2], rate: curG18, prev: derivePurityRatePaise(prevG24, 750, 999) },
      { p: metalPurities[3], rate: curG14, prev: derivePurityRatePaise(prevG24, 585, 999) },
      { p: metalPurities[4], rate: curS999, prev: prevS999 },
      { p: metalPurities[5], rate: curS925, prev: derivePurityRatePaise(prevS999, 925, 999) },
      { p: metalPurities[6], rate: curPt, prev: prevPt },
    ];

    for (const s of specs) {
      metalRates.push({
        id: `mr-${dateStr}-${s.p.code}`,
        metal: s.p.metal,
        purityId: s.p.id,
        purityLabel: `${s.p.code} / ${s.p.fineness}`,
        fineness: s.p.fineness,
        ratePerGramPaise: s.rate,
        previousRatePerGramPaise: s.prev,
        effectiveDate: dateStr,
        effectiveTime: '09:30',
        branchId: 'ALL',
        updatedBy: dayOffset === 0 ? 'Anitha Rajendran' : 'Karthik Subramanian',
        note: isLatest ? 'Illustrative morning demo rate update' : undefined,
        isActive: isLatest,
        createdAt: iso,
      });
    }
  }

  const latestRateByPurity = new Map<string, number>();
  metalRates.filter((r) => r.isActive).forEach((r) => latestRateByPurity.set(r.purityId, r.ratePerGramPaise));

  // ==================== 5. 24 CATEGORIES ====================
  const categoryDefs: { code: string; name: string; metal: MetalType; purId: string; pricing: 'WEIGHT_BASED' | 'FIXED_PRICE'; mcBps: number; wBps: number }[] = [
    { code: 'GN', name: 'Gold Necklaces', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 800, wBps: 500 },
    { code: 'GC', name: 'Gold Chains', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 600, wBps: 400 },
    { code: 'GB', name: 'Gold Bangles', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 750, wBps: 500 },
    { code: 'GBR', name: 'Gold Bracelets', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 850, wBps: 500 },
    { code: 'GR', name: 'Gold Rings', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 900, wBps: 600 },
    { code: 'GE', name: 'Gold Earrings', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 950, wBps: 600 },
    { code: 'GP', name: 'Gold Pendants', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 900, wBps: 550 },
    { code: 'GM', name: 'Gold Mangalsutra', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 750, wBps: 500 },
    { code: 'GA', name: 'Gold Anklets', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 700, wBps: 450 },
    { code: 'GW', name: 'Wedding Jewellery', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 900, wBps: 650 },
    { code: 'GCN', name: 'Gold Coins', metal: 'GOLD', purId: 'pur-g24', pricing: 'WEIGHT_BASED', mcBps: 200, wBps: 0 },
    { code: 'DR', name: 'Diamond Rings', metal: 'GOLD', purId: 'pur-g18', pricing: 'WEIGHT_BASED', mcBps: 1200, wBps: 400 },
    { code: 'DN', name: 'Diamond Necklaces', metal: 'GOLD', purId: 'pur-g18', pricing: 'WEIGHT_BASED', mcBps: 1400, wBps: 450 },
    { code: 'DE', name: 'Diamond Earrings', metal: 'GOLD', purId: 'pur-g18', pricing: 'WEIGHT_BASED', mcBps: 1200, wBps: 400 },
    { code: 'DB', name: 'Diamond Bracelets', metal: 'GOLD', purId: 'pur-g18', pricing: 'WEIGHT_BASED', mcBps: 1300, wBps: 400 },
    { code: 'DS', name: 'Solitaire Jewellery', metal: 'GOLD', purId: 'pur-g18', pricing: 'FIXED_PRICE', mcBps: 0, wBps: 0 },
    { code: 'SA', name: 'Silver Anklets', metal: 'SILVER', purId: 'pur-s925', pricing: 'WEIGHT_BASED', mcBps: 1200, wBps: 0 },
    { code: 'SR', name: 'Silver Rings', metal: 'SILVER', purId: 'pur-s925', pricing: 'FIXED_PRICE', mcBps: 0, wBps: 0 },
    { code: 'SC', name: 'Silver Chains', metal: 'SILVER', purId: 'pur-s925', pricing: 'WEIGHT_BASED', mcBps: 1000, wBps: 0 },
    { code: 'SCN', name: 'Silver Coins', metal: 'SILVER', purId: 'pur-s999', pricing: 'WEIGHT_BASED', mcBps: 400, wBps: 0 },
    { code: 'SV', name: 'Silver Vessels', metal: 'SILVER', purId: 'pur-s925', pricing: 'WEIGHT_BASED', mcBps: 1500, wBps: 0 },
    { code: 'SP', name: 'Pooja Articles', metal: 'SILVER', purId: 'pur-s925', pricing: 'WEIGHT_BASED', mcBps: 1400, wBps: 0 },
    { code: 'PT', name: 'Platinum Jewellery', metal: 'PLATINUM', purId: 'pur-pt950', pricing: 'WEIGHT_BASED', mcBps: 1400, wBps: 0 },
    { code: 'ANT', name: 'Antique Jewellery', metal: 'GOLD', purId: 'pur-g22', pricing: 'WEIGHT_BASED', mcBps: 1100, wBps: 700 },
  ];

  const categories: Category[] = categoryDefs.map((c, idx) => ({
    id: `cat-${c.code.toLowerCase()}`,
    code: c.code,
    name: c.name,
    defaultMetal: c.metal,
    defaultPurityId: c.purId,
    defaultPricingMethod: c.pricing,
    defaultMakingChargeMethod: c.pricing === 'FIXED_PRICE' ? 'NONE' : 'PERCENT_OF_METAL',
    defaultMakingChargeValue: c.mcBps,
    defaultWastageMethod: c.wBps > 0 ? 'PERCENT_OF_NET' : 'NONE',
    defaultWastageValue: c.wBps,
    reorderThreshold: idx < 11 ? 5 : 4,
    description: `${c.name} category demonstration defaults`,
    active: true,
    createdAt: relativeISO(-365),
  }));

  // ==================== 6. 18 SUPPLIERS ====================
  const tnCities = ['Erode', 'Salem', 'Coimbatore', 'Tiruppur', 'Chennai', 'Madurai', 'Karur', 'Thrissur'];
  const supplierNames = [
    'Kongu Gold House', 'Cauvery Bullion & Metals', 'Madurai Temple Artisans',
    'Coimbatore Diamond Crafts', 'Vellore Heritage Jewels', 'Salem Silver Works',
    'Chennai Solitaire Traders', 'Kaveri Antique Collections', 'Tiruppur Fine Chains',
    'South India Gems & Stones', 'Bharath Casting Works', 'Sri Murugan Bullion',
    'Deccan Platinum Designs', 'Nallur Silver Articles', 'Classic Hallmark Manufacturing',
    'Palani Jewellery Exports', 'Kovai Bridal Studio', 'Kanchipuram Gold Guild',
  ];
  const suppliers: Supplier[] = supplierNames.map((name, i) => ({
    id: `sup-${String(i + 1).padStart(2, '0')}`,
    supplierCode: `SUP-${String(i + 1).padStart(3, '0')}`,
    name,
    contactPerson: ['Ramesh Babu', 'Suresh Kannan', 'Ganeshan M.', 'Shankar V.', 'Manikandan R.', 'Vijayalakshmi S.'][i % 6],
    supplierType: (['MANUFACTURER', 'WHOLESALER', 'BULLION_DEALER', 'GEMSTONE_MERCHANT', 'ARTISAN'] as const)[i % 5],
    city: tnCities[i % tnCities.length],
    address: `${randInt(10, 240)}, Jewellery Bazaar Road, ${tnCities[i % tnCities.length]}, TN`,
    phone: `+91 90001 ${String(10000 + i).padStart(5, '0')}`,
    email: `supplier${i + 1}@demo.poeage`,
    supportedMetals: i % 4 === 0 ? ['SILVER'] : i % 7 === 0 ? ['PLATINUM', 'GOLD'] : ['GOLD', 'SILVER'],
    paymentTermsDays: [15, 30, 45][i % 3],
    creditLimitPaise: rupeesToPaise(randInt(10, 50) * 100000),
    taxRefPlaceholder: `33DEMO${String(i + 1).padStart(4, '0')}A1Z${i % 9}`,
    openingBalancePaise: i % 3 === 0 ? rupeesToPaise(randInt(25, 180) * 1000) : 0,
    active: true,
    createdAt: relativeISO(-300 + i * 5),
    updatedAt: relativeISO(-30 + i),
  }));

  // ==================== 7. 75 CUSTOMERS ====================
  const firstNames = [
    'Karthikeyan', 'Selvi', 'Revathi', 'Sathish', 'Padma', 'Balaji', 'Nithya', 'Dinesh',
    'Saranya', 'Gopal', 'Bhuvana', 'Raghavan', 'Keerthana', 'Harish', 'Janaki', 'Mohan',
    'Gayathri', 'Vignesh', 'Suganya', 'Aravind', 'Shanthi', 'Nandhini', 'Sivakumar', 'Preethi', 'Rajesh',
  ];
  const lastNames = ['Natarajan', 'Shanmugam', 'Krishnan', 'Ramasamy', 'Venkatesh', 'Subramanian', 'Murugesan', 'Periyasamy', 'Duraisamy', 'Sundaram'];
  const customers: Customer[] = Array.from({ length: 75 }, (_, i) => {
    const fn = firstNames[i % firstNames.length];
    const ln = lastNames[Math.floor(i / 3) % lastNames.length];
    const city = tnCities[i % tnCities.length];
    return {
      id: `cust-${String(i + 1).padStart(3, '0')}`,
      customerCode: `CUS-${String(i + 1).padStart(4, '0')}`,
      name: `${fn} ${ln}`,
      phone: `+91 98400 ${String(10000 + i * 37).padStart(5, '0')}`,
      email: `customer${i + 1}@demo.poeage`,
      city,
      address: `${randInt(1, 180)}, Cross Street ${randInt(1, 12)}, ${city}`,
      category: (['RETAIL', 'REGULAR', 'PREMIUM', 'WEDDING', 'WHOLESALE', 'CORPORATE'] as const)[i % 6],
      preferredChannel: (['PHONE', 'EMAIL', 'IN_STORE'] as const)[i % 3],
      creditLimitPaise: rupeesToPaise(i % 6 === 4 ? 500000 : 150000),
      active: true,
      createdAt: relativeISO(-280 + i * 3),
      updatedAt: relativeISO(-randInt(0, 30)),
    };
  });

  // ==================== 8. 8 GOLDSMITHS ====================
  const goldsmiths: Goldsmith[] = [
    { id: 'gs-01', goldsmithCode: 'GS-001', name: 'Thangavel Achari', workshopName: 'Sri Thangam Fine Arts', city: 'Erode', phone: '+91 90002 10001', specialisation: 'Traditional Gold Jewellery', supportedMetals: ['GOLD'], makingAgreement: '₹420/g (Demo)', expectedTurnaroundDays: 10, payableChargesPaise: rupeesToPaise(18500), active: true, createdAt: relativeISO(-400) },
    { id: 'gs-02', goldsmithCode: 'GS-002', name: 'Palanisamy K.', workshopName: 'Kovai Diamond Setting', city: 'Coimbatore', phone: '+91 90002 10002', specialisation: 'Diamond Setting', supportedMetals: ['GOLD', 'PLATINUM'], makingAgreement: '₹650/g + Setting', expectedTurnaroundDays: 14, payableChargesPaise: rupeesToPaise(24000), active: true, createdAt: relativeISO(-360) },
    { id: 'gs-03', goldsmithCode: 'GS-003', name: 'Mariappan S.', workshopName: 'Madurai Temple Guild', city: 'Madurai', phone: '+91 90002 10003', specialisation: 'Antique Jewellery', supportedMetals: ['GOLD'], makingAgreement: '₹520/g (Demo)', expectedTurnaroundDays: 18, payableChargesPaise: rupeesToPaise(32000), active: true, createdAt: relativeISO(-340) },
    { id: 'gs-04', goldsmithCode: 'GS-004', name: 'Somasundaram R.', workshopName: 'Bridal Craft Workshop', city: 'Erode', phone: '+91 90002 10004', specialisation: 'Bridal Collections', supportedMetals: ['GOLD'], makingAgreement: '₹480/g (Demo)', expectedTurnaroundDays: 21, payableChargesPaise: rupeesToPaise(15000), active: true, createdAt: relativeISO(-310) },
    { id: 'gs-05', goldsmithCode: 'GS-005', name: 'Krishnamurthy V.', workshopName: 'Salem Silver Works', city: 'Salem', phone: '+91 90002 10005', specialisation: 'Silver Article Making', supportedMetals: ['SILVER'], makingAgreement: '₹28/g (Demo)', expectedTurnaroundDays: 7, payableChargesPaise: rupeesToPaise(8200), active: true, createdAt: relativeISO(-280) },
    { id: 'gs-06', goldsmithCode: 'GS-006', name: 'Nagarajan M.', workshopName: 'Precision Repair Bench', city: 'Erode', phone: '+91 90002 10006', specialisation: 'Repair and Resizing', supportedMetals: ['GOLD', 'SILVER', 'PLATINUM'], makingAgreement: 'Per job', expectedTurnaroundDays: 3, payableChargesPaise: rupeesToPaise(4500), active: true, createdAt: relativeISO(-260) },
    { id: 'gs-07', goldsmithCode: 'GS-007', name: 'Velusamy T.', workshopName: 'Heritage Nakshi Works', city: 'Coimbatore', phone: '+91 90002 10007', specialisation: 'Traditional Gold Jewellery', supportedMetals: ['GOLD'], makingAgreement: '₹490/g (Demo)', expectedTurnaroundDays: 15, payableChargesPaise: rupeesToPaise(11000), active: true, createdAt: relativeISO(-220) },
    { id: 'gs-08', goldsmithCode: 'GS-008', name: 'Arjunan P.', workshopName: 'Modern Ring Studio', city: 'Salem', phone: '+91 90002 10008', specialisation: 'Diamond Setting', supportedMetals: ['GOLD', 'PLATINUM'], makingAgreement: '₹550/g (Demo)', expectedTurnaroundDays: 9, payableChargesPaise: rupeesToPaise(6800), active: true, createdAt: relativeISO(-200) },
  ];

  // ==================== 9. 180 UNIQUE TAGGED + 20 BULK JEWELLERY ITEMS ====================
  const itemTemplates = [
    'Heritage Lakshmi Gold Necklace', 'Classic 22K Rope Chain', 'Traditional Temple Haram',
    'Floral Gold Stud Earrings', 'Antique Finish Bridal Bangles', 'South Indian Coin Necklace',
    'Engraved Gold Wedding Ring', 'Minimal Diamond Solitaire Ring', 'Emerald Accent Gold Pendant',
    'Pearl and Gold Drop Earrings', 'Diamond Cluster Bracelet', 'Elegant Gold Mangalsutra',
    'Traditional Silver Anklet Pair', 'Silver Lakshmi Pooja Diya', 'Silver Decorative Bowl',
    'Custom Name Pendant', 'Contemporary Platinum Band', 'Rose-Tone Diamond Pendant',
    'Kasumalai Gold Necklace', 'Peacock Jhumka Earrings', 'Kemp Stone Gold Oddiyanam',
    'Matte Finish Gold Kada', 'Twisted Box Gold Chain', 'Ruby Studded Gold Ring',
  ];

  const jewelleryItems: JewelleryItem[] = [];
  const stockMovements: StockMovement[] = [];

  for (let i = 0; i < 180; i++) {
    const isExample = i === 0;
    const cat = isExample ? categories[0] : categories[i % categories.length];
    const pur = metalPurities.find((p) => p.id === cat.defaultPurityId) ?? metalPurities[1];
    const branch = isExample ? branches[0] : branches[i % branches.length];
    const sup = suppliers[i % suppliers.length];
    const entryDaysAgo = isExample ? 18 : randInt(5, 160);

    let grossMg = 28650;
    let stoneMg = 1200;
    let otherMg = 150;
    if (!isExample) {
      if (cat.defaultMetal === 'SILVER') {
        grossMg = gramsToMg(randInt(15, 220) + rng());
        stoneMg = 0;
        otherMg = 0;
      } else if (cat.code === 'GW' || cat.code === 'DN' || cat.code === 'ANT') {
        grossMg = gramsToMg(randInt(24, 65) + rng());
        stoneMg = gramsToMg(randInt(0, 4) * 0.45);
        otherMg = gramsToMg(0.15);
      } else if (cat.code === 'GR' || cat.code === 'DR' || cat.code === 'GE' || cat.code === 'GP') {
        grossMg = gramsToMg(randInt(2, 12) + rng());
        stoneMg = cat.code.startsWith('D') ? gramsToMg(0.25) : 0;
        otherMg = 0;
      } else {
        grossMg = gramsToMg(randInt(8, 38) + rng());
        stoneMg = rng() > 0.65 ? gramsToMg(0.6) : 0;
        otherMg = rng() > 0.75 ? 120 : 0;
      }
    }

    const netMg = Math.max(500, grossMg - stoneMg - otherMg);
    const fineMg = calculateFineWeightMg(netMg, pur.fineness);
    const baseRate = latestRateByPurity.get(pur.id) ?? 756000;
    const stoneSellingPaise = isExample
      ? rupeesToPaise(3500)
      : stoneMg > 0
        ? rupeesToPaise(randInt(3, 28) * 1000)
        : 0;
    const acqCost = Math.round(((netMg * baseRate) / 1000) * 0.91 + stoneSellingPaise * 0.7);
    const sku = `Poeage-${cat.code}-${String(i + 1).padStart(4, '0')}`;
    const barcode = `890${String(1000000 + i).padStart(7, '0')}`;

    const item: JewelleryItem = {
      id: `item-${String(i + 1).padStart(4, '0')}`,
      sku,
      barcode,
      name: isExample
        ? 'Heritage Lakshmi Gold Necklace'
        : `${itemTemplates[i % itemTemplates.length]} #${String(i + 1).padStart(3, '0')}`,
      categoryId: cat.id,
      designNumber: `DSN-${100 + (i % 85)}`,
      collection: ['Heritage', 'Bridal', 'Everyday Elegance', 'Temple Classic', 'Solitaire'][i % 5],
      description: isExample
        ? 'Traditional South Indian Lakshmi motif 22K gold necklace with antique kempu accent.'
        : `Handcrafted ${cat.name.toLowerCase()} piece in ${pur.displayName} (demonstration stock).`,
      metal: cat.defaultMetal,
      purityId: pur.id,
      purityLabel: `${pur.code} / ${pur.fineness}`,
      fineness: pur.fineness,
      grossWeightMg: grossMg,
      stoneWeightMg: stoneMg,
      otherWeightMg: otherMg,
      netWeightMg: netMg,
      fineWeightMg: fineMg,
      isBulk: false,
      quantity: 1,
      stones:
        stoneMg > 0
          ? [
              {
                stoneType: cat.code.startsWith('D') ? 'Diamond' : 'Kempu / Ruby',
                count: randInt(4, 24),
                caratMct: Math.round((stoneMg / 200) * 1000),
                clarity: cat.code.startsWith('D') ? 'VVS2' : undefined,
                colour: cat.code.startsWith('D') ? 'EF' : 'Deep Red',
                costPaise: Math.round(stoneSellingPaise * 0.7),
                sellingValuePaise: stoneSellingPaise,
                certificateRef: `DEMO-CERT-${1000 + i}`,
              },
            ]
          : [],
      hallmarkRef: pur.metal === 'GOLD' ? `DEMO-HUID-${String(i + 1).padStart(5, '0')}` : undefined,
      supplierId: sup.id,
      acquisitionCostPaise: acqCost,
      pricingMethod: cat.defaultPricingMethod,
      makingChargeMethod: cat.defaultMakingChargeMethod,
      makingChargeValue: cat.defaultMakingChargeValue,
      wastageMethod: cat.defaultWastageMethod,
      wastageValue: cat.defaultWastageValue,
      fixedSellingPricePaise:
        cat.defaultPricingMethod === 'FIXED_PRICE' ? Math.round(acqCost * 1.28) : undefined,
      discountEligible: true,
      taxRatePercent: 3,
      branchId: branch.id,
      counter: branch.counters[i % branch.counters.length],
      trayLocation: `Tray ${String.fromCharCode(65 + (i % 6))}-${(i % 12) + 1}`,
      purchaseDate: relativeISO(-entryDaysAgo - 4),
      stockEntryDate: relativeISO(-entryDaysAgo),
      status: 'AVAILABLE',
      condition: 'EXCELLENT',
      createdAt: relativeISO(-entryDaysAgo),
      updatedAt: relativeISO(-entryDaysAgo),
    };
    jewelleryItems.push(item);

    stockMovements.push({
      id: createId(),
      movementNumber: `MOV-${String(stockMovements.length + 1).padStart(6, '0')}`,
      timestamp: item.stockEntryDate,
      itemId: item.id,
      itemSku: item.sku,
      itemName: item.name,
      metal: item.metal,
      purityLabel: item.purityLabel,
      weightMg: item.netWeightMg,
      quantity: 1,
      originLocation: `Supplier: ${sup.name}`,
      destinationLocation: `${branch.shortName} — ${item.trayLocation}`,
      movementType: 'OPENING_STOCK',
      referenceDoc: `OPN-2026`,
      branchId: branch.id,
      performedBy: 'Senthil Kumar',
    });
  }

  // Add 20 bulk silver-stock lots
  for (let i = 0; i < 20; i++) {
    const pur = i % 3 === 0 ? metalPurities[4] : metalPurities[5];
    const branch = branches[i % branches.length];
    const qty = randInt(8, 35);
    const grossMg = gramsToMg(randInt(150, 950));
    const sku = `POEAGE-BLK-${String(i + 1).padStart(3, '0')}`;
    const rate = latestRateByPurity.get(pur.id) ?? 9100;
    jewelleryItems.push({
      id: `bulk-${String(i + 1).padStart(3, '0')}`,
      sku,
      barcode: `8909${String(100000 + i).padStart(6, '0')}`,
      name: `Bulk ${i % 2 === 0 ? 'Silver Coins Lot' : 'Silver Pooja Articles Lot'} #${i + 1}`,
      categoryId: i % 2 === 0 ? 'cat-scn' : 'cat-sp',
      metal: 'SILVER',
      purityId: pur.id,
      purityLabel: `${pur.code} / ${pur.fineness}`,
      fineness: pur.fineness,
      grossWeightMg: grossMg,
      stoneWeightMg: 0,
      otherWeightMg: 0,
      netWeightMg: grossMg,
      fineWeightMg: calculateFineWeightMg(grossMg, pur.fineness),
      isBulk: true,
      quantity: qty,
      stones: [],
      supplierId: suppliers[i % suppliers.length].id,
      acquisitionCostPaise: Math.round(((grossMg * rate) / 1000) * 0.92),
      pricingMethod: 'WEIGHT_BASED',
      makingChargeMethod: 'PERCENT_OF_METAL',
      makingChargeValue: 800,
      wastageMethod: 'NONE',
      wastageValue: 0,
      discountEligible: true,
      taxRatePercent: 3,
      branchId: branch.id,
      counter: 'Silver Counter',
      trayLocation: `Shelf S-${i + 1}`,
      stockEntryDate: relativeISO(-randInt(10, 90)),
      status: 'AVAILABLE',
      condition: 'EXCELLENT',
      createdAt: relativeISO(-45),
      updatedAt: relativeISO(-45),
    });
  }

  // ==================== 10. 35 GEMSTONE LOTS ====================
  const gemstoneLots: GemstoneLot[] = Array.from({ length: 35 }, (_, i) => {
    const cls = (['DIAMOND', 'PRECIOUS', 'SEMI_PRECIOUS', 'PEARL'] as const)[i % 4];
    const stoneType =
      cls === 'DIAMOND'
        ? 'Natural Diamond (Demo)'
        : cls === 'PRECIOUS'
          ? ['Ruby', 'Emerald', 'Blue Sapphire'][i % 3]
          : cls === 'SEMI_PRECIOUS'
            ? ['Coral', 'Topaz', 'Amethyst'][i % 3]
            : 'South Sea Pearl';
    const ct = Number((0.4 + rng() * 6.5).toFixed(2));
    const costPerCt = cls === 'DIAMOND' ? rupeesToPaise(randInt(45, 95) * 1000) : rupeesToPaise(randInt(2, 18) * 1000);
    const qty = randInt(3, 25);
    return {
      id: `gem-${String(i + 1).padStart(3, '0')}`,
      stoneCode: `GEM-${String(i + 1).padStart(4, '0')}`,
      stoneType,
      classification: cls,
      shape: ['Round', 'Oval', 'Princess', 'Emerald', 'Pear'][i % 5],
      cut: ['Excellent', 'Very Good', 'Good'][i % 3],
      caratMct: caratsToMct(ct),
      originalCaratMct: caratsToMct(ct + 0.5),
      colour: cls === 'DIAMOND' ? ['D', 'E', 'F', 'G'][i % 4] : stoneType,
      clarity: cls === 'DIAMOND' ? ['IF', 'VVS1', 'VVS2', 'VS1'][i % 4] : 'Eye Clean',
      quantity: qty,
      costPerCaratPaise: costPerCt,
      sellingValuePerCaratPaise: Math.round(costPerCt * 1.32),
      totalAcquisitionCostPaise: Math.round(ct * costPerCt),
      supplierId: suppliers[9].id,
      certificateNotes: `Demo Cert #DEMO-G-${2000 + i}`,
      branchId: branches[i % branches.length].id,
      storageLocation: `Vault Box G-${(i % 8) + 1}`,
      status: ct < 0.8 ? 'LOW_STOCK' : 'AVAILABLE',
      createdAt: relativeISO(-90 + i),
      updatedAt: relativeISO(-10),
    };
  });

  // ==================== 11. 90 HISTORICAL SALES INVOICES ====================
  // Use items index 110..179 as sold items, plus a few more if needed
  const salesInvoices: SalesInvoice[] = [];
  const payments: PaymentRecord[] = [];
  const payMethods: PaymentMethodType[] = ['UPI', 'CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER'];

  for (let i = 0; i < 90; i++) {
    // Guarantee some invoices are today (dayOffset === 0) so the dashboard KPIs are rich immediately
    const dayOffset = i < 6 ? 0 : randInt(1, 75);
    const invDate = relativeISO(-dayOffset, randInt(10, 19), randInt(0, 55));
    const cust = customers[i % customers.length];
    const branch = branches[i % branches.length];
    const staffMember = staff.filter((s) => s.branchId === branch.id)[0] ?? staff[3];

    // Assign a real tagged item for the first 70 invoices (mark SOLD)
    const linkedItem = i < 70 ? jewelleryItems[110 + i] : undefined;
    const sampleSource = linkedItem ?? jewelleryItems[i % 80];
    const appliedRate = latestRateByPurity.get(sampleSource.purityId) ?? 756000;
    const catName = categories.find((c) => c.id === sampleSource.categoryId)?.name ?? 'Gold Jewellery';

    const line = calculateLineSnapshot({
      id: createId(),
      itemId: sampleSource.id,
      sku: sampleSource.sku,
      barcode: sampleSource.barcode,
      name: sampleSource.name,
      categoryName: catName,
      metal: sampleSource.metal,
      purityLabel: sampleSource.purityLabel,
      fineness: sampleSource.fineness,
      pricingMethod: sampleSource.pricingMethod,
      grossWeightMg: sampleSource.grossWeightMg,
      stoneWeightMg: sampleSource.stoneWeightMg,
      otherWeightMg: sampleSource.otherWeightMg,
      netWeightMg: sampleSource.netWeightMg,
      appliedMetalRatePaise: appliedRate,
      wastageMethod: sampleSource.wastageMethod,
      wastageValue: sampleSource.wastageValue,
      makingChargeMethod: sampleSource.makingChargeMethod,
      makingChargeValue: sampleSource.makingChargeValue,
      stoneAmountPaise: sampleSource.stones.reduce((s, st) => s + st.sellingValuePaise, 0),
      fixedSellingPricePaise: sampleSource.fixedSellingPricePaise,
      lineDiscountType: 'PERCENT',
      lineDiscountValue: i % 5 === 0 ? 200 : 0, // 2% demo discount occasionally
      taxRatePercent: 3,
      acquisitionCostSnapshotPaise: sampleSource.acquisitionCostPaise,
    });

    const { lines, totals } = calculateInvoiceTotals([line], 'FIXED', 0, 'NEAREST_RUPEE');
    const isPartial = i % 9 === 0 && i >= 6;
    const isUnpaid = i % 15 === 0 && i >= 6;
    const paidAmount = isUnpaid ? 0 : isPartial ? Math.round(totals.invoiceTotalPaise * 0.6) : totals.invoiceTotalPaise;
    const outstanding = totals.invoiceTotalPaise - paidAmount;
    const invNum = `POEAGE-INV-${String(i + 1).padStart(5, '0')}`;
    const invId = `inv-${String(i + 1).padStart(4, '0')}`;

    if (linkedItem) {
      linkedItem.status = 'SOLD';
      linkedItem.soldInvoiceId = invId;
      stockMovements.push({
        id: createId(),
        movementNumber: `MOV-${String(stockMovements.length + 1).padStart(6, '0')}`,
        timestamp: invDate,
        itemId: linkedItem.id,
        itemSku: linkedItem.sku,
        itemName: linkedItem.name,
        metal: linkedItem.metal,
        purityLabel: linkedItem.purityLabel,
        weightMg: linkedItem.netWeightMg,
        quantity: -1,
        originLocation: `${branch.shortName} Counter`,
        destinationLocation: `Customer: ${cust.name}`,
        movementType: 'SALES_ISSUE',
        referenceDoc: invNum,
        branchId: branch.id,
        performedBy: staffMember.name,
      });
    }

    salesInvoices.push({
      id: invId,
      invoiceNumber: invNum,
      billingDate: invDate,
      dueDate: relativeISO(-dayOffset + 15),
      customerId: cust.id,
      customerName: cust.name,
      customerPhone: cust.phone,
      branchId: branch.id,
      salespersonName: staffMember.name,
      lines,
      ...totals,
      invoiceDiscountType: 'FIXED',
      invoiceDiscountValue: 0,
      taxLabel: 'Demo Tax (GST-style)',
      taxRatePercent: 3,
      paymentReceivedPaise: paidAmount,
      exchangeCreditAppliedPaise: 0,
      advanceCreditAppliedPaise: 0,
      returnCreditPaise: 0,
      outstandingPaise: outstanding,
      paymentStatus: outstanding === 0 ? 'PAID' : paidAmount > 0 ? 'PARTIALLY_PAID' : 'UNPAID',
      invoiceStatus: 'FINALISED',
      createdAt: invDate,
      updatedAt: invDate,
    });

    if (paidAmount > 0) {
      payments.push({
        id: createId(),
        receiptNumber: `POEAGE-RCP-${String(payments.length + 1).padStart(5, '0')}`,
        paymentDate: invDate,
        direction: 'IN',
        partyType: 'CUSTOMER',
        partyId: cust.id,
        partyName: cust.name,
        referenceDocType: 'INVOICE',
        referenceDocId: invId,
        referenceDocNumber: invNum,
        method: payMethods[i % payMethods.length],
        amountPaise: paidAmount,
        referenceNo: `DEMO-TXN-${100000 + i}`,
        branchId: branch.id,
        receivedBy: staffMember.name,
        createdAt: invDate,
      });
    }
  }

  // ==================== 12. 15 RESERVATIONS (mark items RESERVED) ====================
  const reservations: Reservation[] = Array.from({ length: 15 }, (_, i) => {
    const item = jewelleryItems[85 + i];
    const cust = customers[i + 5];
    const isActive = i < 10;
    const resId = `res-${String(i + 1).padStart(3, '0')}`;
    if (isActive && item) {
      item.status = 'RESERVED';
      item.reservedByCustomerId = cust.id;
      item.reservationId = resId;
    }
    return {
      id: resId,
      reservationNumber: `POEAGE-RSV-${String(i + 1).padStart(4, '0')}`,
      customerId: cust.id,
      customerName: cust.name,
      itemId: item.id,
      itemSku: item.sku,
      itemName: item.name,
      branchId: item.branchId,
      reservationDate: relativeISO(-randInt(1, 10)),
      expiryDate: relativeISO(isActive ? (i < 2 ? 1 : randInt(2, 10)) : -2),
      quotedAmountPaise: Math.round(item.acquisitionCostPaise * 1.2),
      advanceAmountPaise: rupeesToPaise(randInt(5, 25) * 1000),
      salespersonName: 'Deepak Narayanan',
      status: isActive ? 'ACTIVE' : 'RELEASED',
      notes: 'Demo showroom reservation hold',
      createdAt: relativeISO(-5),
      updatedAt: relativeISO(-1),
    };
  });

  // ==================== 13. 20 ESTIMATES ====================
  const estimates: Estimate[] = Array.from({ length: 20 }, (_, i) => {
    const item = jewelleryItems[10 + i];
    const cust = customers[(i * 2) % customers.length];
    const estLine = calculateLineSnapshot({
      id: createId(),
      itemId: item.id,
      sku: item.sku,
      barcode: item.barcode,
      name: item.name,
      categoryName: 'Gold Jewellery',
      metal: item.metal,
      purityLabel: item.purityLabel,
      fineness: item.fineness,
      pricingMethod: item.pricingMethod,
      grossWeightMg: item.grossWeightMg,
      stoneWeightMg: item.stoneWeightMg,
      otherWeightMg: item.otherWeightMg,
      netWeightMg: item.netWeightMg,
      appliedMetalRatePaise: latestRateByPurity.get(item.purityId) ?? 756000,
      wastageMethod: item.wastageMethod,
      wastageValue: item.wastageValue,
      makingChargeMethod: item.makingChargeMethod,
      makingChargeValue: item.makingChargeValue,
      stoneAmountPaise: 0,
      fixedSellingPricePaise: item.fixedSellingPricePaise,
      taxRatePercent: 3,
      acquisitionCostSnapshotPaise: item.acquisitionCostPaise,
    });
    const statuses: Estimate['status'][] = ['DRAFT', 'ISSUED', 'ACCEPTED', 'EXPIRED', 'CONVERTED'];
    return {
      id: `est-${String(i + 1).padStart(3, '0')}`,
      estimateNumber: `POEAGE-EST-${String(i + 1).padStart(5, '0')}`,
      estimateDate: relativeISO(-randInt(0, 20)),
      expiryDate: relativeISO(randInt(1, 10)),
      customerId: cust.id,
      customerName: cust.name,
      branchId: item.branchId,
      salespersonName: 'Deepak Narayanan',
      lines: [estLine],
      metalValuePaise: estLine.metalAmountPaise,
      makingChargeValuePaise: estLine.makingChargeAmountPaise,
      wastageValuePaise: estLine.wastageAmountPaise,
      discountPaise: 0,
      taxAmountPaise: estLine.taxAmountPaise,
      estimatedTotalPaise: estLine.lineTotalPaise,
      status: statuses[i % statuses.length],
      createdAt: relativeISO(-randInt(0, 20)),
      updatedAt: relativeISO(-1),
    };
  });

  // ==================== 14. 12 SALES RETURNS ====================
  const salesReturns: SalesReturn[] = Array.from({ length: 12 }, (_, i) => {
    const inv = salesInvoices[10 + i * 2];
    const line = inv.lines[0];
    return {
      id: `ret-${String(i + 1).padStart(3, '0')}`,
      returnNumber: `POEAGE-RET-${String(i + 1).padStart(5, '0')}`,
      returnDate: relativeISO(-randInt(1, 30)),
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      customerId: inv.customerId,
      customerName: inv.customerName,
      branchId: inv.branchId,
      returnedLines: [
        {
          lineId: line.id,
          itemId: line.itemId,
          sku: line.sku,
          name: line.name,
          taxableAmountPaise: line.taxableAmountPaise,
          taxAmountPaise: line.taxAmountPaise,
          refundAmountPaise: line.lineTotalPaise,
          acquisitionCostSnapshotPaise: line.acquisitionCostSnapshotPaise,
          disposition: i % 3 === 0 ? 'RESTOCK' : i % 3 === 1 ? 'QUARANTINE' : 'REPAIR',
        },
      ],
      returnReason: ['Size adjustment', 'Exchange preference', 'Gift return', 'Finishing check'][i % 4],
      policyDeductionPaise: 0,
      totalRefundPaise: line.lineTotalPaise,
      settlementMethod: i % 2 === 0 ? 'STORE_CREDIT' : 'BANK_TRANSFER',
      status: 'COMPLETED',
      createdBy: 'Anitha Rajendran',
      createdAt: relativeISO(-randInt(1, 30)),
    };
  });

  // ==================== 15. 25 OLD GOLD EXCHANGES ====================
  const goldExchanges: GoldExchange[] = Array.from({ length: 25 }, (_, i) => {
    const cust = customers[(i * 3) % customers.length];
    const branch = branches[i % branches.length];
    const grossMg = gramsToMg(randInt(4, 32) + rng());
    const nonMetalMg = gramsToMg(0.35);
    const fineness = [916, 875, 833, 750][i % 4];
    const calc = calculateOldGoldExchange({
      grossWeightMg: grossMg,
      nonMetalWeightMg: nonMetalMg,
      assessedFineness: fineness,
      ratePurityBasis: 'FINE_24K',
      buyingRatePerGramPaise: 785000,
      deductionPercent: 2,
    });
    const isAvail = i < 10;
    const allocated = isAvail ? 0 : Math.round(calc.calculatedValuePaise * 0.5);
    return {
      id: `exg-${String(i + 1).padStart(3, '0')}`,
      exchangeNumber: `POEAGE-EXG-${String(i + 1).padStart(5, '0')}`,
      exchangeDate: relativeISO(-randInt(0, 45)),
      customerId: cust.id,
      customerName: cust.name,
      branchId: branch.id,
      description: ['Old Gold Chain', 'Broken Bangle Pair', 'Heritage Ring', 'Old Studs'][i % 4],
      metal: 'GOLD',
      claimedPurityLabel: '22K / 916',
      assessedPurityLabel: `${fineness === 916 ? '22K' : fineness === 875 ? '21K' : fineness === 833 ? '20K' : '18K'} / ${fineness}`,
      assessedFineness: fineness,
      grossWeightMg: grossMg,
      nonMetalWeightMg: nonMetalMg,
      acceptedNetWeightMg: calc.acceptedNetWeightMg,
      fineWeightMg: calc.fineWeightMg,
      ratePurityBasis: 'FINE_24K',
      buyingRatePerGramPaise: 785000,
      grossValuationPaise: calc.grossValuationPaise,
      deductionPercent: 2,
      deductionAmountPaise: calc.deductionAmountPaise,
      additionalChargePaise: 0,
      calculatedValuePaise: calc.calculatedValuePaise,
      approvedValuePaise: calc.calculatedValuePaise,
      allocatedAmountPaise: allocated,
      availableCreditPaise: calc.calculatedValuePaise - allocated,
      evaluatorName: 'Anitha Rajendran',
      condition: 'Used / Tested on Demo Karatmeter',
      status: isAvail ? 'CREDIT_AVAILABLE' : 'PARTIALLY_ALLOCATED',
      createdAt: relativeISO(-randInt(0, 45)),
      updatedAt: relativeISO(-1),
    };
  });

  // ==================== 16. PURCHASES: 25 POs, 20 GRNs, 20 PIs, 8 Returns ====================
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 25 }, (_, i) => {
    const sup = suppliers[i % suppliers.length];
    const branch = branches[i % branches.length];
    const netMg = gramsToMg(randInt(45, 220));
    const rate = 735000;
    const est = Math.round((netMg * rate) / 1000);
    const tax = Math.round(est * 0.03);
    const statuses: PurchaseOrder['status'][] = ['DRAFT', 'APPROVED', 'ISSUED', 'PARTIALLY_RECEIVED', 'FULLY_RECEIVED'];
    return {
      id: `po-${String(i + 1).padStart(3, '0')}`,
      poNumber: `POEAGE-PO-${String(i + 1).padStart(5, '0')}`,
      supplierId: sup.id,
      supplierName: sup.name,
      branchId: branch.id,
      orderDate: relativeISO(-randInt(2, 60)),
      expectedDeliveryDate: relativeISO(randInt(-2, 18)),
      lines: [
        {
          id: createId(),
          categoryName: categories[i % 10].name,
          metal: 'GOLD',
          purityLabel: '22K / 916',
          fineness: 916,
          orderedQty: randInt(4, 15),
          receivedQty: i < 15 ? 4 : 0,
          estimatedGrossWeightMg: netMg + gramsToMg(2),
          estimatedNetWeightMg: netMg,
          quotedRatePaise: rate,
          makingChargePaise: Math.round(est * 0.04),
          stoneChargePaise: 0,
          lineTotalPaise: est,
        },
      ],
      estimatedAmountPaise: est,
      taxAmountPaise: tax,
      totalAmountPaise: est + tax,
      paymentTermsDays: sup.paymentTermsDays,
      status: statuses[i % statuses.length],
      createdAt: relativeISO(-randInt(2, 60)),
      updatedAt: relativeISO(-1),
    };
  });

  const goodsReceipts: GoodsReceipt[] = Array.from({ length: 20 }, (_, i) => {
    const po = purchaseOrders[i];
    return {
      id: `grn-${String(i + 1).padStart(3, '0')}`,
      grnNumber: `POEAGE-GRN-${String(i + 1).padStart(5, '0')}`,
      poId: po.id,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      supplierDeliveryRef: `DC-${2026}-${100 + i}`,
      receiptDate: relativeISO(-randInt(1, 40)),
      branchId: po.branchId,
      items: [
        {
          id: createId(),
          name: `${po.lines[0].categoryName} Batch`,
          categoryId: categories[i % 10].id,
          metal: 'GOLD',
          purityId: 'pur-g22',
          purityLabel: '22K / 916',
          fineness: 916,
          receivedQty: 4,
          acceptedQty: 4,
          rejectedQty: 0,
          grossWeightMg: po.lines[0].estimatedGrossWeightMg,
          stoneWeightMg: 0,
          netWeightMg: po.lines[0].estimatedNetWeightMg,
          acquisitionCostPaise: po.estimatedAmountPaise,
        },
      ],
      inspectionResult: 'ACCEPTED',
      status: i < 16 ? 'STOCK_REGISTERED' : 'PENDING_INSPECTION',
      createdAt: relativeISO(-randInt(1, 40)),
    };
  });

  const purchaseInvoices: PurchaseInvoice[] = Array.from({ length: 20 }, (_, i) => {
    const grn = goodsReceipts[i];
    const subtotal = grn.items[0].acquisitionCostPaise;
    const tax = Math.round(subtotal * 0.03);
    const total = subtotal + tax;
    const paid = i % 3 === 0 ? Math.round(total * 0.5) : i % 4 === 0 ? 0 : total;
    const outstanding = total - paid;
    const invDate = relativeISO(-randInt(2, 55));
    return {
      id: `pi-${String(i + 1).padStart(3, '0')}`,
      purchaseNumber: `POEAGE-PUR-${String(i + 1).padStart(5, '0')}`,
      supplierInvoiceRef: `SUP-INV-${500 + i}`,
      supplierId: grn.supplierId,
      supplierName: grn.supplierName,
      grnId: grn.id,
      grnNumber: grn.grnNumber,
      branchId: grn.branchId,
      invoiceDate: invDate,
      dueDate: relativeISO(-randInt(-15, 25)),
      subtotalPaise: subtotal,
      discountPaise: 0,
      taxAmountPaise: tax,
      totalAmountPaise: total,
      paidAmountPaise: paid,
      returnAdjustmentPaise: 0,
      outstandingPaise: outstanding,
      status: outstanding === 0 ? 'PAID' : paid > 0 ? 'PARTIALLY_PAID' : 'UNPAID',
      createdAt: invDate,
      updatedAt: invDate,
    };
  });

  const purchaseReturns: PurchaseReturn[] = Array.from({ length: 8 }, (_, i) => {
    const pi = purchaseInvoices[i];
    return {
      id: `pr-${String(i + 1).padStart(3, '0')}`,
      returnNumber: `POEAGE-PRET-${String(i + 1).padStart(4, '0')}`,
      returnDate: relativeISO(-randInt(2, 30)),
      purchaseInvoiceId: pi.id,
      purchaseNumber: pi.purchaseNumber,
      supplierId: pi.supplierId,
      supplierName: pi.supplierName,
      branchId: pi.branchId,
      itemDescription: 'Finishing mismatch — returned piece',
      weightMg: gramsToMg(12.5),
      reason: 'Quality inspection variance',
      amountPaise: rupeesToPaise(85000),
      settlementMethod: 'SUPPLIER_CREDIT',
      status: 'COMPLETED',
      createdAt: relativeISO(-randInt(2, 30)),
    };
  });

  // ==================== 17. CUSTOM ORDERS (20), ADVANCES (20), SAVINGS PLANS ====================
  const customStages: CustomOrderStage[] = [
    'ENQUIRY', 'CONFIRMED', 'DESIGN_APPROVED', 'MATERIAL_ALLOCATED', 'IN_PRODUCTION', 'QUALITY_INSPECTION', 'READY_FOR_DELIVERY', 'DELIVERED',
  ];
  const customOrders: CustomOrder[] = Array.from({ length: 20 }, (_, i) => {
    const cust = customers[i + 10];
    const gs = goldsmiths[i % goldsmiths.length];
    const estNet = gramsToMg(randInt(14, 58));
    const quoted = Math.round((estNet * 756000) / 1000 * 1.14);
    return {
      id: `ord-${String(i + 1).padStart(3, '0')}`,
      orderNumber: `POEAGE-ORD-${String(i + 1).padStart(4, '0')}`,
      orderDate: relativeISO(-randInt(3, 35)),
      expectedDeliveryDate: relativeISO(randInt(-1, 20)),
      customerId: cust.id,
      customerName: cust.name,
      branchId: branches[i % branches.length].id,
      categoryName: ['Bridal Necklace Set', 'Custom Wedding Ring', 'Temple Haram', 'Diamond Engagement Ring', 'Silver Pooja Set'][i % 5],
      designDescription: `Bespoke handcrafted design with custom engraving & antique matte finish (#${i + 1})`,
      metal: i % 5 === 4 ? 'SILVER' : 'GOLD',
      purityLabel: i % 5 === 4 ? 'S925 / 925' : '22K / 916',
      estimatedGrossWeightMg: estNet + gramsToMg(1.5),
      estimatedNetWeightMg: estNet,
      sizeSpec: i % 2 === 0 ? 'Size 14' : '18 inch',
      estimatedRatePaise: i % 5 === 4 ? 9100 : 756000,
      estimatedMakingPaise: Math.round(quoted * 0.08),
      quotedAmountPaise: quoted,
      advanceAmountPaise: Math.round(quoted * 0.25),
      goldsmithId: gs.id,
      goldsmithName: gs.name,
      stage: customStages[i % customStages.length],
      createdAt: relativeISO(-randInt(3, 35)),
      updatedAt: relativeISO(-1),
    };
  });

  const customerAdvances: CustomerAdvance[] = Array.from({ length: 20 }, (_, i) => {
    const cust = customers[i];
    const amt = rupeesToPaise(randInt(10, 75) * 1000);
    const alloc = i % 3 === 0 ? Math.round(amt * 0.5) : 0;
    return {
      id: `adv-${String(i + 1).padStart(3, '0')}`,
      advanceNumber: `POEAGE-ADV-${String(i + 1).padStart(5, '0')}`,
      receiptDate: relativeISO(-randInt(1, 50)),
      customerId: cust.id,
      customerName: cust.name,
      branchId: branches[i % branches.length].id,
      receivedAmountPaise: amt,
      allocatedAmountPaise: alloc,
      refundedAmountPaise: 0,
      availableBalancePaise: amt - alloc,
      paymentMethod: payMethods[i % payMethods.length],
      linkedDocType: i % 2 === 0 ? 'CUSTOM_ORDER' : 'RESERVATION',
      linkedDocRef: i % 2 === 0 ? `POEAGE-ORD-${String((i % 20) + 1).padStart(4, '0')}` : undefined,
      status: alloc > 0 ? 'PARTIALLY_ALLOCATED' : 'AVAILABLE',
      createdAt: relativeISO(-randInt(1, 50)),
    };
  });

  const savingsPlans: SavingsPlan[] = [
    { id: 'sp-1', name: 'Swarna Monthly Plan (Demo)', durationMonths: 11, suggestedInstalmentPaise: rupeesToPaise(5000), allowedCategory: 'Gold Jewellery', terms: 'Simulation only — no interest, deposit-taking, or guaranteed returns.', active: true },
    { id: 'sp-2', name: 'Bridal Reserve Plan (Demo)', durationMonths: 12, suggestedInstalmentPaise: rupeesToPaise(10000), allowedCategory: 'Wedding Jewellery', terms: 'Simulation only — accumulated credit kept separate from sales revenue.', active: true },
    { id: 'sp-3', name: 'Silver Shubh Plan (Demo)', durationMonths: 6, suggestedInstalmentPaise: rupeesToPaise(2500), allowedCategory: 'Silver Articles', terms: 'Simulation only — redeemable solely against demo showroom invoices.', active: true },
  ];

  const savingsEnrolments: SavingsEnrolment[] = Array.from({ length: 10 }, (_, i) => {
    const plan = savingsPlans[i % savingsPlans.length];
    const cust = customers[i + 25];
    const paidInst = randInt(2, 6);
    return {
      id: `sen-${String(i + 1).padStart(3, '0')}`,
      enrolmentNumber: `POEAGE-SAV-${String(i + 1).padStart(4, '0')}`,
      customerId: cust.id,
      customerName: cust.name,
      planId: plan.id,
      planName: plan.name,
      branchId: branches[i % branches.length].id,
      enrolmentDate: relativeISO(-paidInst * 30),
      monthlyAmountPaise: plan.suggestedInstalmentPaise,
      totalInstalments: plan.durationMonths,
      paidInstalments: paidInst,
      accumulatedPaise: plan.suggestedInstalmentPaise * paidInst,
      redeemedPaise: 0,
      status: 'ACTIVE',
      createdAt: relativeISO(-paidInst * 30),
    };
  });

  // ==================== 18. REPAIRS (25) & JOB WORK (18) ====================
  const repairStatuses: RepairStatus[] = [
    'RECEIVED', 'UNDER_INSPECTION', 'APPROVED', 'IN_REPAIR', 'QUALITY_CHECK', 'READY_FOR_COLLECTION', 'DELIVERED',
  ];
  const repairOrders: RepairOrder[] = Array.from({ length: 25 }, (_, i) => {
    const cust = customers[i + 30];
    const gs = goldsmiths[i % goldsmiths.length];
    return {
      id: `rpr-${String(i + 1).padStart(3, '0')}`,
      repairNumber: `POEAGE-RPR-${String(i + 1).padStart(4, '0')}`,
      customerId: cust.id,
      customerName: cust.name,
      branchId: branches[i % branches.length].id,
      description: ['Gold Chain Clasp', 'Ring Resizing', 'Bangle Dent Removal', 'Stone Refitting', 'Temple Necklace Polishing'][i % 5],
      metal: i % 5 === 4 ? 'SILVER' : 'GOLD',
      purityLabel: i % 5 === 4 ? 'S925 / 925' : '22K / 916',
      receivedGrossWeightMg: gramsToMg(randInt(4, 28) + 0.25),
      stoneCount: randInt(0, 8),
      serviceRequired: ['Clasp welding', 'Resize +1', 'Buffing & polish', 'Prong tighten', 'Ultrasonic clean'][i % 5],
      estimatedChargePaise: rupeesToPaise(randInt(4, 25) * 100),
      advancePaise: rupeesToPaise(randInt(0, 5) * 100),
      goldsmithId: gs.id,
      goldsmithName: gs.name,
      receivedDate: relativeISO(-randInt(1, 20)),
      expectedDeliveryDate: relativeISO(randInt(-1, 8)),
      status: repairStatuses[i % repairStatuses.length],
      notes: 'Customer-owned article — excluded from business stock valuation.',
      createdAt: relativeISO(-randInt(1, 20)),
      updatedAt: relativeISO(-1),
    };
  });

  const jobWorkOrders: JobWorkOrder[] = [];
  const workshopMovements: WorkshopMetalMovement[] = [];
  for (let i = 0; i < 18; i++) {
    const gs = goldsmiths[i % goldsmiths.length];
    const ord = customOrders[i];
    const issuedMg = gramsToMg(randInt(18, 55));
    const fin = 916;
    const isCompleted = i < 10;
    const finishedMg = isCompleted ? issuedMg - gramsToMg(2.5) : 0;
    const returnedMg = isCompleted ? gramsToMg(1.6) : 0;
    const scrapMg = isCompleted ? gramsToMg(0.6) : 0;
    const lossMg = isCompleted ? gramsToMg(0.2) : 0;
    const recon = reconcileWorkshopMetal({
      fineness: fin,
      issuedNetWeightMg: issuedMg,
      actualFinishedWeightMg: finishedMg,
      unusedMetalReturnedMg: returnedMg,
      scrapRecoveredMg: scrapMg,
      recordedLossMg: lossMg,
      toleranceMg: 250,
    });
    const jId = `job-${String(i + 1).padStart(3, '0')}`;
    const jNum = `POEAGE-JOB-${String(i + 1).padStart(4, '0')}`;
    jobWorkOrders.push({
      id: jId,
      jobNumber: jNum,
      customOrderId: ord.id,
      customOrderNumber: ord.orderNumber,
      goldsmithId: gs.id,
      goldsmithName: gs.name,
      branchId: ord.branchId,
      metal: 'GOLD',
      purityLabel: '22K / 916',
      fineness: fin,
      issuedNetWeightMg: issuedMg,
      issuedFineWeightMg: recon.issuedFineMg,
      expectedFinishedWeightMg: issuedMg - gramsToMg(2),
      expectedLossMg: gramsToMg(0.25),
      actualFinishedWeightMg: isCompleted ? finishedMg : undefined,
      unusedMetalReturnedMg: isCompleted ? returnedMg : undefined,
      scrapRecoveredMg: isCompleted ? scrapMg : undefined,
      recordedLossMg: isCompleted ? lossMg : undefined,
      unexplainedVarianceMg: isCompleted ? recon.unexplainedVarianceFineMg : undefined,
      workshopChargesPaise: rupeesToPaise(randInt(5, 22) * 1000),
      issueDate: relativeISO(-randInt(4, 30)),
      expectedCompletionDate: relativeISO(randInt(1, 14)),
      completedDate: isCompleted ? relativeISO(-randInt(1, 5)) : undefined,
      status: isCompleted ? (recon.isWithinTolerance ? 'COMPLETED' : 'VARIANCE_REVIEW') : 'IN_PROGRESS',
      createdAt: relativeISO(-randInt(4, 30)),
      updatedAt: relativeISO(-1),
    });

    workshopMovements.push({
      id: createId(),
      movementDate: relativeISO(-randInt(4, 30)),
      jobWorkId: jId,
      jobNumber: jNum,
      goldsmithId: gs.id,
      goldsmithName: gs.name,
      movementType: 'ISSUE',
      metal: 'GOLD',
      purityLabel: '22K / 916',
      fineness: fin,
      netWeightMg: issuedMg,
      fineWeightMg: recon.issuedFineMg,
      notes: 'Issued for custom order manufacturing',
    });
  }

  // ==================== 19. TRANSFERS (10), AUDITS (6), EXPENSES (35) ====================
  const stockTransfers: StockTransfer[] = Array.from({ length: 10 }, (_, i) => {
    const from = branches[i % 3];
    const to = branches[(i + 1) % 3];
    const item = jewelleryItems[20 + i];
    const statuses: StockTransfer['status'][] = ['DRAFT', 'APPROVED', 'IN_TRANSIT', 'RECEIVED', 'RECEIVED'];
    const st = statuses[i % statuses.length];
    if (st === 'IN_TRANSIT') {
      item.status = 'IN_TRANSIT';
    }
    return {
      id: `trf-${String(i + 1).padStart(3, '0')}`,
      transferNumber: `POEAGE-TRF-${String(i + 1).padStart(4, '0')}`,
      fromBranchId: from.id,
      toBranchId: to.id,
      items: [
        {
          itemId: item.id,
          sku: item.sku,
          name: item.name,
          metal: item.metal,
          purityLabel: item.purityLabel,
          netWeightMg: item.netWeightMg,
          acquisitionCostPaise: item.acquisitionCostPaise,
          received: st === 'RECEIVED',
        },
      ],
      transferDate: relativeISO(-randInt(1, 25)),
      expectedReceiptDate: relativeISO(randInt(0, 5)),
      receivedDate: st === 'RECEIVED' ? relativeISO(-1) : undefined,
      responsibleStaff: 'Senthil Kumar',
      reason: 'Branch showroom assortment balancing',
      status: st,
      createdAt: relativeISO(-randInt(1, 25)),
      updatedAt: relativeISO(-1),
    };
  });

  const stockAudits: StockAudit[] = Array.from({ length: 6 }, (_, i) => {
    const br = branches[i % 3];
    const sampleItems = jewelleryItems.slice(i * 5, i * 5 + 5);
    return {
      id: `aud-${String(i + 1).padStart(3, '0')}`,
      auditNumber: `POEAGE-AUD-${String(i + 1).padStart(4, '0')}`,
      branchId: br.id,
      auditDate: relativeISO(-randInt(2, 45)),
      metalFilter: i % 2 === 0 ? 'GOLD' : 'ALL',
      assignedStaff: 'Senthil Kumar',
      auditType: (['CYCLE', 'HIGH_VALUE', 'SPOT', 'FULL'] as const)[i % 4],
      status: i < 4 ? 'CLOSED' : 'IN_PROGRESS',
      lines: sampleItems.map((it, li) => ({
        itemId: it.id,
        sku: it.sku,
        name: it.name,
        metal: it.metal,
        purityLabel: it.purityLabel,
        expectedWeightMg: it.netWeightMg,
        measuredWeightMg: li === 4 && i === 4 ? it.netWeightMg - 80 : it.netWeightMg,
        varianceMg: li === 4 && i === 4 ? -80 : 0,
        verified: i < 4 || li < 4,
        discrepancyReason: li === 4 && i === 4 ? 'Micro-scale calibration check pending' : undefined,
      })),
      createdAt: relativeISO(-randInt(2, 45)),
      updatedAt: relativeISO(-1),
    };
  });

  const expenseCategories: ExpenseCategory[] = [
    'Rent', 'Salaries', 'Electricity', 'Showroom Maintenance', 'Packaging', 'Security Services',
    'Marketing', 'Office Expenses', 'Transportation', 'Workshop Operating Expenses',
  ];
  const expenses: Expense[] = Array.from({ length: 35 }, (_, i) => ({
    id: `exp-${String(i + 1).padStart(3, '0')}`,
    expenseNumber: `POEAGE-EXP-${String(i + 1).padStart(5, '0')}`,
    expenseDate: i < 2 ? relativeISO(0, 10, 30) : relativeISO(-randInt(1, 60)),
    branchId: branches[i % 3].id,
    category: expenseCategories[i % expenseCategories.length],
    description: `${expenseCategories[i % expenseCategories.length]} — monthly showroom demo expense`,
    amountPaise: rupeesToPaise(randInt(15, 85) * 100),
    paymentMethod: i % 3 === 0 ? 'CASH' : 'BANK_TRANSFER',
    payee: ['TN Electricity Board', 'Showroom Landlord', 'SecureGuard Agency', 'BoxCraft Packaging', 'Staff Payroll (Demo)'][i % 5],
    status: i % 10 === 0 ? 'DRAFT' : 'PAID',
    capitalised: false,
    createdBy: 'Lakshmi Priya',
    createdAt: relativeISO(-randInt(0, 60)),
  }));

  // ==================== 20. DISCOUNT APPROVALS & CASH COUNTER ====================
  const discountApprovals: DiscountApproval[] = [
    {
      id: 'da-01',
      requestNumber: 'POEAGE-DSC-0001',
      requestDate: relativeISO(0, 11, 15),
      transactionRef: 'POS-DRAFT-402',
      requestedBy: 'Deepak Narayanan',
      requestedDiscountPercent: 7.5,
      requestedDiscountPaise: rupeesToPaise(14200),
      applicableLimitPercent: 5,
      reason: 'Bridal repeat family purchase request',
      status: 'PENDING',
      branchId: 'br-erode',
      createdAt: relativeISO(0, 11, 15),
    },
    {
      id: 'da-02',
      requestNumber: 'POEAGE-DSC-0002',
      requestDate: relativeISO(-1, 16, 40),
      transactionRef: 'POEAGE-INV-00004',
      requestedBy: 'Divya Bharathi',
      requestedDiscountPercent: 6,
      requestedDiscountPaise: rupeesToPaise(8900),
      applicableLimitPercent: 5,
      reason: 'Festival demo promotion override',
      status: 'APPROVED',
      approverName: 'Prakash Balasubramanian',
      decisionNotes: 'Approved within branch limit',
      branchId: 'br-salem',
      createdAt: relativeISO(-1, 16, 40),
    },
  ];

  const cashCounterSessions: CashCounterSession[] = [
    {
      id: 'cc-01',
      sessionNumber: 'CC-ERD-TODAY',
      branchId: 'br-erode',
      counterName: 'Counter A — Gold',
      cashierName: 'Deepak Narayanan',
      openedAt: relativeISO(0, 10, 0),
      openingCashPaise: rupeesToPaise(50000),
      cashSalesPaise: rupeesToPaise(124500),
      cashAdvancesPaise: rupeesToPaise(25000),
      cashOtherReceiptsPaise: 0,
      cashRefundsPaise: 0,
      cashExpensesPaise: rupeesToPaise(3500),
      cashSupplierPaymentsPaise: 0,
      expectedClosingCashPaise: rupeesToPaise(196000),
      digitalReceiptsPaise: rupeesToPaise(288400),
      status: 'OPEN',
    },
    {
      id: 'cc-02',
      sessionNumber: 'CC-ERD-YEST',
      branchId: 'br-erode',
      counterName: 'Counter A — Gold',
      cashierName: 'Deepak Narayanan',
      openedAt: relativeISO(-1, 10, 0),
      closedAt: relativeISO(-1, 20, 35),
      openingCashPaise: rupeesToPaise(50000),
      cashSalesPaise: rupeesToPaise(98000),
      cashAdvancesPaise: rupeesToPaise(15000),
      cashOtherReceiptsPaise: 0,
      cashRefundsPaise: rupeesToPaise(4000),
      cashExpensesPaise: rupeesToPaise(2200),
      cashSupplierPaymentsPaise: 0,
      expectedClosingCashPaise: rupeesToPaise(156800),
      countedCashPaise: rupeesToPaise(156800),
      variancePaise: 0,
      digitalReceiptsPaise: rupeesToPaise(245000),
      status: 'RECONCILED',
      reviewedBy: 'Anitha Rajendran',
    },
  ];

  // ==================== 21. NOTIFICATIONS (16) ====================
  const notifications: AppNotification[] = [
    { id: 'nt-01', category: 'PENDING_APPROVAL', priority: 'HIGH', title: 'Discount Approval Required', message: 'Deepak Narayanan requested 7.5% discount on POS-DRAFT-402.', linkTo: '/sales', dedupeKey: 'da-01', read: false, dismissed: false, createdAt: relativeISO(0, 11, 15) },
    { id: 'nt-02', category: 'REPAIR_READY', priority: 'MEDIUM', title: '4 Repair Jobs Ready for Collection', message: 'Customer-owned jewellery repairs are awaiting handover.', linkTo: '/repairs', dedupeKey: 'rpr-ready', read: false, dismissed: false, createdAt: relativeISO(0, 10, 20) },
    { id: 'nt-03', category: 'EXPIRING_RESERVATION', priority: 'HIGH', title: '2 Reservations Expiring Tomorrow', message: 'Review active showroom holds before auto-expiry.', linkTo: '/reservations', dedupeKey: 'rsv-exp', read: false, dismissed: false, createdAt: relativeISO(0, 9, 45) },
    { id: 'nt-04', category: 'LOW_STOCK', priority: 'MEDIUM', title: 'Low Stock: Solitaire Jewellery', message: 'Diamond solitaire stock is below configured threshold.', linkTo: '/inventory', dedupeKey: 'low-ds', read: false, dismissed: false, createdAt: relativeISO(-1) },
    { id: 'nt-05', category: 'PENDING_RECEIPT', priority: 'MEDIUM', title: '4 Goods Receipts Pending Inspection', message: 'Supplier deliveries await QC inspection & barcode registration.', linkTo: '/goods-receipts', dedupeKey: 'grn-pend', read: false, dismissed: false, createdAt: relativeISO(-1) },
    { id: 'nt-06', category: 'UPCOMING_DELIVERY', priority: 'HIGH', title: 'Upcoming Custom Order Deliveries', message: '3 custom bridal orders are due within 3 days.', linkTo: '/custom-orders', dedupeKey: 'ord-due', read: false, dismissed: false, createdAt: relativeISO(0, 9, 0) },
    { id: 'nt-07', category: 'OVERDUE_RECEIVABLE', priority: 'HIGH', title: 'Overdue Customer Receivables', message: 'Outstanding invoices require follow-up in Receivables.', linkTo: '/receivables', dedupeKey: 'ar-over', read: true, dismissed: false, createdAt: relativeISO(-2) },
    { id: 'nt-08', category: 'OVERDUE_PAYABLE', priority: 'MEDIUM', title: 'Supplier Payables Due Soon', message: 'Review upcoming payment terms for Kongu Gold House.', linkTo: '/payables', dedupeKey: 'ap-over', read: true, dismissed: false, createdAt: relativeISO(-2) },
    { id: 'nt-09', category: 'AUDIT_DISCREPANCY', priority: 'HIGH', title: 'Stock Audit Variance Flagged', message: 'POEAGE-AUD-0005 reported a -0.080 g variance pending review.', linkTo: '/stock-audits', dedupeKey: 'aud-05', read: false, dismissed: false, createdAt: relativeISO(-1) },
    { id: 'nt-10', category: 'CASH_COUNTER', priority: 'LOW', title: 'Cash Counter Open: Erode Main', message: 'Counter A — Gold opened at 10:00 AM today.', linkTo: '/cash-counter', dedupeKey: 'cc-open', read: true, dismissed: false, createdAt: relativeISO(0, 10, 0) },
    { id: 'nt-11', category: 'WORKSHOP_VARIANCE', priority: 'MEDIUM', title: 'Workshop Metal Jobs Active', message: '8 job work orders are currently in production.', linkTo: '/job-work', dedupeKey: 'jw-act', read: true, dismissed: false, createdAt: relativeISO(-1) },
    { id: 'nt-12', category: 'LOW_STOCK', priority: 'LOW', title: 'Loose Gemstone Lot Running Low', message: 'Several diamond lots are below 0.800 ct remaining.', linkTo: '/gemstones', dedupeKey: 'gem-low', read: true, dismissed: false, createdAt: relativeISO(-3) },
    { id: 'nt-13', category: 'OUTDATED_RATE', priority: 'LOW', title: 'Demo Metal Rates Updated', message: 'Morning illustrative rates for 24K/22K/18K Gold applied.', linkTo: '/metal-rates', dedupeKey: 'mr-today', read: true, dismissed: false, createdAt: relativeISO(0, 9, 30) },
    { id: 'nt-14', category: 'PENDING_APPROVAL', priority: 'LOW', title: 'Transfer In Transit', message: '2 stock transfers are currently moving between branches.', linkTo: '/stock-transfers', dedupeKey: 'trf-it', read: true, dismissed: false, createdAt: relativeISO(-1) },
    { id: 'nt-15', category: 'UPCOMING_DELIVERY', priority: 'MEDIUM', title: 'Savings Plan Enrolments Active', message: '10 demonstration customer savings plans active.', linkTo: '/savings-plans', dedupeKey: 'sav-act', read: true, dismissed: false, createdAt: relativeISO(-4) },
  ];

  const activityLogs: ActivityLog[] = [
    { id: createId(), timestamp: relativeISO(0, 9, 30), userName: 'Anitha Rajendran', roleId: 'manager', action: 'UPDATE_METAL_RATE', module: 'Metal Rates', entityRef: '22K / 916', branchId: 'ALL', updatedSummary: 'Set illustrative 22K rate to ₹7,560.00/g' },
    { id: createId(), timestamp: relativeISO(0, 10, 0), userName: 'Deepak Narayanan', roleId: 'billing', action: 'OPEN_CASH_COUNTER', module: 'Cash Counter', entityRef: 'CC-ERD-TODAY', branchId: 'br-erode', updatedSummary: 'Opened Counter A with ₹50,000.00' },
    { id: createId(), timestamp: relativeISO(0, 11, 15), userName: 'Deepak Narayanan', roleId: 'billing', action: 'REQUEST_DISCOUNT_APPROVAL', module: 'Sales & Billing', entityRef: 'POEAGE-DSC-0001', branchId: 'br-erode', updatedSummary: 'Requested 7.5% discount (above 5% limit)' },
    { id: createId(), timestamp: relativeISO(-1, 16, 40), userName: 'Prakash Balasubramanian', roleId: 'manager', action: 'APPROVE_DISCOUNT', module: 'Sales & Billing', entityRef: 'POEAGE-DSC-0002', branchId: 'br-salem', updatedSummary: 'Approved 6% festival demo discount' },
    { id: createId(), timestamp: relativeISO(-2, 14, 10), userName: 'Senthil Kumar', roleId: 'inventory', action: 'START_STOCK_AUDIT', module: 'Stock Audits', entityRef: 'POEAGE-AUD-0005', branchId: 'br-salem', updatedSummary: 'Initiated cycle audit for gold stock' },
  ];

  // Clear if resetting and write everything atomically
  await db.transaction('rw', db.tables, async () => {
    if (forceReset) {
      await Promise.all(db.tables.map((t) => t.clear()));
    }
    await db.settings.put(DEFAULT_SETTINGS);
    await db.branches.bulkPut(branches);
    await db.staff.bulkPut(staff);
    await db.metalPurities.bulkPut(metalPurities);
    await db.metalRates.bulkPut(metalRates);
    await db.categories.bulkPut(categories);
    await db.suppliers.bulkPut(suppliers);
    await db.customers.bulkPut(customers);
    await db.goldsmiths.bulkPut(goldsmiths);
    await db.jewelleryItems.bulkPut(jewelleryItems);
    await db.gemstoneLots.bulkPut(gemstoneLots);
    await db.stockMovements.bulkPut(stockMovements);
    await db.salesInvoices.bulkPut(salesInvoices);
    await db.payments.bulkPut(payments);
    await db.reservations.bulkPut(reservations);
    await db.estimates.bulkPut(estimates);
    await db.salesReturns.bulkPut(salesReturns);
    await db.goldExchanges.bulkPut(goldExchanges);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.goodsReceipts.bulkPut(goodsReceipts);
    await db.purchaseInvoices.bulkPut(purchaseInvoices);
    await db.purchaseReturns.bulkPut(purchaseReturns);
    await db.customOrders.bulkPut(customOrders);
    await db.customerAdvances.bulkPut(customerAdvances);
    await db.savingsPlans.bulkPut(savingsPlans);
    await db.savingsEnrolments.bulkPut(savingsEnrolments);
    await db.repairOrders.bulkPut(repairOrders);
    await db.jobWorkOrders.bulkPut(jobWorkOrders);
    await db.workshopMovements.bulkPut(workshopMovements);
    await db.stockTransfers.bulkPut(stockTransfers);
    await db.stockAudits.bulkPut(stockAudits);
    await db.expenses.bulkPut(expenses);
    await db.discountApprovals.bulkPut(discountApprovals);
    await db.cashCounterSessions.bulkPut(cashCounterSessions);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);

    await db.sequences.bulkPut([
      { key: 'INVOICE', prefix: 'POEAGE-INV', nextValue: salesInvoices.length + 1 },
      { key: 'ESTIMATE', prefix: 'POEAGE-EST', nextValue: estimates.length + 1 },
      { key: 'RECEIPT', prefix: 'POEAGE-RCP', nextValue: payments.length + 1 },
      { key: 'RETURN', prefix: 'POEAGE-RET', nextValue: salesReturns.length + 1 },
      { key: 'EXCHANGE', prefix: 'POEAGE-EXG', nextValue: goldExchanges.length + 1 },
      { key: 'PO', prefix: 'POEAGE-PO', nextValue: purchaseOrders.length + 1 },
      { key: 'GRN', prefix: 'POEAGE-GRN', nextValue: goodsReceipts.length + 1 },
      { key: 'PURCHASE', prefix: 'POEAGE-PUR', nextValue: purchaseInvoices.length + 1 },
      { key: 'TRANSFER', prefix: 'POEAGE-TRF', nextValue: stockTransfers.length + 1 },
      { key: 'AUDIT', prefix: 'POEAGE-AUD', nextValue: stockAudits.length + 1 },
      { key: 'CUSTOM_ORDER', prefix: 'POEAGE-ORD', nextValue: customOrders.length + 1 },
      { key: 'REPAIR', prefix: 'POEAGE-RPR', nextValue: repairOrders.length + 1 },
      { key: 'JOB_WORK', prefix: 'POEAGE-JOB', nextValue: jobWorkOrders.length + 1 },
      { key: 'ADVANCE', prefix: 'POEAGE-ADV', nextValue: customerAdvances.length + 1 },
      { key: 'EXPENSE', prefix: 'POEAGE-EXP', nextValue: expenses.length + 1 },
      { key: 'MOVEMENT', prefix: 'MOV', nextValue: stockMovements.length + 1 },
      { key: 'ITEM', prefix: 'POEAGE-ITM', nextValue: jewelleryItems.length + 1 },
      { key: 'BARCODE', prefix: '890', nextValue: 1000250 },
    ]);
  });
}
