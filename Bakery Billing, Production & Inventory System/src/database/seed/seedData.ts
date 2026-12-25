import { db } from '@/database/db';
import {
  calculateBatchYield,
  calculateExpiryStatus,
  calculateIngredientLineCost,
  calculatePayroll,
  calculateRecipeCosting,
  convertUnit,
  formatReferenceNumber,
} from '@/domain/calculations/bakeryMath';
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  AttendanceRecord,
  BakeryProfile,
  Branch,
  CashierSession,
  CustomCakeOrder,
  Customer,
  CustomerFeedback,
  CustomerOrder,
  DeliveryAssignment,
  Employee,
  Equipment,
  Expense,
  GoodsReceipt,
  Ingredient,
  InventoryBatch,
  Invoice,
  LeaveRequest,
  LoyaltyTransaction,
  OfferRule,
  PackagingMaterial,
  PaymentMethod,
  PaymentRecord,
  PayrollRecord,
  PriceList,
  Product,
  ProductCategory,
  ProductVariant,
  ProductionBatch,
  ProductionOrder,
  PurchaseOrder,
  Recipe,
  ReferenceCounter,
  Sale,
  StockCountSession,
  StockMovement,
  StockTransfer,
  Supplier,
  SupplierPayment,
  UnitCode,
  WastageRecord,
} from '@/types/models';
import { daysAgoIso, daysFromNowIso, generateId, roundMoney } from '@/utils/format';

// Clean inline SVG bakery artwork data URLs so product cards ALWAYS look refined and load instantaneously offline
function bakeryArtUrl(title: string, bg1: string, bg2: string, accent: string, emoji: string): string {
  const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 18);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="220" fill="url(#g)"/>
    <circle cx="265" cy="48" r="70" fill="${accent}" opacity="0.22"/>
    <circle cx="52" cy="186" r="56" fill="${accent}" opacity="0.16"/>
    <text x="160" y="108" font-size="64" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
    <rect x="24" y="160" width="272" height="34" rx="8" fill="rgba(53,39,31,0.58)"/>
    <text x="160" y="182" font-family="sans-serif" font-size="14" font-weight="600" fill="#F8F5EF" text-anchor="middle">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CAT_STYLES: Record<string, { bg1: string; bg2: string; accent: string; emoji: string; color: string }> = {
  bread: { bg1: '#f5e1c3', bg2: '#dfbe8f', accent: '#a64b29', emoji: '🍞', color: '#b4692b' },
  cakes: { bg1: '#f7dbe0', bg2: '#e7b5be', accent: '#9e3a4a', emoji: '🎂', color: '#a64b29' },
  pastries: { bg1: '#fae4cc', bg2: '#e8c097', accent: '#8c4b23', emoji: '🍰', color: '#c47b34' },
  cookies: { bg1: '#f2e0c4', bg2: '#d5b283', accent: '#6d4426', emoji: '🍪', color: '#8f5d32' },
  biscuits: { bg1: '#f4e6cc', bg2: '#dec190', accent: '#7a5429', emoji: '🥠', color: '#9c7138' },
  buns: { bg1: '#f7dfc0', bg2: '#e0b782', accent: '#945224', emoji: '🥯', color: '#b87639' },
  puffs: { bg1: '#f8e6bd', bg2: '#e2c27f', accent: '#9c641f', emoji: '🥐', color: '#ba832e' },
  snacks: { bg1: '#f1dfcb', bg2: '#d6b694', accent: '#7e4926', emoji: '🥨', color: '#9b5e34' },
  desserts: { bg1: '#f6d8dc', bg2: '#deb1b8', accent: '#8f3946', emoji: '🧁', color: '#a84f5c' },
  chocolates: { bg1: '#e0cfc3', bg2: '#b3907a', accent: '#4e2f1e', emoji: '🍫', color: '#5c3826' },
  beverages: { bg1: '#dfebe5', bg2: '#b5d1c4', accent: '#276a4d', emoji: '☕', color: '#27805b' },
  festival: { bg1: '#f9e3c2', bg2: '#e6bc7c', accent: '#a64b29', emoji: '🎁', color: '#d8a35d' },
};

// Deterministic pseudo-random helper so seeded data is rich and reproducible
let seedState = 20261222;
function rand(): number {
  seedState = (seedState * 1664525 + 1013904223) >>> 0;
  return seedState / 4294967296;
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

export async function ensureSeeded(force = false): Promise<boolean> {
  const existingCount = await db.branches.count();
  if (existingCount > 0 && !force) {
    return false;
  }

  seedState = 20261222;
  const currentYear = new Date().getFullYear();

  const profile: BakeryProfile = {
    id: 'default-profile',
    name: 'Poeage Artisan Bakers — Demo',
    businessType: 'Multi-Branch Artisan Bakery & Central Kitchen',
    address: '42 Brough Road, Perundurai Main (Demo Address Placeholder)',
    city: 'Erode',
    state: 'Tamil Nadu',
    contact: '+91 98XXX XXX01',
    email: 'hello@poeagebakers-demo.example.com',
    invoiceDisplayName: 'Poeage Artisan Bakers — Demo',
    demoTaxNote: 'Configurable demonstration tax rates only. Not a GST-compliant invoice.',
  };

  const settings: AppSettings = {
    id: 'default-settings',
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    expiryAlertDays: 3,
    defaultTaxRate: 5,
    invoicePrefix: 'INV',
    receiptPrefix: 'RCT',
    productionPrefix: 'PRO',
    cakeOrderPrefix: 'CAKE',
    defaultReceiptWidth: '80mm',
    maxCashierDiscountPercent: 10,
    costingPolicy: 'Weighted Average',
    loyaltyEarnPer100: 5,
    autoReserveOnPlan: true,
    allowPartialPosPayment: true,
  };

  const branches: Branch[] = [
    {
      id: 'br-erode-ck',
      code: 'CK-ERD',
      name: 'Erode Central Kitchen',
      city: 'Erode',
      state: 'Tamil Nadu',
      address: '18 Industrial Estate Road, Erode (Demo)',
      isCentralKitchen: true,
      isRetailOutlet: true,
      workingHours: '04:00 AM – 10:00 PM',
      phone: '+91 424-XXX-0100',
      active: true,
    },
    {
      id: 'br-erode',
      code: 'BR-ERD',
      name: 'Erode Retail Outlet',
      city: 'Erode',
      state: 'Tamil Nadu',
      address: '112 Perundurai Road, Erode (Demo)',
      isCentralKitchen: false,
      isRetailOutlet: true,
      workingHours: '07:00 AM – 10:00 PM',
      phone: '+91 424-XXX-0102',
      active: true,
    },
    {
      id: 'br-salem',
      code: 'BR-SLM',
      name: 'Salem Retail Outlet',
      city: 'Salem',
      state: 'Tamil Nadu',
      address: '56 Five Roads Junction, Salem (Demo)',
      isCentralKitchen: false,
      isRetailOutlet: true,
      workingHours: '07:30 AM – 10:00 PM',
      phone: '+91 427-XXX-0201',
      active: true,
    },
    {
      id: 'br-cbe',
      code: 'BR-CBE',
      name: 'Coimbatore Retail Outlet',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      address: '219 Race Course Road, Coimbatore (Demo)',
      isCentralKitchen: false,
      isRetailOutlet: true,
      workingHours: '07:00 AM – 10:30 PM',
      phone: '+91 422-XXX-0301',
      active: true,
    },
  ];
  const branchIds = branches.map((b) => b.id);

  const categoryDefs: { id: string; code: string; name: string; desc: string }[] = [
    { id: 'bread', code: 'CAT-BRD', name: 'Bread', desc: 'Daily fresh loaves and artisan sourdoughs' },
    { id: 'cakes', code: 'CAT-CK', name: 'Cakes', desc: 'Celebration cakes and layered sponges' },
    { id: 'pastries', code: 'CAT-PST', name: 'Pastries', desc: 'Individual cake slices, croissants & danishes' },
    { id: 'cookies', code: 'CAT-COK', name: 'Cookies', desc: 'Freshly baked butter & chocolate cookies' },
    { id: 'biscuits', code: 'CAT-BSC', name: 'Biscuits', desc: 'Crispy tea-time biscuits and rusks' },
    { id: 'buns', code: 'CAT-BUN', name: 'Buns', desc: 'Soft sweet buns, pavs & burger rolls' },
    { id: 'puffs', code: 'CAT-PUF', name: 'Puffs', desc: 'Flaky laminated savoury puffs' },
    { id: 'snacks', code: 'CAT-SNK', name: 'Snacks', desc: 'Baked savoury rolls, quiches & bites' },
    { id: 'desserts', code: 'CAT-DES', name: 'Desserts', desc: 'Brownies, tarts, mousses & cupcakes' },
    { id: 'chocolates', code: 'CAT-CHO', name: 'Chocolates', desc: 'Handcrafted truffles and gift bars' },
    { id: 'beverages', code: 'CAT-BEV', name: 'Beverages', desc: 'Artisan coffee, cold brews & milkshakes' },
    { id: 'festival', code: 'CAT-FES', name: 'Festival Specials', desc: 'Seasonal gift hampers and assorted boxes' },
  ];

  const categories: ProductCategory[] = categoryDefs.map((c, idx) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    description: c.desc,
    color: CAT_STYLES[c.id].color,
    sortOrder: idx + 1,
    active: true,
  }));

  const suppliers: Supplier[] = [
    ['SUP-001', 'Cauvery Flour Mills — Demo', 'Flour Suppliers', 'Srinivasan K', 'Erode', 'Net 30', 2],
    ['SUP-002', 'Nilgiri Dairy Farms — Demo', 'Dairy Suppliers', 'Prakash M', 'Coimbatore', 'Net 15', 1],
    ['SUP-003', 'Deccan Cocoa Craft — Demo', 'Chocolate Suppliers', 'Anitha R', 'Bengaluru', 'Net 30', 4],
    ['SUP-004', 'Kongu Sugar & Grains — Demo', 'Ingredient Suppliers', 'Balaji S', 'Erode', 'Net 15', 2],
    ['SUP-005', 'Kaveri Pack Solutions — Demo', 'Packaging Suppliers', 'Mohan V', 'Tiruppur', 'Net 30', 3],
    ['SUP-006', 'Aura Cake Decor — Demo', 'Decoration Material Suppliers', 'Deepika N', 'Chennai', 'Net 30', 5],
    ['SUP-007', 'Vellore Dry Fruits Co. — Demo', 'Ingredient Suppliers', 'Hameed A', 'Vellore', 'Net 21', 3],
    ['SUP-008', 'Yercaud Coffee Roasters — Demo', 'Beverage Suppliers', 'Suresh P', 'Salem', 'Net 15', 2],
    ['SUP-009', 'SouthBake Oils & Fats — Demo', 'Ingredient Suppliers', 'Kannan T', 'Madurai', 'Net 30', 3],
    ['SUP-010', 'Golden Pulp & Fruits — Demo', 'Ingredient Suppliers', 'Revathi G', 'Coimbatore', 'Net 15', 2],
    ['SUP-011', 'EcoWrap Paper Co. — Demo', 'Packaging Suppliers', 'Nandini B', 'Erode', 'Net 30', 2],
    ['SUP-012', 'BakePro Machinery — Demo', 'Equipment Suppliers', 'Rajesh V', 'Coimbatore', 'Net 45', 10],
    ['SUP-013', 'Madras Essences — Demo', 'Ingredient Suppliers', 'Saravanan J', 'Chennai', 'Net 30', 4],
    ['SUP-014', 'Metro Ribbon & Labels — Demo', 'Decoration Material Suppliers', 'Gayathri S', 'Salem', 'Net 15', 2],
    ['SUP-015', 'Salem Yeast & Culture — Demo', 'Ingredient Suppliers', 'Dinesh R', 'Salem', 'Net 15', 2],
    ['SUP-016', 'Coimbatore Artisan Dairy — Demo', 'Dairy Suppliers', 'Priya D', 'Coimbatore', 'Net 15', 1],
    ['SUP-017', 'Pinnacle Box Works — Demo', 'Packaging Suppliers', 'Arjun K', 'Erode', 'Net 30', 3],
    ['SUP-018', 'SpiceCoast Flavours — Demo', 'Ingredient Suppliers', 'Meera L', 'Kochi', 'Net 30', 5],
    ['SUP-019', 'Alpine Cream Supply — Demo', 'Dairy Suppliers', 'Vivek N', 'Bengaluru', 'Net 21', 2],
    ['SUP-020', 'Horizon Beverage Base — Demo', 'Beverage Suppliers', 'Shalini M', 'Chennai', 'Net 30', 3],
  ].map((s, i) => ({
    id: `sup-${i + 1}`,
    code: s[0] as string,
    name: s[1] as string,
    category: s[2] as Supplier['category'],
    contactPerson: s[3] as string,
    mobile: `+91 98XXX XX${String(100 + i).slice(-3)}`,
    email: `supplier${i + 1}@poeagedemo.example.com`,
    city: s[4] as string,
    paymentTerms: s[5] as string,
    leadTimeDays: s[6] as number,
    outstandingBalance: i < 8 ? randInt(8500, 48000) : 0,
    totalPurchased: randInt(55000, 340000),
    active: true,
    notes: 'Fictional demonstration supplier account.',
  }));

  // Raw Ingredients (50 items)
  const ingSpecs: [string, Ingredient['category'], UnitCode, UnitCode, number, number, number, number, string][] = [
    ['Refined Wheat Flour (Maida)', 'Flour and Grains', 'kg', 'bag' as UnitCode, 50, 240, 80, 44, 'Dry Store A1'],
    ['Whole Wheat Flour (Atta)', 'Flour and Grains', 'kg', 'kg', 1, 140, 60, 52, 'Dry Store A1'],
    ['Bread Flour High Protein', 'Flour and Grains', 'kg', 'kg', 1, 110, 50, 64, 'Dry Store A2'],
    ['Ragi / Millet Flour', 'Flour and Grains', 'kg', 'kg', 1, 24, 30, 85, 'Dry Store A2'], // Low stock
    ['Multigrain Seed Mix', 'Flour and Grains', 'kg', 'kg', 1, 18, 12, 240, 'Dry Store A3'],
    ['Castor Sugar', 'Sugar and Sweeteners', 'kg', 'kg', 1, 165, 60, 58, 'Dry Store B1'],
    ['Icing Sugar', 'Sugar and Sweeteners', 'kg', 'kg', 1, 68, 25, 76, 'Dry Store B1'],
    ['Brown Sugar', 'Sugar and Sweeteners', 'kg', 'kg', 1, 32, 15, 92, 'Dry Store B2'],
    ['Honey (Demo)', 'Sugar and Sweeteners', 'kg', 'kg', 1, 11, 15, 420, 'Dry Store B2'], // Low stock
    ['Liquid Glucose', 'Sugar and Sweeteners', 'kg', 'kg', 1, 20, 10, 145, 'Dry Store B2'],
    ['Unsalted Cultured Butter', 'Dairy Ingredients', 'kg', 'kg', 1, 42, 30, 540, 'Chiller C1'],
    ['Whipping Cream (Dairy)', 'Dairy Ingredients', 'l', 'l', 1, 28, 35, 295, 'Chiller C1'], // Low stock
    ['Non-Dairy Whip Topping', 'Dairy Ingredients', 'l', 'l', 1, 74, 25, 190, 'Chiller C2'],
    ['Fresh Full-Cream Milk', 'Dairy Ingredients', 'l', 'l', 1, 95, 40, 64, 'Chiller C2'],
    ['Cream Cheese', 'Dairy Ingredients', 'kg', 'kg', 1, 18, 12, 680, 'Chiller C1'],
    ['Paneer Block (Savoury)', 'Dairy Ingredients', 'kg', 'kg', 1, 15, 10, 390, 'Chiller C3'],
    ['Condensed Milk', 'Dairy Ingredients', 'kg', 'kg', 1, 38, 15, 260, 'Dry Store C1'],
    ['Skimmed Milk Powder', 'Dairy Ingredients', 'kg', 'kg', 1, 44, 18, 385, 'Dry Store C1'],
    ['Dark Compound Chocolate', 'Chocolate', 'kg', 'kg', 1, 56, 25, 310, 'Cool Room D1'],
    ['Dark Couverture 55%', 'Chocolate', 'kg', 'kg', 1, 19, 20, 760, 'Cool Room D1'], // Low stock
    ['Milk Compound Chocolate', 'Chocolate', 'kg', 'kg', 1, 42, 20, 325, 'Cool Room D1'],
    ['White Compound Chocolate', 'Chocolate', 'kg', 'kg', 1, 34, 15, 340, 'Cool Room D1'],
    ['Cocoa Powder (Dutch)', 'Chocolate', 'kg', 'kg', 1, 26, 12, 540, 'Cool Room D2'],
    ['Chocolate Chips Dark', 'Chocolate', 'kg', 'kg', 1, 31, 15, 395, 'Cool Room D2'],
    ['Refined Sunflower Oil', 'Oils and Fats', 'l', 'l', 1, 88, 30, 142, 'Dry Store E1'],
    ['Bakery Margarine', 'Oils and Fats', 'kg', 'kg', 1, 54, 20, 210, 'Cool Room E1'],
    ['Puff Pastry Sheet Fat', 'Oils and Fats', 'kg', 'kg', 1, 36, 18, 265, 'Cool Room E1'],
    ['Olive Oil (Artisan)', 'Oils and Fats', 'l', 'l', 1, 9, 8, 860, 'Dry Store E1'],
    ['Instant Dry Yeast', 'Baking Ingredients', 'kg', 'kg', 1, 12, 8, 480, 'Dry Store F1'],
    ['Baking Powder', 'Baking Ingredients', 'kg', 'kg', 1, 19, 8, 220, 'Dry Store F1'],
    ['Baking Soda', 'Baking Ingredients', 'kg', 'kg', 1, 22, 8, 95, 'Dry Store F1'],
    ['Bread Improver', 'Baking Ingredients', 'kg', 'kg', 1, 14, 6, 360, 'Dry Store F1'],
    ['Eggless Cake Premix', 'Baking Ingredients', 'kg', 'kg', 1, 78, 30, 195, 'Dry Store F2'],
    ['Salt (Fine Bakery)', 'Baking Ingredients', 'kg', 'kg', 1, 64, 20, 28, 'Dry Store F2'],
    ['Fresh Eggs', 'Baking Ingredients', 'pcs', 'pcs', 1, 420, 200, 7.5, 'Cool Room F1'],
    ['Cornflour', 'Baking Ingredients', 'kg', 'kg', 1, 28, 12, 88, 'Dry Store F2'],
    ['Vanilla Essence', 'Flavouring Ingredients', 'l', 'l', 1, 7, 5, 620, 'Dry Store G1'],
    ['Red Velvet Colour Gel', 'Flavouring Ingredients', 'kg', 'kg', 1, 4.5, 3, 950, 'Dry Store G1'],
    ['Coffee Extract', 'Flavouring Ingredients', 'l', 'l', 1, 5.2, 4, 840, 'Dry Store G1'],
    ['Cinnamon Powder', 'Flavouring Ingredients', 'kg', 'kg', 1, 4.8, 3, 680, 'Dry Store G2'],
    ['Roasted Almonds', 'Nuts and Dry Fruits', 'kg', 'kg', 1, 16, 12, 890, 'Cool Room H1'],
    ['Cashew Nuts', 'Nuts and Dry Fruits', 'kg', 'kg', 1, 14, 12, 920, 'Cool Room H1'],
    ['Walnut Halves', 'Nuts and Dry Fruits', 'kg', 'kg', 1, 7, 10, 1180, 'Cool Room H1'], // Low stock
    ['Pistachios (Shelled)', 'Nuts and Dry Fruits', 'kg', 'kg', 1, 6, 8, 1450, 'Cool Room H1'], // Low stock
    ['Black Currants & Raisins', 'Nuts and Dry Fruits', 'kg', 'kg', 1, 21, 10, 420, 'Cool Room H2'],
    ['Cherry Filling (Tinned)', 'Fruit Ingredients', 'kg', 'kg', 1, 19, 10, 380, 'Dry Store I1'],
    ['Blueberry Filling', 'Fruit Ingredients', 'kg', 'kg', 1, 14, 8, 490, 'Dry Store I1'],
    ['Mango Fruit Pulp', 'Fruit Ingredients', 'kg', 'kg', 1, 25, 10, 210, 'Chiller I1'],
    ['Fondant Paste (White)', 'Decoration Materials', 'kg', 'kg', 1, 28, 12, 360, 'Cool Room J1'],
    ['Sugar Sprinkles Assorted', 'Decoration Materials', 'kg', 'kg', 1, 11, 5, 520, 'Dry Store J1'],
    ['Vegetable Puff Masala Mix', 'Purchased Components', 'kg', 'kg', 1, 24, 10, 185, 'Chiller K1'],
    ['Espresso Coffee Beans', 'Purchased Components', 'kg', 'kg', 1, 18, 10, 980, 'Dry Store K1'],
  ];

  const ingredients: Ingredient[] = ingSpecs.map((spec, idx) => ({
    id: `ing-${idx + 1}`,
    code: formatReferenceNumber('ING', null, idx + 1),
    name: spec[0],
    category: spec[1],
    baseUnit: spec[2],
    purchaseUnit: spec[2] === 'pcs' ? 'pcs' : spec[2] === 'l' ? 'l' : 'kg',
    conversionFactor: 1,
    availableQty: spec[5],
    reservedQty: idx % 5 === 0 ? Math.min(8, Math.round(spec[5] * 0.12)) : 0,
    reorderLevel: spec[6],
    unitCost: spec[7],
    preferredSupplierId: suppliers[idx % suppliers.length].id,
    storageLocation: spec[8],
    shelfLifeDays: spec[1] === 'Dairy Ingredients' ? 10 : 120,
    archived: false,
    updatedAt: daysAgoIso(randInt(0, 12)),
  }));

  // Packaging Materials (20 items)
  const packSpecs: [string, PackagingMaterial['category'], string, UnitCode, number, number, number][] = [
    ['Cake Box 1 kg White', 'Cake Boxes', '10 × 10 × 5 in', 'pcs', 24, 210, 80],
    ['Cake Box 500 g Window', 'Cake Boxes', '8 × 8 × 4 in', 'pcs', 16, 185, 80],
    ['Cake Box 2 kg Tall', 'Cake Boxes', '12 × 12 × 8 in', 'pcs', 48, 38, 40], // Low stock
    ['Pastry Box (Single)', 'Pastry Boxes', '4 × 4 × 3.5 in', 'pcs', 6, 420, 150],
    ['Pastry Box (Pack of 4)', 'Pastry Boxes', '8 × 8 × 3.5 in', 'pcs', 14, 160, 60],
    ['Bread Bag Printed', 'Bread Bags', '14 × 6 in', 'pcs', 2.5, 920, 300],
    ['Cookie Zip Pouch 250 g', 'Cookie Pouches', '16 × 22 cm', 'pcs', 5.5, 340, 120],
    ['Kraft Paper Carry Bag M', 'Paper Bags', '10 × 12 × 5 in', 'pcs', 8.5, 290, 120],
    ['Kraft Paper Carry Bag L', 'Paper Bags', '12 × 15 × 6 in', 'pcs', 12, 195, 80],
    ['Cupcake Box (Pack of 6)', 'Pastry Boxes', '9.5 × 6.5 × 3.5 in', 'pcs', 18, 125, 50],
    ['Cake Board Gold 8 in', 'Cake Boards', '8 in Round', 'pcs', 11, 240, 80],
    ['Cake Board Gold 10 in', 'Cake Boards', '10 in Round', 'pcs', 15, 215, 80],
    ['Cake Board Gold 12 in', 'Cake Boards', '12 in Round', 'pcs', 24, 52, 40],
    ['Satin Ribbon Terracotta', 'Decorative Ribbons', '25 mm × 20 m', 'pack', 65, 28, 12],
    ['Product Barcode Label Roll', 'Product Labels', '50 × 25 mm (1000/roll)', 'pack', 145, 19, 8],
    ['Brownie Box (Pack of 2)', 'Disposable Containers', '6 × 3.5 × 2 in', 'pcs', 7, 260, 100],
    ['Coffee Cup 250 ml w/ Lid', 'Disposable Containers', '250 ml Paper', 'pcs', 4.5, 480, 150],
    ['Festival Gift Hamper Box', 'Cake Boxes', '14 × 10 × 4 in Rigid', 'pcs', 85, 42, 20],
    ['Butter Paper Sheets', 'Bread Bags', '12 × 12 in', 'pack', 120, 24, 10],
    ['Puff Paper Sleeve', 'Paper Bags', '6 × 4 in', 'pcs', 1.8, 1200, 300],
  ];

  const packaging: PackagingMaterial[] = packSpecs.map((p, i) => ({
    id: `pkg-${i + 1}`,
    code: formatReferenceNumber('PKG', null, i + 1),
    name: p[0],
    category: p[1],
    dimensions: p[2],
    unit: p[3],
    unitCost: p[4],
    availableQty: p[5],
    reorderLevel: p[6],
    preferredSupplierId: suppliers[i % 2 === 0 ? 4 : 10].id,
    applicableCategoryIds: i < 3 ? ['cakes'] : i < 5 ? ['pastries'] : ['bread'],
    active: true,
  }));

  // Finished Products (56 rich items including all 16 mandatory prompt products)
  const productSpecs: [string, string, UnitCode, number, number, number, number, string][] = [
    // Mandatory showcase products
    ['Classic White Bread', 'bread', 'loaf', 45, 36, 22, 3, 'Soft everyday sliced white loaf'],
    ['Wheat Bread', 'bread', 'loaf', 60, 48, 28, 3, 'Hearty whole wheat sandwich bread'],
    ['Milk Bread', 'bread', 'loaf', 55, 44, 26, 3, 'Tender lightly sweetened milk loaf'],
    ['Butter Bun', 'buns', 'pcs', 25, 20, 10, 2, 'Golden glazed butter bun'],
    ['Vegetable Puff', 'puffs', 'pcs', 30, 24, 13, 1, 'Flaky puff with spiced vegetable filling'],
    ['Chocolate Doughnut', 'desserts', 'pcs', 65, 52, 28, 2, 'Glazed ring doughnut topped with chocolate'],
    ['Butter Croissant', 'pastries', 'pcs', 85, 68, 36, 2, 'Laminated flaky French butter croissant'],
    ['Chocolate Brownie', 'desserts', 'pcs', 90, 72, 38, 4, 'Fudgy dark chocolate walnut brownie'],
    ['Black Forest Pastry', 'pastries', 'pcs', 95, 76, 42, 2, 'Classic cherry & cream layered slice'],
    ['Red Velvet Pastry', 'pastries', 'pcs', 110, 88, 48, 2, 'Velvety sponge with cream cheese frosting'],
    ['Butter Cookies', 'cookies', 'pack', 150, 120, 62, 30, '250 g crisp Danish-style butter cookies'],
    ['Chocolate Cookies', 'cookies', 'pack', 180, 145, 76, 30, '250 g rich dark chocolate chip cookies'],
    ['Vanilla Celebration Cake', 'cakes', 'kg', 650, 520, 290, 3, '1 kg classic whipped vanilla sponge cake'],
    ['Black Forest Cake', 'cakes', 'kg', 850, 680, 370, 3, '1 kg chocolate sponge, cherries & cream'],
    ['Chocolate Truffle Cake', 'cakes', 'kg', 1050, 840, 470, 3, '1 kg dense ganache truffle cake'],
    ['Red Velvet Cake', 'cakes', 'kg', 1250, 1000, 540, 3, '1 kg red velvet with cream cheese icing'],

    // Additional realistic catalog
    ['Multigrain Seeded Bread', 'bread', 'loaf', 85, 68, 40, 3, 'Artisan loaf topped with toasted seeds'],
    ['Artisan Sourdough Boule', 'bread', 'loaf', 160, 130, 68, 3, 'Naturally leavened crusty sourdough'],
    ['Garlic Herb Focaccia', 'bread', 'loaf', 120, 96, 52, 2, 'Olive oil flatbread with rosemary'],
    ['Ragi Healthy Loaf', 'bread', 'loaf', 75, 60, 34, 3, 'Finger millet blended bread'],
    ['Pineapple Cream Cake', 'cakes', 'kg', 720, 580, 315, 3, 'Tropical pineapple layered cake'],
    ['Butterscotch Crunch Cake', 'cakes', 'kg', 780, 625, 340, 3, 'Caramel praline & butterscotch sponge'],
    ['Belgian Chocolate Mousse Cake', 'cakes', 'kg', 1350, 1080, 595, 2, 'Silky 55% couverture mousse cake'],
    ['Blueberry Cheesecake', 'cakes', 'kg', 1650, 1320, 740, 3, 'Baked cream cheese tart with blueberry'],
    ['Mango Fresh Cream Cake', 'cakes', 'kg', 890, 710, 395, 2, 'Seasonal Alphonso mango cream cake'],
    ['Strawberry Swirl Cake', 'cakes', 'kg', 820, 655, 360, 2, 'Light sponge with strawberry compote'],
    ['Coffee Mocha Pastry', 'pastries', 'pcs', 105, 84, 46, 2, 'Espresso soaked sponge with mocha cream'],
    ['Chocolate Almond Croissant', 'pastries', 'pcs', 115, 92, 50, 2, 'Filled croissant with roasted almonds'],
    ['Blueberry Danish', 'pastries', 'pcs', 95, 76, 42, 2, 'Flaky pastry with blueberry glaze'],
    ['Pineapple Pastry', 'pastries', 'pcs', 75, 60, 32, 2, 'Classic pineapple cream slice'],
    ['Oatmeal Raisin Cookies', 'cookies', 'pack', 165, 132, 68, 30, '250 g hearty oat & raisin cookies'],
    ['Almond Biscotti', 'cookies', 'pack', 220, 175, 94, 45, '250 g twice-baked crisp almond cookies'],
    ['Cashew Shortbread', 'cookies', 'pack', 195, 155, 82, 30, '250 g buttery cashew melt-aways'],
    ['Salt & Jeera Biscuits', 'biscuits', 'pack', 95, 76, 38, 45, '200 g savoury cumin tea biscuits'],
    ['Cardamom Elaichi Rusk', 'biscuits', 'pack', 80, 64, 34, 60, '300 g twice-toasted crispy tea rusk'],
    ['Milk Osmania Biscuits', 'biscuits', 'pack', 110, 88, 45, 45, '250 g classic sweet-salt tea biscuits'],
    ['Coconut Macroon Biscuits', 'biscuits', 'pack', 135, 108, 56, 30, '200 g toasted coconut biscuits'],
    ['Jam Bun (Classic)', 'buns', 'pcs', 28, 22, 11, 2, 'Soft bun with fruity jam filling'],
    ['Honey Glazed Bun', 'buns', 'pcs', 32, 25, 13, 2, 'Sweet bun brushed with honey glaze'],
    ['Sesame Burger Buns (Pack 4)', 'buns', 'pack', 55, 44, 24, 3, '4 soft toasted burger rolls'],
    ['Ladi Pav (Pack of 6)', 'buns', 'pack', 45, 36, 20, 2, 'Soft Mumbai-style dinner rolls'],
    ['Paneer Masala Puff', 'puffs', 'pcs', 45, 36, 20, 1, 'Flaky puff stuffed with spiced paneer'],
    ['Mushroom Cheese Puff', 'puffs', 'pcs', 50, 40, 23, 1, 'Savoury mushroom & cheese pastry'],
    ['Egg Puff', 'puffs', 'pcs', 40, 32, 18, 1, 'Spiced boiled egg wrapped in puff'],
    ['Veg Cream Roll', 'snacks', 'pcs', 35, 28, 15, 2, 'Crispy horn filled with savoury cream'],
    ['Baked Cheese Straws', 'snacks', 'pack', 120, 96, 48, 21, '150 g twisted cheddar pastry sticks'],
    ['Mini Pizza Bun', 'snacks', 'pcs', 55, 44, 24, 1, 'Herbed tomato sauce & cheese bun'],
    ['Chocolate Cupcake', 'desserts', 'pcs', 60, 48, 26, 2, 'Moist cocoa cupcake with swirl'],
    ['Red Velvet Cupcake', 'desserts', 'pcs', 75, 60, 32, 2, 'Cupcake topped with cream cheese'],
    ['Caramel Custard Jar', 'desserts', 'pcs', 110, 88, 48, 3, 'Silky baked custard dessert jar'],
    ['Dark Truffle Box (6 pcs)', 'chocolates', 'box', 280, 224, 128, 30, 'Hand-rolled ganache truffle box'],
    ['Assorted Praline Box (12 pcs)', 'chocolates', 'box', 520, 415, 245, 30, 'Gift box of nutty chocolate pralines'],
    ['Filter Coffee (Artisan)', 'beverages', 'pcs', 65, 52, 22, 1, 'Freshly brewed South Indian filter coffee'],
    ['Iced Chocolate Mocha', 'beverages', 'pcs', 135, 108, 48, 1, 'Chilled espresso with dark chocolate'],
    ['Classic Cold Coffee', 'beverages', 'pcs', 120, 96, 42, 1, 'Creamy blended iced coffee'],
    ['Celebration Hamper Box', 'festival', 'box', 950, 760, 440, 14, 'Assorted cookies, brownies & chocolates'],
  ];

  const products: Product[] = productSpecs.map((sp, i) => {
    const st = CAT_STYLES[sp[1]] ?? CAT_STYLES.bread;
    const code = formatReferenceNumber('PRD', null, i + 1);
    return {
      id: `prd-${i + 1}`,
      code,
      sku: `Poeage-${sp[1].slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
      barcode: `89099${String(1000000 + i).padStart(7, '0')}`,
      name: sp[0],
      categoryId: sp[1],
      description: sp[7],
      imageUrl: bakeryArtUrl(sp[0], st.bg1, st.bg2, st.accent, st.emoji),
      productType: sp[1] === 'beverages' ? 'Beverage' : 'Manufactured Product',
      unit: sp[2],
      sellingPrice: sp[3],
      wholesalePrice: sp[4],
      standardCost: sp[5],
      taxRate: sp[1] === 'bread' ? 0 : sp[1] === 'chocolates' ? 18 : 5,
      reorderLevel: sp[1] === 'cakes' ? 4 : 15,
      shelfLifeDays: sp[6],
      availableBranchIds: branchIds,
      active: true,
      archived: false,
      createdAt: daysAgoIso(60),
      updatedAt: daysAgoIso(randInt(1, 15)),
    };
  });

  // Variants for cakes & cookies
  const variants: ProductVariant[] = [];
  let varSeq = 1;
  for (const p of products) {
    if (p.categoryId === 'cakes') {
      const weights: [string, number, number][] = [
        ['500 g', 500, 0.55],
        ['1 kg', 1000, 1],
        ['1.5 kg', 1500, 1.45],
        ['2 kg', 2000, 1.9],
      ];
      for (const [label, grams, mult] of weights) {
        variants.push({
          id: `var-${varSeq}`,
          productId: p.id,
          name: `${label} (Eggless Option)`,
          sku: `${p.sku}-${grams}G`,
          barcode: `89088${String(1000000 + varSeq).padStart(7, '0')}`,
          weightGrams: grams,
          isEgglessLabel: true,
          sellingPrice: Math.round((p.sellingPrice * mult) / 10) * 10,
          wholesalePrice: Math.round((p.wholesalePrice * mult) / 10) * 10,
          standardCost: roundMoney(p.standardCost * mult),
          active: true,
        });
        varSeq++;
      }
    } else if (p.categoryId === 'cookies') {
      for (const [label, grams, mult] of [
        ['250 g Pack', 250, 1],
        ['500 g Family Pack', 500, 1.85],
      ] as [string, number, number][]) {
        variants.push({
          id: `var-${varSeq}`,
          productId: p.id,
          name: label,
          sku: `${p.sku}-${grams}G`,
          barcode: `89088${String(1000000 + varSeq).padStart(7, '0')}`,
          weightGrams: grams,
          sellingPrice: Math.round((p.sellingPrice * mult) / 5) * 5,
          wholesalePrice: Math.round((p.wholesalePrice * mult) / 5) * 5,
          standardCost: roundMoney(p.standardCost * mult),
          active: true,
        });
        varSeq++;
      }
    }
  }

  const priceLists: PriceList[] = [
    {
      id: 'pl-retail',
      code: 'PL-RET',
      name: 'Standard Retail Price List',
      type: 'Retail',
      discountPercent: 0,
      effectiveFrom: daysAgoIso(90),
      priority: 1,
      active: true,
    },
    {
      id: 'pl-wholesale',
      code: 'PL-WHL',
      name: 'Wholesale Partner Price List',
      type: 'Wholesale',
      discountPercent: 20,
      effectiveFrom: daysAgoIso(90),
      priority: 2,
      active: true,
    },
    {
      id: 'pl-corp',
      code: 'PL-CRP',
      name: 'Corporate Events Price List',
      type: 'Corporate',
      discountPercent: 12,
      effectiveFrom: daysAgoIso(60),
      priority: 3,
      active: true,
    },
    {
      id: 'pl-fest',
      code: 'PL-FES',
      name: 'Seasonal Celebration Offer',
      type: 'Seasonal',
      discountPercent: 8,
      effectiveFrom: daysAgoIso(10),
      effectiveTo: daysFromNowIso(20),
      priority: 4,
      active: true,
    },
  ];

  const offers: OfferRule[] = [
    {
      id: 'off-1',
      code: 'OFF-001',
      name: 'Welcome Bakery 10%',
      offerType: 'Coupon',
      couponCode: 'PoeageFRESH10',
      minPurchaseValue: 400,
      discountValue: 10,
      maxDiscount: 150,
      usageLimit: 500,
      usedCount: 64,
      effectiveFrom: daysAgoIso(30),
      effectiveTo: daysFromNowIso(60),
      active: true,
    },
    {
      id: 'off-2',
      code: 'OFF-002',
      name: 'Evening Pastry Combo',
      offerType: 'Percentage',
      applicableCategoryId: 'pastries',
      minPurchaseValue: 200,
      discountValue: 15,
      maxDiscount: 120,
      usageLimit: 300,
      usedCount: 41,
      effectiveFrom: daysAgoIso(15),
      effectiveTo: daysFromNowIso(30),
      active: true,
    },
    {
      id: 'off-3',
      code: 'OFF-003',
      name: 'Cake Celebration Flat ₹100',
      offerType: 'Coupon',
      couponCode: 'CELEBRATE100',
      applicableCategoryId: 'cakes',
      minPurchaseValue: 900,
      discountValue: 100,
      usageLimit: 200,
      usedCount: 28,
      effectiveFrom: daysAgoIso(20),
      effectiveTo: daysFromNowIso(45),
      active: true,
    },
  ];

  // Recipes (32 detailed BOM recipes linked to products)
  const recipes: Recipe[] = products.slice(0, 32).map((p, idx) => {
    const ing1 = ingredients[p.categoryId === 'bread' ? 0 : p.categoryId === 'cakes' ? 32 : 0];
    const ing2 = ingredients[5]; // sugar
    const ing3 = ingredients[10]; // butter
    const ing4 = ingredients[p.name.toLowerCase().includes('chocolate') || p.name.toLowerCase().includes('black forest') ? 18 : 13];
    const ing5 = ingredients[p.categoryId === 'bread' ? 28 : 29]; // yeast or baking powder
    const batchOutput = p.categoryId === 'cakes' ? 6 : p.categoryId === 'bread' ? 20 : 24;

    const lineDefs: [Ingredient, number, UnitCode][] = [
      [ing1, p.categoryId === 'bread' ? 6.5 : p.categoryId === 'cakes' ? 2.4 : 2.0, 'kg'],
      [ing2, p.categoryId === 'bread' ? 0.6 : 1.5, 'kg'],
      [ing3, p.categoryId === 'bread' ? 0.4 : 1.1, 'kg'],
      [ing4, p.categoryId === 'bread' ? 1.8 : 1.4, ing4.baseUnit],
      [ing5, p.categoryId === 'bread' ? 120 : 80, 'g'],
    ];

    const recipeIngs = lineDefs.map(([ing, qty, u]) => {
      const baseQty = convertUnit(qty, u, ing.baseUnit);
      return {
        ingredientId: ing.id,
        ingredientName: ing.name,
        quantity: qty,
        unit: u,
        baseQuantity: Math.round(baseQty * 1000) / 1000,
        baseUnit: ing.baseUnit,
        unitCostSnapshot: ing.unitCost,
        lineCost: calculateIngredientLineCost(baseQty, ing.unitCost),
      };
    });

    const pkg = packaging[p.categoryId === 'cakes' ? 0 : p.categoryId === 'bread' ? 5 : 3];
    const pkgQty = batchOutput;
    const pkgLines = [
      {
        packagingId: pkg.id,
        packagingName: pkg.name,
        quantity: pkgQty,
        unitCostSnapshot: pkg.unitCost,
        lineCost: roundMoney(pkgQty * pkg.unitCost),
      },
    ];

    const matCost = roundMoney(recipeIngs.reduce((a, b) => a + b.lineCost, 0));
    const pkgCost = roundMoney(pkgLines.reduce((a, b) => a + b.lineCost, 0));
    const laborAllowance = p.categoryId === 'cakes' ? 320 : 180;
    const overheadAllowance = p.categoryId === 'cakes' ? 240 : 140;
    const costed = calculateRecipeCosting({
      materialCost: matCost,
      packagingCost: pkgCost,
      laborAllowance,
      overheadAllowance,
      expectedOutput: batchOutput,
      expectedLossPercent: 3,
    });

    const rId = `rcp-${idx + 1}`;
    p.recipeId = rId;

    return {
      id: rId,
      code: formatReferenceNumber('RCP', null, idx + 1),
      name: `${p.name} — Standard Batch`,
      productId: p.id,
      version: idx % 7 === 0 ? 2 : 1,
      expectedOutput: batchOutput,
      outputUnit: p.unit,
      ingredients: recipeIngs,
      packaging: pkgLines,
      laborAllowance,
      overheadAllowance,
      expectedLossPercent: 3,
      materialCost: costed.materialCost,
      packagingCost: costed.packagingCost,
      estimatedBatchCost: costed.estimatedBatchCost,
      estimatedUnitCost: costed.estimatedUnitCost,
      notes: 'Fictional demonstration BOM formula for costing & inventory simulation only.',
      status: 'Active',
      updatedAt: daysAgoIso(randInt(2, 25)),
    };
  });

  // Employees (26 fictional staff)
  const empNames = [
    'Karthik Subramanian', 'Meenakshi Sundaram', 'Senthil Nathan', 'Divya Krishnan',
    'Aravind Raj', 'Prabhu Deva', 'Murugan Vel', 'Ananya Balasubramanian',
    'Ramesh Babu', 'Lakshmi Narayanan', 'Vignesh Kumar', 'Sridevi Iyer',
    'Kavitha Selvam', 'Surya Prakash', 'Nithya Ramesh', 'Sathish Kumar',
    'Keerthana Devi', 'Manikandan R', 'Aishwarya S', 'Balamurugan T',
    'Harini P', 'Gokul Nath', 'Swathi Mohan', 'Dharani K', 'Vikramjit S', 'Janani V',
  ];
  const empRoles: [string, Employee['department'], number][] = [
    ['Branch Manager', 'HR & Admin', 48000],
    ['Production Supervisor', 'Production', 42000],
    ['Master Baker', 'Production', 36000],
    ['Cake Decorator', 'Decoration', 34000],
    ['Pastry Chef', 'Production', 35000],
    ['Cashier', 'Sales & POS', 21000],
    ['Sales Executive', 'Sales & POS', 24000],
    ['Inventory Clerk', 'Inventory', 23000],
    ['Delivery Executive', 'Delivery', 19000],
    ['Accountant', 'Finance', 38000],
    ['Packaging Staff', 'Production', 17500],
  ];

  const employees: Employee[] = empNames.map((name, i) => {
    const r = empRoles[i % empRoles.length];
    return {
      id: `emp-${i + 1}`,
      empId: formatReferenceNumber('EMP', null, i + 1),
      name,
      designation: r[0],
      department: r[1],
      branchId: branchIds[i % branchIds.length],
      employmentType: i % 9 === 0 ? 'Part-Time' : 'Full-Time',
      joiningDate: daysAgoIso(randInt(60, 900)),
      mobile: `+91 97XXX XX${String(200 + i).slice(-3)}`,
      email: `emp${i + 1}@poeagedemo.example.com`,
      shift:
        r[1] === 'Production'
          ? 'Early Morning (04:00-12:00)'
          : r[1] === 'Sales & POS'
            ? i % 2 === 0
              ? 'Morning (08:00-16:00)'
              : 'Afternoon (13:00-21:00)'
            : 'General (09:00-18:00)',
      basicSalary: r[2],
      allowances: randInt(1500, 4500),
      deductions: randInt(400, 1200),
      active: true,
    };
  });

  // Customers (80 fictional Indian customers)
  const firstNames = ['Aarav', 'Diya', 'Rohan', 'Priya', 'Karthik', 'Neha', 'Vikram', 'Sneha', 'Arjun', 'Lavanya', 'Siddharth', 'Pavithra', 'Naveen', 'Gayathri', 'Pradeep', 'Shruti', 'Harish', 'Deepa', 'Surya', 'Ramya'];
  const lastNames = ['Krishnan', 'Subramanian', 'Nair', 'Reddy', 'Sundaram', 'Iyer', 'Menon', 'Pillai', 'Rajan', 'Balasubramanian', 'Venkat', 'Murugan', 'Sharma', 'Patel', 'Govind'];
  const cities = ['Erode', 'Salem', 'Coimbatore', 'Tiruppur', 'Karur', 'Namakkal'];
  const corpNames = ['Kongu Tech Park Café', 'Kaveri Sweets & Events', 'Sri Murugan Hospitality', 'Apex Corporate Catering', 'Breeze Bistro Salem', 'Hillview Boutique Hotel'];

  const customers: Customer[] = Array.from({ length: 80 }, (_, i) => {
    const isCorp = i < 6;
    const isWholesale = i >= 6 && i < 14;
    const fname = firstNames[i % firstNames.length];
    const lname = lastNames[(i * 3) % lastNames.length];
    const cat: Customer['category'] = isCorp
      ? 'Corporate'
      : isWholesale
        ? 'Wholesale'
        : i % 3 === 0
          ? 'Repeat'
          : 'Retail';
    return {
      id: `cus-${i + 1}`,
      code: formatReferenceNumber('CUS', null, i + 1, 6),
      name: isCorp ? corpNames[i] : isWholesale ? `${lname} Bakery Mart — Demo` : `${fname} ${lname}`,
      category: cat,
      mobile: `+91 96XXX XX${String(300 + i).slice(-3)}`,
      email: `customer${i + 1}@example.com`,
      city: cities[i % cities.length],
      companyName: isCorp || isWholesale ? `${lname} Ventures (Demo)` : undefined,
      creditLimit: isCorp ? 100000 : isWholesale ? 75000 : 5000,
      outstandingBalance: isCorp || isWholesale ? randInt(4000, 28000) : i % 11 === 0 ? randInt(250, 1200) : 0,
      loyaltyPoints: randInt(40, 1450),
      totalSpent: randInt(1200, 48000),
      ordersCount: randInt(1, 24),
      birthday: `${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
      archived: false,
      createdAt: daysAgoIso(randInt(15, 360)),
    };
  });

  // Inventory Batches (Finished + Ingredient)
  const inventoryBatches: InventoryBatch[] = [];
  const stockMovements: StockMovement[] = [];
  let invSeq = 1;
  let movSeq = 1;

  for (const p of products) {
    for (const bId of branchIds) {
      const qty = p.categoryId === 'cakes' ? randInt(4, 14) : randInt(18, 55);
      // Make a handful approaching expiry and a couple recorded expired for demo alerts
      const isExpiringSoon = invSeq % 19 === 0;
      const isExpired = invSeq === 29 || invSeq === 71;
      const expDate = isExpired
        ? daysAgoIso(2)
        : isExpiringSoon
          ? daysFromNowIso(1)
          : daysFromNowIso(Math.max(2, p.shelfLifeDays));
      const bNum = formatReferenceNumber('FIN', currentYear, invSeq);
      const status = calculateExpiryStatus(expDate, 3);
      inventoryBatches.push({
        id: `ib-f-${invSeq}`,
        batchNumber: bNum,
        itemType: 'finished',
        itemId: p.id,
        itemName: p.name,
        skuOrCode: p.sku,
        branchId: bId,
        sourceRef: 'Opening Balance',
        receivedDate: daysAgoIso(1),
        productionDate: daysAgoIso(1),
        expiryDate: expDate,
        originalQty: qty + 10,
        availableQty: qty,
        reservedQty: p.categoryId === 'cakes' && rand() > 0.65 ? 1 : 0,
        unit: p.unit,
        unitCost: p.standardCost,
        status: isExpired ? 'Recorded Expired' : status,
      });
      invSeq++;
    }
  }

  for (const ing of ingredients.slice(0, 36)) {
    const isSoon = movSeq % 11 === 0;
    const expDate = isSoon ? daysFromNowIso(2) : daysFromNowIso(Math.max(15, ing.shelfLifeDays));
    const bNum = formatReferenceNumber('RAW', currentYear, movSeq);
    inventoryBatches.push({
      id: `ib-i-${movSeq}`,
      batchNumber: bNum,
      itemType: 'ingredient',
      itemId: ing.id,
      itemName: ing.name,
      skuOrCode: ing.code,
      branchId: 'br-erode-ck',
      sourceRef: 'Opening Balance',
      receivedDate: daysAgoIso(randInt(4, 25)),
      expiryDate: expDate,
      originalQty: ing.availableQty + 20,
      availableQty: ing.availableQty,
      reservedQty: ing.reservedQty,
      unit: ing.baseUnit,
      unitCost: ing.unitCost,
      status: calculateExpiryStatus(expDate, 3),
    });
    stockMovements.push({
      id: `mov-${movSeq}`,
      movementRef: formatReferenceNumber('MOV', currentYear, movSeq),
      itemType: 'ingredient',
      itemId: ing.id,
      itemName: ing.name,
      batchNumber: bNum,
      branchId: 'br-erode-ck',
      type: 'Opening Balance',
      quantity: ing.availableQty,
      unit: ing.baseUnit,
      unitCost: ing.unitCost,
      sourceRef: 'SEED-OPEN',
      userName: 'Karthik Subramanian',
      reason: 'Initial demonstration opening balance',
      date: daysAgoIso(randInt(5, 28)),
    });
    movSeq++;
  }

  // Production Orders & Batches (36 orders)
  const productionStatuses: ProductionOrder['status'][] = [
    'Planned',
    'Materials Reserved',
    'In Production',
    'Output Recorded',
    'Documentation Review Pending',
    'Finished Stock Received',
    'Completed',
  ];
  const productionOrders: ProductionOrder[] = [];
  const productionBatches: ProductionBatch[] = [];
  const teams = ['Morning Bread Crew', 'Pastry Laminating Team', 'Celebration Cake Team', 'Cookies & Rusks Crew'];

  for (let i = 0; i < 36; i++) {
    const rcp = recipes[i % recipes.length];
    const p = products.find((x) => x.id === rcp.productId) ?? products[0];
    const st = i < 12 ? productionStatuses[i % productionStatuses.length] : pick(productionStatuses);
    const plannedQty = rcp.expectedOutput * (i % 3 === 0 ? 2 : 1);
    const isCompleted = ['Output Recorded', 'Documentation Review Pending', 'Finished Stock Received', 'Completed'].includes(st);
    const actualOut = isCompleted ? Math.max(1, plannedQty - randInt(0, 2)) : 0;
    const acceptableOut = isCompleted ? Math.max(0, actualOut - (i % 5 === 0 ? 1 : 0)) : 0;
    const y = calculateBatchYield(plannedQty, actualOut, acceptableOut);
    const sched = i < 10 ? new Date().toISOString() : daysAgoIso(randInt(1, 18));
    const orderNum = formatReferenceNumber('PRO', currentYear, i + 1);
    const poId = `pro-${i + 1}`;
    const estCost = roundMoney((rcp.estimatedBatchCost / rcp.expectedOutput) * plannedQty);

    productionOrders.push({
      id: poId,
      orderNumber: orderNum,
      branchId: 'br-erode-ck',
      productId: p.id,
      productName: p.name,
      recipeId: rcp.id,
      recipeVersion: rcp.version,
      plannedQty,
      recordedOutput: actualOut,
      acceptableOutput: acceptableOut,
      rejectedQty: y.rejectedQty,
      scheduledDate: sched,
      startTime: '05:30',
      expectedCompletion: '09:30',
      assignedTeam: teams[i % teams.length],
      priority: i % 6 === 0 ? 'Urgent' : i % 3 === 0 ? 'High' : 'Normal',
      materialStatus: st === 'Planned' ? 'Pending' : st === 'Materials Reserved' ? 'Reserved' : 'Issued',
      status: st,
      estimatedCost: estCost,
      actualCost: isCompleted ? roundMoney(estCost * (0.98 + rand() * 0.06)) : 0,
      notes: 'Scheduled central kitchen batch.',
      createdAt: sched,
      updatedAt: sched,
    });

    const bNum = formatReferenceNumber('BATCH', currentYear, i + 1);
    const bStatus: ProductionBatch['status'] =
      st === 'Planned' || st === 'Materials Reserved'
        ? 'Planned'
        : st === 'In Production'
          ? 'In Progress'
          : st === 'Output Recorded'
            ? 'Output Recorded'
            : st === 'Documentation Review Pending'
              ? 'Documentation Pending'
              : st === 'Finished Stock Received'
                ? 'Stock Received'
                : 'Closed';

    productionBatches.push({
      id: `bat-${i + 1}`,
      batchNumber: bNum,
      productionOrderId: poId,
      orderNumber: orderNum,
      branchId: 'br-erode-ck',
      productId: p.id,
      productName: p.name,
      recipeId: rcp.id,
      recipeVersion: rcp.version,
      plannedQty,
      actualOutput: actualOut,
      acceptableOutput: acceptableOut,
      rejectedQty: y.rejectedQty,
      yieldPercent: y.yieldPercent,
      totalCost: isCompleted ? roundMoney(estCost * 1.01) : estCost,
      actualUnitCost: acceptableOut > 0 ? roundMoney((estCost * 1.01) / acceptableOut) : rcp.estimatedUnitCost,
      productionDate: sched,
      expiryDate: daysFromNowIso(Math.max(2, p.shelfLifeDays)),
      assignedStaff: employees[i % 10].name,
      status: bStatus,
      stockReceived: st === 'Finished Stock Received' || st === 'Completed',
      reviewNotes: isCompleted ? 'Visual finish & weight check logged (demo administrative record).' : undefined,
      reviewerName: isCompleted ? 'Prabhu Deva' : undefined,
      reviewedAt: isCompleted ? sched : undefined,
      createdAt: sched,
    });
  }

  // Retail Sales, Invoices & Payments (130 sales over 32 days, with 18 today)
  const sales: Sale[] = [];
  const invoices: Invoice[] = [];
  const payments: PaymentRecord[] = [];
  const loyaltyTransactions: LoyaltyTransaction[] = [];
  const payMethods: PaymentMethod[] = ['Cash — Demo', 'UPI — Simulated', 'Card — Simulated', 'UPI — Simulated', 'Cash — Demo'];

  for (let i = 0; i < 130; i++) {
    const isToday = i < 18;
    const saleDate = isToday ? new Date(Date.now() - randInt(10, 360) * 60000).toISOString() : daysAgoIso(randInt(1, 31));
    const branchId = branchIds[i % branchIds.length];
    const cust = customers[i % customers.length];
    const numItems = randInt(1, 4);
    const items = [];
    let subtotal = 0;
    let taxAmount = 0;

    for (let j = 0; j < numItems; j++) {
      const p = products[randInt(0, products.length - 1)];
      const qty = p.categoryId === 'cakes' ? 1 : randInt(1, 3);
      const gross = roundMoney(qty * p.sellingPrice);
      const lineTax = roundMoney(gross * (p.taxRate / 100));
      subtotal = roundMoney(subtotal + gross);
      taxAmount = roundMoney(taxAmount + lineTax);
      items.push({
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        unit: p.unit,
        quantity: qty,
        unitPrice: p.sellingPrice,
        unitCost: p.standardCost,
        discountAmount: 0,
        taxRate: p.taxRate,
        taxAmount: lineTax,
        lineTotal: roundMoney(gross + lineTax),
      });
    }

    const disc = i % 7 === 0 ? roundMoney(subtotal * 0.05) : 0;
    const rawTotal = roundMoney(subtotal - disc + taxAmount);
    const finalTotal = Math.round(rawTotal);
    const rounding = roundMoney(finalTotal - rawTotal);
    const method = pick(payMethods);
    const isPartial = i % 19 === 0;
    const paid = isPartial ? Math.round(finalTotal * 0.6) : finalTotal;
    const balance = roundMoney(finalTotal - paid);

    const saleType: Sale['saleType'] =
      i % 9 === 0 ? 'Custom Cake' : i % 13 === 0 ? 'Wholesale' : 'Retail';
    const saleNumber = formatReferenceNumber('POS', currentYear, i + 1);
    const invoiceNumber = formatReferenceNumber('INV', currentYear, i + 1);
    const saleId = `sale-${i + 1}`;
    const invoiceId = `inv-${i + 1}`;

    sales.push({
      id: saleId,
      saleNumber,
      invoiceId,
      invoiceNumber,
      branchId,
      saleType,
      customerId: cust.id,
      customerName: cust.name,
      cashierName: 'Divya Krishnan',
      date: saleDate,
      items,
      subtotal,
      discountAmount: disc,
      taxAmount,
      roundingAdjustment: rounding,
      totalAmount: finalTotal,
      amountPaid: paid,
      outstandingBalance: balance,
      paymentMethod: method,
      paymentSplits: [{ method, amount: paid, reference: `SIM-${10000 + i}` }],
      status: isPartial ? 'Partially Paid' : 'Completed',
    });

    invoices.push({
      id: invoiceId,
      invoiceNumber,
      saleId,
      branchId,
      customerId: cust.id,
      customerName: cust.name,
      saleType,
      date: saleDate,
      dueDate: saleDate,
      subtotal,
      discount: disc,
      tax: taxAmount,
      totalAmount: finalTotal,
      amountPaid: paid,
      creditAmount: 0,
      outstandingBalance: balance,
      status: isPartial ? 'Partially Paid' : 'Paid',
    });

    payments.push({
      id: `pay-${i + 1}`,
      paymentRef: formatReferenceNumber('RCT', currentYear, i + 1),
      invoiceId,
      invoiceNumber,
      customerId: cust.id,
      customerName: cust.name,
      branchId,
      date: saleDate,
      amount: paid,
      method,
      type: 'Invoice Payment',
      reference: `SIM-REF-${10000 + i}`,
      recordedBy: 'Divya Krishnan',
    });

    if (i < 40) {
      loyaltyTransactions.push({
        id: `loy-${i + 1}`,
        customerId: cust.id,
        date: saleDate,
        type: 'Earned',
        points: Math.max(5, Math.floor(finalTotal / 20)),
        sourceRef: saleNumber,
        notes: 'Eligible retail sale loyalty points (demo rule)',
      });
    }
  }

  // Custom Cake Orders (36 orders — upcoming + active + completed)
  const occasions: CustomCakeOrder['occasion'][] = ['Birthday', 'Wedding', 'Anniversary', 'Engagement', 'Baby Shower', 'Corporate Celebration', 'Festival'];
  const cakeStatuses: CustomCakeOrder['status'][] = [
    'Enquiry', 'Quotation Prepared', 'Pending Deposit', 'Confirmed', 'Production Scheduled',
    'Preparing', 'Decorating', 'Packing', 'Ready for Pickup', 'Completed',
  ];
  const flavours = ['Chocolate Truffle', 'Red Velvet', 'Black Forest', 'Belgian Chocolate', 'Blueberry Cream', 'Butterscotch Crunch', 'Vanilla Berry'];
  const themes = ['Floral Gold Foil', 'Minimalist Pastel', 'Kids Cartoon Theme', 'Royal Tiered Pearl', 'Corporate Logo Topper', 'Fresh Berries & Drip', 'Vintage Lambeth Piped'];
  const designColors = ['#d8a35d', '#e7b5be', '#a64b29', '#7498c0', '#8ab89b', '#6d4c41', '#c78da8'];

  const customCakeOrders: CustomCakeOrder[] = Array.from({ length: 36 }, (_, i) => {
    const cust = customers[i % customers.length];
    const isUpcoming = i < 20;
    const dDate = isUpcoming ? daysFromNowIso(i % 14) : daysAgoIso(randInt(1, 20));
    const weight = [1, 1.5, 2, 2.5, 3, 4][i % 6];
    const tiers = weight >= 3 ? 3 : weight >= 2 ? 2 : 1;
    const basePrice = Math.round(weight * 950);
    const deco = tiers * 450;
    const pack = 120;
    const deliv = i % 2 === 0 ? 150 : 0;
    const total = basePrice + deco + pack + deliv;
    const depReq = Math.round(total * 0.4);
    const st = isUpcoming ? cakeStatuses[i % 9] : 'Completed';
    const depPaid = st === 'Enquiry' || st === 'Quotation Prepared' ? 0 : st === 'Completed' ? total : depReq;

    return {
      id: `cake-${i + 1}`,
      orderNumber: formatReferenceNumber('CAKE', currentYear, i + 1),
      branchId: branchIds[i % branchIds.length],
      customerId: cust.id,
      customerName: cust.name,
      contact: cust.mobile,
      occasion: occasions[i % occasions.length],
      deliveryDate: dDate,
      requiredTime: i % 2 === 0 ? '17:00' : '11:30',
      fulfillmentType: deliv > 0 ? 'Delivery — Demo' : 'Pickup',
      cakeType: tiers > 1 ? 'Tiered Celebration Cake' : 'Designer Cream Cake',
      flavour: flavours[i % flavours.length],
      weightKg: weight,
      shape: i % 3 === 0 ? 'Heart' : i % 4 === 0 ? 'Square' : 'Round',
      tiers,
      decorationCategory: tiers > 1 ? 'Fondant & Floral' : 'Buttercream Artisan',
      themeDescription: themes[i % themes.length],
      messageOnCake: `Best Wishes — ${cust.name.split(' ')[0]}!`,
      dietaryLabel: i % 2 === 0 ? 'Eggless Preference Label' : 'Standard',
      designColor: designColors[i % designColors.length],
      basePrice,
      decorationCharge: deco,
      packagingCharge: pack,
      deliveryCharge: deliv,
      discount: 0,
      totalAmount: total,
      depositRequired: depReq,
      depositPaid: depPaid,
      balanceAmount: total - depPaid,
      assignedBaker: 'Murugan Vel',
      assignedDecorator: 'Ananya Balasubramanian',
      status: st,
      notes: 'Demonstration custom cake record. Preferences are administrative labels only.',
      createdAt: daysAgoIso(randInt(1, 14)),
    };
  });

  // Customer Pre-orders & Wholesale Orders (24 orders)
  const customerOrders: CustomerOrder[] = Array.from({ length: 24 }, (_, i) => {
    const isWholesale = i < 10;
    const cust = customers[isWholesale ? i % 14 : 15 + i];
    const p1 = products[i % 15];
    const p2 = products[(i + 5) % 20];
    const q1 = isWholesale ? randInt(15, 40) : randInt(3, 10);
    const q2 = isWholesale ? randInt(10, 25) : randInt(2, 8);
    const up1 = isWholesale ? p1.wholesalePrice : p1.sellingPrice;
    const up2 = isWholesale ? p2.wholesalePrice : p2.sellingPrice;
    const total = roundMoney(q1 * up1 + q2 * up2);
    const dep = Math.round(total * (i % 3 === 0 ? 1 : 0.35));
    return {
      id: `ord-${i + 1}`,
      orderNumber: formatReferenceNumber('ORD', currentYear, i + 1),
      branchId: branchIds[i % branchIds.length],
      customerId: cust.id,
      customerName: cust.name,
      orderCategory: isWholesale ? 'Bulk Bakery Order' : (['Bread Pre-order', 'Pastry Order', 'Snack Box Order', 'Party Order'][i % 4] as CustomerOrder['orderCategory']),
      orderType: isWholesale ? 'Wholesale' : 'Pre-order',
      requestedDate: i < 14 ? daysFromNowIso(i % 7) : daysAgoIso(randInt(1, 15)),
      fulfillmentMethod: isWholesale ? 'Delivery — Demo' : 'Pickup',
      items: [
        { productId: p1.id, productName: p1.name, quantity: q1, unit: p1.unit, unitPrice: up1, lineTotal: roundMoney(q1 * up1) },
        { productId: p2.id, productName: p2.name, quantity: q2, unit: p2.unit, unitPrice: up2, lineTotal: roundMoney(q2 * up2) },
      ],
      totalAmount: total,
      depositPaid: dep,
      balanceAmount: roundMoney(total - dep),
      status: i < 5 ? 'Confirmed' : i < 10 ? 'Production Scheduled' : i < 14 ? 'Ready' : 'Fulfilled',
      notes: isWholesale ? 'Contracted wholesale pricing applied.' : 'Pre-order pickup counter.',
      createdAt: daysAgoIso(randInt(1, 10)),
    };
  });

  // Delivery Assignments (16 records)
  const deliveries: DeliveryAssignment[] = customCakeOrders
    .filter((c) => c.fulfillmentType === 'Delivery — Demo')
    .slice(0, 16)
    .map((c, i) => ({
      id: `del-${i + 1}`,
      deliveryRef: formatReferenceNumber('DLV', currentYear, i + 1),
      orderRef: c.orderNumber,
      customerName: c.customerName,
      branchId: c.branchId,
      deliveryDate: c.deliveryDate,
      deliveryTime: c.requiredTime,
      addressPlaceholder: `${14 + i * 3} Demo Street, ${branches.find((b) => b.id === c.branchId)?.city ?? 'Erode'} (Placeholder)`,
      assignedStaff: 'Vignesh Kumar',
      deliveryCharge: c.deliveryCharge,
      status:
        c.status === 'Completed'
          ? 'Delivered — Demo'
          : i % 4 === 0
            ? 'Out for Delivery — Demo'
            : i % 3 === 0
              ? 'Assigned'
              : 'Scheduled',
      notes: 'Simulated delivery assignment record.',
    }));

  // Stock Transfers (18 records)
  const transferStatuses: StockTransfer['status'][] = [
    'Requested', 'Approved', 'Dispatched — Demo', 'In Transit — Demo', 'Received',
  ];
  const stockTransfers: StockTransfer[] = Array.from({ length: 18 }, (_, i) => {
    const p = products[i % 16];
    const st = transferStatuses[i % transferStatuses.length];
    const qty = randInt(10, 35);
    return {
      id: `st-${i + 1}`,
      transferNumber: formatReferenceNumber('ST', currentYear, i + 1),
      sourceBranchId: 'br-erode-ck',
      destinationBranchId: branchIds[1 + (i % 3)],
      itemType: 'finished',
      itemId: p.id,
      itemName: p.name,
      requestedQty: qty,
      approvedQty: st === 'Requested' ? 0 : qty,
      receivedQty: st === 'Received' ? qty : 0,
      unit: p.unit,
      unitCost: p.standardCost,
      status: st,
      dispatchDate: st !== 'Requested' && st !== 'Approved' ? daysAgoIso(randInt(0, 4)) : undefined,
      expectedDate: daysFromNowIso(i % 2),
      receivedDate: st === 'Received' ? daysAgoIso(randInt(0, 2)) : undefined,
      assignedEmployee: 'Ramesh Babu',
      notes: 'Daily central kitchen replenishment.',
      createdAt: daysAgoIso(randInt(0, 8)),
    };
  });

  // Wastage Records (24 records)
  const wasteCats: WastageRecord['category'][] = [
    'Production Rejection', 'Recorded Ingredient Loss', 'Damaged Packaging',
    'Damaged Finished Product', 'Unsold Product', 'Recorded Expired Product', 'Spillage',
  ];
  const wastageRecords: WastageRecord[] = Array.from({ length: 24 }, (_, i) => {
    const isIng = i % 3 === 0;
    const item = isIng ? ingredients[i % ingredients.length] : products[i % products.length];
    const qty = isIng ? randInt(1, 5) : randInt(2, 8);
    const unitCost = isIng ? (item as Ingredient).unitCost : (item as Product).standardCost;
    return {
      id: `wst-${i + 1}`,
      wastageNumber: formatReferenceNumber('WST', currentYear, i + 1),
      branchId: branchIds[i % branchIds.length],
      itemType: isIng ? 'ingredient' : 'finished',
      itemId: item.id,
      itemName: item.name,
      category: wasteCats[i % wasteCats.length],
      quantity: qty,
      unit: isIng ? (item as Ingredient).baseUnit : (item as Product).unit,
      unitCost,
      totalCost: roundMoney(qty * unitCost),
      reason: 'Logged administrative demonstration variance.',
      date: i < 5 ? new Date().toISOString() : daysAgoIso(randInt(1, 24)),
      recordedBy: 'Prabhu Deva',
      approvalStatus: i < 3 ? 'Pending' : 'Approved',
      stockDeducted: i >= 3,
    };
  });

  // Purchase Orders, Goods Receipts & Supplier Payments
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 22 }, (_, i) => {
    const sup = suppliers[i % suppliers.length];
    const ing1 = ingredients[i % ingredients.length];
    const ing2 = ingredients[(i + 7) % ingredients.length];
    const q1 = randInt(15, 50);
    const q2 = randInt(10, 30);
    const sub = roundMoney(q1 * ing1.unitCost + q2 * ing2.unitCost);
    const tax = roundMoney(sub * 0.05);
    const st: PurchaseOrder['status'] =
      i < 4 ? 'Submitted' : i < 8 ? 'Approved' : i < 12 ? 'Ordered' : i < 15 ? 'Partially Received' : 'Received';
    return {
      id: `po-${i + 1}`,
      poNumber: formatReferenceNumber('PO', currentYear, i + 1),
      supplierId: sup.id,
      supplierName: sup.name,
      branchId: 'br-erode-ck',
      orderDate: daysAgoIso(randInt(1, 28)),
      expectedDate: daysFromNowIso(randInt(1, 6)),
      items: [
        {
          itemType: 'ingredient',
          itemId: ing1.id,
          itemName: ing1.name,
          unit: ing1.baseUnit,
          orderedQty: q1,
          receivedQty: st === 'Received' ? q1 : st === 'Partially Received' ? Math.floor(q1 * 0.5) : 0,
          unitCost: ing1.unitCost,
          lineTotal: roundMoney(q1 * ing1.unitCost),
        },
        {
          itemType: 'ingredient',
          itemId: ing2.id,
          itemName: ing2.name,
          unit: ing2.baseUnit,
          orderedQty: q2,
          receivedQty: st === 'Received' ? q2 : 0,
          unitCost: ing2.unitCost,
          lineTotal: roundMoney(q2 * ing2.unitCost),
        },
      ],
      subtotal: sub,
      taxAmount: tax,
      additionalCharges: 250,
      totalAmount: roundMoney(sub + tax + 250),
      amountPaid: st === 'Received' ? roundMoney(sub + tax + 250) : 0,
      status: st,
      notes: 'Regular raw material replenishment.',
      createdAt: daysAgoIso(randInt(1, 28)),
    };
  });

  const goodsReceipts: GoodsReceipt[] = purchaseOrders
    .filter((po) => po.status === 'Received' || po.status === 'Partially Received')
    .map((po, i) => ({
      id: `grn-${i + 1}`,
      grnNumber: formatReferenceNumber('GRN', currentYear, i + 1),
      poId: po.id,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      branchId: po.branchId,
      receivedDate: daysAgoIso(randInt(1, 14)),
      items: po.items
        .filter((it) => it.receivedQty > 0)
        .map((it) => ({
          itemType: it.itemType,
          itemId: it.itemId,
          itemName: it.itemName,
          receivedQty: it.receivedQty,
          acceptedQty: it.receivedQty,
          rejectedQty: 0,
          unit: it.unit,
          unitCost: it.unitCost,
          batchNumber: formatReferenceNumber('RAW', currentYear, 500 + i),
          expiryDate: daysFromNowIso(90),
        })),
      totalValue: po.totalAmount,
    }));

  const supplierPayments: SupplierPayment[] = purchaseOrders
    .filter((po) => po.amountPaid > 0)
    .map((po, i) => ({
      id: `spay-${i + 1}`,
      paymentRef: formatReferenceNumber('SPY', currentYear, i + 1),
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      poNumber: po.poNumber,
      date: daysAgoIso(randInt(0, 10)),
      amount: po.amountPaid,
      method: 'Bank Transfer — Simulated',
      reference: `SIM-NEFT-${2000 + i}`,
    }));

  // Expenses (36 records)
  const expCats: Expense['category'][] = [
    'Electricity', 'Water', 'Rent', 'Equipment Maintenance', 'Transportation',
    'Delivery Costs', 'Marketing', 'Cleaning Supplies', 'Office Expenses', 'Salaries',
  ];
  const expenses: Expense[] = Array.from({ length: 36 }, (_, i) => ({
    id: `exp-${i + 1}`,
    expenseRef: formatReferenceNumber('EXP', currentYear, i + 1),
    branchId: branchIds[i % branchIds.length],
    category: expCats[i % expCats.length],
    date: daysAgoIso(randInt(0, 30)),
    description: `${expCats[i % expCats.length]} — monthly demo entry`,
    amount: expCats[i % expCats.length] === 'Rent' ? 45000 : expCats[i % expCats.length] === 'Salaries' ? 120000 : randInt(1200, 14500),
    payee: 'Demo Vendor / Utility',
    paymentMethod: i % 3 === 0 ? 'Cash — Demo' : 'Bank Transfer — Simulated',
    status: i < 4 ? 'Pending Approval' : 'Paid',
  }));

  // Cashier Sessions
  const cashierSessions: CashierSession[] = [
    {
      id: 'cs-1',
      sessionRef: formatReferenceNumber('SHF', currentYear, 1),
      branchId: 'br-erode',
      counterNumber: 'Counter 1',
      cashierName: 'Divya Krishnan',
      openedAt: new Date(new Date().setHours(7, 30, 0, 0)).toISOString(),
      openingBalance: 5000,
      cashSales: 8420,
      cashRefunds: 0,
      cashExpenses: 450,
      expectedClosingCash: 12970,
      status: 'Open',
    },
    {
      id: 'cs-2',
      sessionRef: formatReferenceNumber('SHF', currentYear, 2),
      branchId: 'br-salem',
      counterNumber: 'Counter 1',
      cashierName: 'Surya Prakash',
      openedAt: daysAgoIso(1),
      closedAt: new Date(new Date().setHours(21, 45, 0, 0) - 86400000).toISOString(),
      openingBalance: 4000,
      cashSales: 14650,
      cashRefunds: 320,
      cashExpenses: 600,
      expectedClosingCash: 17730,
      countedClosingCash: 17700,
      variance: -30,
      status: 'Closed',
      notes: 'Minor ₹30 coin variance documented.',
    },
  ];

  // Stock Count Sessions
  const stockCounts: StockCountSession[] = [
    {
      id: 'sc-1',
      countRef: formatReferenceNumber('CNT', currentYear, 1),
      branchId: 'br-erode-ck',
      countDate: daysAgoIso(3),
      status: 'Approved',
      reviewer: 'Ramesh Babu',
      items: [
        {
          itemType: 'ingredient',
          itemId: ingredients[0].id,
          itemName: ingredients[0].name,
          systemQty: 245,
          countedQty: 240,
          variance: -5,
          unit: 'kg',
          reason: 'Sifting loss variance',
        },
        {
          itemType: 'ingredient',
          itemId: ingredients[5].id,
          itemName: ingredients[5].name,
          systemQty: 162,
          countedQty: 165,
          variance: 3,
          unit: 'kg',
          reason: 'Unrecorded opening bag',
        },
      ],
      createdAt: daysAgoIso(3),
    },
  ];

  // Attendance, Leave & Payroll
  const todayStr = new Date().toISOString().slice(0, 10);
  const attendance: AttendanceRecord[] = employees.slice(0, 20).map((e, i) => ({
    id: `att-${i + 1}`,
    employeeId: e.id,
    employeeName: e.name,
    branchId: e.branchId,
    date: todayStr,
    status: i === 7 ? 'On Leave' : i === 14 ? 'Half Day' : 'Present',
    checkIn: i === 7 ? undefined : e.shift.includes('04:00') ? '04:02' : '08:55',
    checkOut: i === 7 ? undefined : e.shift.includes('04:00') ? '12:08' : '17:04',
  }));

  const leaveRequests: LeaveRequest[] = [
    {
      id: 'lv-1',
      employeeId: employees[7].id,
      employeeName: employees[7].name,
      branchId: employees[7].branchId,
      leaveType: 'Casual',
      startDate: todayStr,
      endDate: daysFromNowIso(1).slice(0, 10),
      reason: 'Family function (demo)',
      status: 'Approved',
      approver: 'Kavitha Selvam',
    },
    {
      id: 'lv-2',
      employeeId: employees[3].id,
      employeeName: employees[3].name,
      branchId: employees[3].branchId,
      leaveType: 'Sick',
      startDate: daysFromNowIso(2).slice(0, 10),
      endDate: daysFromNowIso(2).slice(0, 10),
      reason: 'Medical appointment (demo)',
      status: 'Pending',
    },
  ];

  const prevMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().slice(0, 7);
  const payroll: PayrollRecord[] = employees.slice(0, 16).map((e, i) => {
    const calc = calculatePayroll({
      basicSalary: e.basicSalary,
      allowances: e.allowances,
      deductions: e.deductions,
    });
    return {
      id: `prl-${i + 1}`,
      payrollRef: formatReferenceNumber('PAY', currentYear, i + 1),
      month: prevMonth,
      employeeId: e.id,
      employeeName: e.name,
      branchId: e.branchId,
      basicSalary: e.basicSalary,
      allowances: e.allowances,
      deductions: e.deductions,
      grossPay: calc.grossPay,
      netPay: calc.netPay,
      status: 'Paid — Demo',
      paidDate: daysAgoIso(18),
    };
  });

  // Equipment (16 assets)
  const eqSpecs: [string, Equipment['category'], string, string, Equipment['status']][] = [
    ['Rotary Rack Oven #1', 'Bakery Ovens', 'BakePro', 'RRO-1600', 'In Use'],
    ['Deck Oven 3-Tier #1', 'Bakery Ovens', 'BakePro', 'DO-3T', 'In Use'],
    ['Spiral Dough Mixer 60 kg', 'Mixers', 'MixMaster', 'SM-60', 'In Use'],
    ['Planetary Mixer 20 L', 'Mixers', 'MixMaster', 'PM-20', 'Available'],
    ['Dough Sheeter Reversible', 'Dough Preparation Equipment', 'LamTech', 'DS-500', 'Maintenance Scheduled'],
    ['Walk-in Blast Chiller', 'Refrigeration Equipment', 'FrostCore', 'BC-240', 'In Use'],
    ['Glass Pastry Display #1', 'Display Counters', 'CoolShow', 'GD-180', 'In Use'],
    ['Glass Pastry Display #2', 'Display Counters', 'CoolShow', 'GD-180', 'In Use'],
    ['Cake Showcase Upright', 'Display Counters', 'CoolShow', 'UC-90', 'Available'],
    ['Bread Slicer Automated', 'Packaging Equipment', 'SliceEase', 'BS-12', 'In Use'],
    ['Heat Shrink Sealer', 'Packaging Equipment', 'PackWell', 'HS-400', 'Available'],
    ['Digital Bench Scale 30 kg', 'Weighing Equipment', 'PreciseW', 'DB-30', 'In Use'],
    ['POS Terminal Erode C1', 'POS Terminals', 'TouchPro', 'TP-15', 'In Use'],
    ['POS Terminal Salem C1', 'POS Terminals', 'TouchPro', 'TP-15', 'In Use'],
    ['POS Terminal Coimbatore C1', 'POS Terminals', 'TouchPro', 'TP-15', 'In Use'],
    ['Chocolate Tempering Unit', 'Dough Preparation Equipment', 'CocoaTech', 'CT-12', 'Under Maintenance'],
  ];
  const equipment: Equipment[] = eqSpecs.map((eq, i) => ({
    id: `eq-${i + 1}`,
    assetId: formatReferenceNumber('EQP', null, i + 1),
    name: eq[0],
    category: eq[1],
    branchId: branchIds[i % branchIds.length],
    department: eq[1] === 'POS Terminals' ? 'Sales & POS' : 'Production',
    manufacturer: `${eq[2]} (Demo)`,
    modelRef: eq[3],
    purchaseDate: daysAgoIso(randInt(180, 900)),
    purchaseCost: eq[1] === 'Bakery Ovens' ? 420000 : randInt(22000, 145000),
    maintenanceDueDate: i === 4 ? daysFromNowIso(2) : i === 15 ? daysAgoIso(1) : daysFromNowIso(randInt(15, 90)),
    assignedTechnician: 'Karthik Tech Services (Demo)',
    status: eq[4],
  }));

  const feedback: CustomerFeedback[] = [
    { id: 'fb-1', customerName: customers[0].name, branchId: 'br-erode', rating: 5, category: 'Custom Cake', comment: 'Stunning wedding tier finish and prompt pickup.', date: daysAgoIso(2) },
    { id: 'fb-2', customerName: customers[2].name, branchId: 'br-salem', rating: 5, category: 'Product Quality', comment: 'Butter croissants were remarkably flaky this morning.', date: daysAgoIso(4) },
    { id: 'fb-3', customerName: customers[4].name, branchId: 'br-cbe', rating: 4, category: 'Service', comment: 'Quick billing counter experience and friendly staff.', date: daysAgoIso(6) },
    { id: 'fb-4', customerName: customers[6].name, branchId: 'br-erode', rating: 5, category: 'Delivery', comment: 'Bulk bread order reached on schedule.', date: daysAgoIso(9) },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'nt-1',
      category: 'Inventory',
      severity: 'danger',
      title: 'Low Stock: Whipping Cream (Dairy)',
      message: '28 l available vs 35 l reorder threshold in Erode Central Kitchen.',
      route: '/ingredients',
      dedupeKey: 'low-ing-12',
      read: false,
      dismissed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'nt-2',
      category: 'Inventory',
      severity: 'warning',
      title: 'Low Stock: Dark Couverture 55%',
      message: '19 kg available vs 20 kg reorder level.',
      route: '/ingredients',
      dedupeKey: 'low-ing-20',
      read: false,
      dismissed: false,
      createdAt: daysAgoIso(0),
    },
    {
      id: 'nt-3',
      category: 'Inventory',
      severity: 'warning',
      title: 'Finished Batches Approaching Expiry',
      message: 'Multiple demonstration batches expire within the 3-day alert window.',
      route: '/expiry-monitoring',
      dedupeKey: 'exp-soon',
      read: false,
      dismissed: false,
      createdAt: daysAgoIso(0),
    },
    {
      id: 'nt-4',
      category: 'Orders',
      severity: 'info',
      title: 'Upcoming Custom Cake Orders',
      message: 'Custom cake deliveries and decoration milestones are due in the next 48 hours.',
      route: '/custom-cakes',
      dedupeKey: 'cake-due',
      read: false,
      dismissed: false,
      createdAt: daysAgoIso(0),
    },
    {
      id: 'nt-5',
      category: 'Procurement',
      severity: 'info',
      title: 'Purchase Orders Pending Approval',
      message: '4 purchase orders are awaiting administrative approval.',
      route: '/purchase-orders',
      dedupeKey: 'po-pending',
      read: false,
      dismissed: false,
      createdAt: daysAgoIso(1),
    },
    {
      id: 'nt-6',
      category: 'Equipment',
      severity: 'warning',
      title: 'Equipment Maintenance Due',
      message: 'Dough Sheeter Reversible scheduled for maintenance check.',
      route: '/equipment',
      dedupeKey: 'eq-maint',
      read: true,
      dismissed: false,
      createdAt: daysAgoIso(1),
    },
  ];

  const activityLogs: ActivityLog[] = [
    { id: generateId(), timestamp: daysAgoIso(0), branchId: 'br-erode', module: 'POS Billing', action: 'Completed Sale', recordRef: sales[0].saleNumber, userName: 'Divya Krishnan', description: `Retail bill generated for ${sales[0].customerName}.` },
    { id: generateId(), timestamp: daysAgoIso(0), branchId: 'br-erode-ck', module: 'Production', action: 'Batch Started', recordRef: productionOrders[2].orderNumber, userName: 'Murugan Vel', description: `Started production for ${productionOrders[2].productName}.` },
    { id: generateId(), timestamp: daysAgoIso(0), branchId: 'br-erode-ck', module: 'Inventory', action: 'Transfer Dispatched', recordRef: stockTransfers[2].transferNumber, userName: 'Ramesh Babu', description: `Dispatched ${stockTransfers[2].itemName} to branch.` },
    { id: generateId(), timestamp: daysAgoIso(1), branchId: 'br-salem', module: 'Custom Cakes', action: 'Order Confirmed', recordRef: customCakeOrders[3].orderNumber, userName: 'Ananya Balasubramanian', description: `Confirmed ${customCakeOrders[3].occasion} cake order.` },
    { id: generateId(), timestamp: daysAgoIso(1), branchId: 'br-erode-ck', module: 'Procurement', action: 'PO Submitted', recordRef: purchaseOrders[0].poNumber, userName: 'Lakshmi Narayanan', description: `Submitted PO to ${purchaseOrders[0].supplierName}.` },
    { id: generateId(), timestamp: daysAgoIso(2), branchId: 'br-erode-ck', module: 'Wastage', action: 'Wastage Logged', recordRef: wastageRecords[0].wastageNumber, userName: 'Prabhu Deva', description: `Recorded ${wastageRecords[0].category} for ${wastageRecords[0].itemName}.` },
  ];

  const counters: ReferenceCounter[] = [
    { key: 'PRD', prefix: 'PRD', year: 0, sequence: products.length },
    { key: 'ING', prefix: 'ING', year: 0, sequence: ingredients.length },
    { key: 'RCP', prefix: 'RCP', year: 0, sequence: recipes.length },
    { key: 'CUS', prefix: 'CUS', year: 0, sequence: customers.length },
    { key: 'EMP', prefix: 'EMP', year: 0, sequence: employees.length },
    { key: `PRO_${currentYear}`, prefix: 'PRO', year: currentYear, sequence: productionOrders.length },
    { key: `BATCH_${currentYear}`, prefix: 'BATCH', year: currentYear, sequence: productionBatches.length },
    { key: `POS_${currentYear}`, prefix: 'POS', year: currentYear, sequence: sales.length },
    { key: `INV_${currentYear}`, prefix: 'INV', year: currentYear, sequence: invoices.length },
    { key: `RCT_${currentYear}`, prefix: 'RCT', year: currentYear, sequence: payments.length },
    { key: `CAKE_${currentYear}`, prefix: 'CAKE', year: currentYear, sequence: customCakeOrders.length },
    { key: `ORD_${currentYear}`, prefix: 'ORD', year: currentYear, sequence: customerOrders.length },
    { key: `PO_${currentYear}`, prefix: 'PO', year: currentYear, sequence: purchaseOrders.length },
    { key: `GRN_${currentYear}`, prefix: 'GRN', year: currentYear, sequence: goodsReceipts.length },
    { key: `ST_${currentYear}`, prefix: 'ST', year: currentYear, sequence: stockTransfers.length },
    { key: `WST_${currentYear}`, prefix: 'WST', year: currentYear, sequence: wastageRecords.length },
    { key: `MOV_${currentYear}`, prefix: 'MOV', year: currentYear, sequence: stockMovements.length },
  ];

  await db.transaction(
    'rw',
    [
      db.bakeryProfiles, db.settings, db.branches, db.categories, db.products, db.variants,
      db.priceLists, db.offers, db.ingredients, db.packaging, db.recipes, db.suppliers,
      db.employees, db.customers, db.inventoryBatches, db.stockMovements, db.productionOrders,
      db.productionBatches, db.sales, db.invoices, db.payments, db.loyaltyTransactions,
      db.customCakeOrders, db.customerOrders, db.deliveries, db.stockTransfers,
      db.wastageRecords, db.purchaseOrders, db.goodsReceipts, db.supplierPayments,
      db.expenses, db.cashierSessions, db.stockCounts, db.attendance, db.leaveRequests,
      db.payroll, db.equipment, db.feedback, db.notifications, db.activityLogs, db.counters,
    ],
    async () => {
      await Promise.all([
        db.bakeryProfiles.clear(), db.settings.clear(), db.branches.clear(), db.categories.clear(),
        db.products.clear(), db.variants.clear(), db.priceLists.clear(), db.offers.clear(),
        db.ingredients.clear(), db.packaging.clear(), db.recipes.clear(), db.suppliers.clear(),
        db.employees.clear(), db.customers.clear(), db.inventoryBatches.clear(), db.stockMovements.clear(),
        db.productionOrders.clear(), db.productionBatches.clear(), db.sales.clear(), db.invoices.clear(),
        db.payments.clear(), db.loyaltyTransactions.clear(), db.customCakeOrders.clear(),
        db.customerOrders.clear(), db.deliveries.clear(), db.stockTransfers.clear(),
        db.wastageRecords.clear(), db.purchaseOrders.clear(), db.goodsReceipts.clear(),
        db.supplierPayments.clear(), db.expenses.clear(), db.cashierSessions.clear(),
        db.stockCounts.clear(), db.attendance.clear(), db.leaveRequests.clear(),
        db.payroll.clear(), db.equipment.clear(), db.feedback.clear(),
        db.notifications.clear(), db.activityLogs.clear(), db.counters.clear(),
      ]);

      await db.bakeryProfiles.put(profile);
      await db.settings.put(settings);
      await db.branches.bulkPut(branches);
      await db.categories.bulkPut(categories);
      await db.products.bulkPut(products);
      await db.variants.bulkPut(variants);
      await db.priceLists.bulkPut(priceLists);
      await db.offers.bulkPut(offers);
      await db.ingredients.bulkPut(ingredients);
      await db.packaging.bulkPut(packaging);
      await db.recipes.bulkPut(recipes);
      await db.suppliers.bulkPut(suppliers);
      await db.employees.bulkPut(employees);
      await db.customers.bulkPut(customers);
      await db.inventoryBatches.bulkPut(inventoryBatches);
      await db.stockMovements.bulkPut(stockMovements);
      await db.productionOrders.bulkPut(productionOrders);
      await db.productionBatches.bulkPut(productionBatches);
      await db.sales.bulkPut(sales);
      await db.invoices.bulkPut(invoices);
      await db.payments.bulkPut(payments);
      await db.loyaltyTransactions.bulkPut(loyaltyTransactions);
      await db.customCakeOrders.bulkPut(customCakeOrders);
      await db.customerOrders.bulkPut(customerOrders);
      await db.deliveries.bulkPut(deliveries);
      await db.stockTransfers.bulkPut(stockTransfers);
      await db.wastageRecords.bulkPut(wastageRecords);
      await db.purchaseOrders.bulkPut(purchaseOrders);
      await db.goodsReceipts.bulkPut(goodsReceipts);
      await db.supplierPayments.bulkPut(supplierPayments);
      await db.expenses.bulkPut(expenses);
      await db.cashierSessions.bulkPut(cashierSessions);
      await db.stockCounts.bulkPut(stockCounts);
      await db.attendance.bulkPut(attendance);
      await db.leaveRequests.bulkPut(leaveRequests);
      await db.payroll.bulkPut(payroll);
      await db.equipment.bulkPut(equipment);
      await db.feedback.bulkPut(feedback);
      await db.notifications.bulkPut(notifications);
      await db.activityLogs.bulkPut(activityLogs);
      await db.counters.bulkPut(counters);
    }
  );

  return true;
}
