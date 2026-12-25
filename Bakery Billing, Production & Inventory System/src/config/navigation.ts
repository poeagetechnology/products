import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Barcode,
  Bell,
  BookOpen,
  Boxes,
  Building2,
  Cake,
  Calculator,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ChefHat,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coins,
  CreditCard,
  Factory,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gift,
  HelpCircle,
  Info,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Package,
  PackageCheck,
  PackagePlus,
  Percent,
  Receipt,
  RefreshCcw,
  RotateCcw,
  Scale,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Wallet,
  Wheat,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { ModuleKey } from '@/config/roles';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  module: ModuleKey;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, module: 'dashboard' },
      { label: "Today's Operations", path: '/operations', icon: Clock, module: 'dashboard' },
      { label: 'Quick Billing', path: '/pos', icon: ShoppingCart, module: 'pos' },
      { label: 'Business Calendar', path: '/calendar', icon: Calendar, module: 'dashboard' },
    ],
  },
  {
    title: 'SALES & BILLING',
    items: [
      { label: 'Point of Sale', path: '/pos', icon: Store, module: 'pos' },
      { label: 'All Sales', path: '/sales', icon: Receipt, module: 'sales' },
      { label: 'Customer Orders', path: '/customer-orders', icon: ClipboardList, module: 'orders' },
      { label: 'Custom Cake Orders', path: '/custom-cakes', icon: Cake, module: 'customCakes' },
      { label: 'Advance Bookings', path: '/advance-bookings', icon: CalendarCheck, module: 'orders' },
      { label: 'Sales Returns', path: '/sales-returns', icon: RotateCcw, module: 'sales' },
      { label: 'Cash Counter', path: '/cash-counter', icon: Coins, module: 'cashCounter' },
    ],
  },
  {
    title: 'PRODUCT MANAGEMENT',
    items: [
      { label: 'Product Catalogue', path: '/products', icon: ShoppingBag, module: 'products' },
      { label: 'Product Categories', path: '/categories', icon: FolderKanban, module: 'products' },
      { label: 'Product Variants', path: '/variants', icon: Layers, module: 'products' },
      { label: 'Price Lists', path: '/price-lists', icon: Tag, module: 'products' },
      { label: 'Barcodes & Labels', path: '/barcodes', icon: Barcode, module: 'barcodes' },
      { label: 'Offers & Discounts', path: '/offers', icon: Percent, module: 'products' },
    ],
  },
  {
    title: 'PRODUCTION',
    items: [
      { label: 'Production Dashboard', path: '/production', icon: Factory, module: 'production' },
      { label: 'Recipe Management', path: '/recipes', icon: BookOpen, module: 'recipes' },
      { label: 'Ingredient Costing', path: '/costing', icon: Calculator, module: 'recipes' },
      { label: 'Production Planning', path: '/production-planning', icon: CalendarDays, module: 'production' },
      { label: 'Production Orders', path: '/production-orders', icon: ChefHat, module: 'production' },
      { label: 'Batch Production', path: '/production-batches', icon: Layers, module: 'production' },
      { label: 'Production Calendar', path: '/production-calendar', icon: CalendarClock, module: 'production' },
      { label: 'Quality Documentation', path: '/quality-records', icon: ClipboardCheck, module: 'quality' },
      { label: 'Production Wastage', path: '/wastage', icon: AlertTriangle, module: 'wastage' },
    ],
  },
  {
    title: 'INVENTORY',
    items: [
      { label: 'Raw Materials', path: '/ingredients', icon: Wheat, module: 'ingredients' },
      { label: 'Packaging Materials', path: '/packaging', icon: Package, module: 'inventory' },
      { label: 'Finished Products', path: '/inventory', icon: Boxes, module: 'inventory' },
      { label: 'Stock Batches', path: '/stock-batches', icon: Layers, module: 'inventory' },
      { label: 'Stock Movements', path: '/stock-movements', icon: Activity, module: 'inventory' },
      { label: 'Stock Transfers', path: '/stock-transfers', icon: ArrowLeftRight, module: 'inventory' },
      { label: 'Stock Adjustments', path: '/stock-counts', icon: Scale, module: 'inventory' },
      { label: 'Expiry Monitoring', path: '/expiry-monitoring', icon: CalendarClock, module: 'inventory' },
      { label: 'Low Stock Alerts', path: '/low-stock', icon: AlertTriangle, module: 'inventory' },
    ],
  },
  {
    title: 'PROCUREMENT',
    items: [
      { label: 'Suppliers', path: '/suppliers', icon: Building2, module: 'procurement' },
      { label: 'Purchase Requests', path: '/purchase-requests', icon: ClipboardList, module: 'procurement' },
      { label: 'Purchase Orders', path: '/purchase-orders', icon: PackagePlus, module: 'procurement' },
      { label: 'Goods Receipt', path: '/goods-receipt', icon: PackageCheck, module: 'procurement' },
      { label: 'Purchase Returns', path: '/purchase-returns', icon: RotateCcw, module: 'procurement' },
      { label: 'Supplier Payments', path: '/supplier-payments', icon: CreditCard, module: 'procurement' },
    ],
  },
  {
    title: 'CUSTOMERS & ORDERS',
    items: [
      { label: 'Customer Directory', path: '/customers', icon: Users, module: 'customers' },
      { label: 'Corporate Customers', path: '/corporate-customers', icon: Building2, module: 'customers' },
      { label: 'Wholesale Customers', path: '/wholesale', icon: ShoppingBag, module: 'wholesale' },
      { label: 'Cake Order Calendar', path: '/cake-calendar', icon: CalendarDays, module: 'customCakes' },
      { label: 'Delivery Management', path: '/delivery', icon: Truck, module: 'delivery' },
      { label: 'Customer Feedback', path: '/feedback', icon: MessageSquare, module: 'customers' },
    ],
  },
  {
    title: 'FINANCE',
    items: [
      { label: 'Invoices', path: '/billing', icon: FileText, module: 'finance' },
      { label: 'Customer Payments', path: '/payments', icon: CreditCard, module: 'finance' },
      { label: 'Refunds', path: '/refunds', icon: RefreshCcw, module: 'finance' },
      { label: 'Outstanding Balances', path: '/outstanding', icon: Wallet, module: 'finance' },
      { label: 'Expenses', path: '/expenses', icon: Receipt, module: 'expenses' },
      { label: 'Cash Reconciliation', path: '/cash-counter', icon: Coins, module: 'cashCounter' },
      { label: 'Product Profitability', path: '/profitability', icon: TrendingUp, module: 'profitability' },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Branch Management', path: '/branches', icon: Store, module: 'settings' },
      { label: 'Employees', path: '/employees', icon: Users, module: 'hr' },
      { label: 'Attendance', path: '/attendance', icon: UserCheck, module: 'hr' },
      { label: 'Leave Management', path: '/leave', icon: CalendarClock, module: 'hr' },
      { label: 'Payroll', path: '/payroll', icon: Wallet, module: 'hr' },
      { label: 'Equipment Maintenance', path: '/equipment', icon: Wrench, module: 'equipment' },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      { label: 'Sales Reports', path: '/reports?tab=sales', icon: BarChart3, module: 'reports' },
      { label: 'Production Reports', path: '/reports?tab=production', icon: Factory, module: 'reports' },
      { label: 'Inventory Reports', path: '/reports?tab=inventory', icon: FileSpreadsheet, module: 'reports' },
      { label: 'Reports & Analytics', path: '/reports', icon: TrendingUp, module: 'reports' },
      { label: 'Notifications', path: '/notifications', icon: Bell, module: 'dashboard' },
      { label: 'Activity History', path: '/activity', icon: Activity, module: 'dashboard' },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings, module: 'settings' },
      { label: 'Help & User Guide', path: '/help', icon: HelpCircle, module: 'dashboard' },
      { label: 'About Software', path: '/about', icon: Info, module: 'dashboard' },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);
