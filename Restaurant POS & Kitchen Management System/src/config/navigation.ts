import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  ChefHat,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  Flame,
  Heart,
  History,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  MapPin,
  Package,
  Percent,
  Receipt,
  RefreshCcw,
  RotateCcw,
  Scale,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  Soup,
  Store,
  Tag,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Utensils,
  UtensilsCrossed,
  Wallet,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
      { label: "Active Shifts", to: "/shifts", icon: Clock },
      { label: "Daily Closing", to: "/daily-closing", icon: CalendarClock },
      { label: "Approvals", to: "/approvals", icon: ClipboardCheck },
    ],
  },
  {
    title: "Point of Sale",
    items: [
      { label: "POS Terminal", to: "/pos", icon: ShoppingCart },
      { label: "All Orders", to: "/orders", icon: ListChecks },
      { label: "Held Orders", to: "/orders/held", icon: History },
      { label: "Refunds", to: "/finance/refunds", icon: RotateCcw },
    ],
  },
  {
    title: "Dine-In Management",
    items: [
      { label: "Floor Plan", to: "/dining/floor-plan", icon: LayoutGrid },
      { label: "Tables", to: "/dining/tables", icon: Utensils },
      { label: "Reservations", to: "/dining/reservations", icon: CalendarClock },
      { label: "Waiting List", to: "/dining/waiting-list", icon: Users },
    ],
  },
  {
    title: "Kitchen Management",
    items: [
      { label: "Kitchen Display (KDS)", to: "/kitchen", icon: ChefHat },
      { label: "Ready to Serve", to: "/kitchen/ready", icon: Bell },
      { label: "Kitchen Stations", to: "/kitchen/stations", icon: Flame },
    ],
  },
  {
    title: "Menu Management",
    items: [
      { label: "Menu Items", to: "/menu/items", icon: UtensilsCrossed },
      { label: "Categories", to: "/menu/categories", icon: Tag },
      { label: "Modifiers & Add-ons", to: "/menu/modifiers", icon: Sliders },
      { label: "Combos & Meals", to: "/menu/combos", icon: Package },
    ],
  },
  {
    title: "Takeaway & Delivery",
    items: [
      { label: "Takeaway Orders", to: "/takeaway", icon: ShoppingBag },
      { label: "Delivery Orders", to: "/delivery", icon: Truck },
    ],
  },
  {
    title: "Customers",
    items: [
      { label: "Customers", to: "/customers", icon: Heart },
      { label: "Loyalty & Feedback", to: "/loyalty", icon: Award },
    ],
  },
  {
    title: "Inventory",
    items: [
      { label: "Inventory Overview", to: "/inventory", icon: Warehouse },
      { label: "Ingredients", to: "/inventory/ingredients", icon: Soup },
      { label: "Recipes & Costing", to: "/inventory/recipes", icon: FileText },
      { label: "Wastage", to: "/inventory/wastage", icon: Trash2 },
      { label: "Stocktake", to: "/inventory/stocktake", icon: Scale },
      { label: "Transfers", to: "/inventory/transfers", icon: RefreshCcw },
    ],
  },
  {
    title: "Purchasing",
    items: [
      { label: "Suppliers", to: "/purchasing/suppliers", icon: Store },
      { label: "Purchase Orders", to: "/purchasing/orders", icon: FileText },
      { label: "Goods Received", to: "/purchasing/receipts", icon: Package },
    ],
  },
  {
    title: "Billing & Finance",
    items: [
      { label: "Finance Dashboard", to: "/finance", icon: Wallet },
      { label: "Sales Bills", to: "/finance/bills", icon: Receipt },
      { label: "Payments", to: "/finance/payments", icon: CreditCard },
      { label: "Expenses", to: "/finance/expenses", icon: Activity },
    ],
  },
  {
    title: "Staff & Marketing",
    items: [
      { label: "Employees & Shifts", to: "/staff", icon: UserCheck },
      { label: "Payroll", to: "/payroll", icon: Wallet },
      { label: "Offers & Coupons", to: "/marketing", icon: Percent },
    ],
  },
  {
    title: "Enterprise",
    items: [
      { label: "Branches", to: "/branches", icon: Building2 },
      { label: "Reports & Exports", to: "/reports", icon: BarChart3 },
      { label: "Role Portals", to: "/portal/waiter", icon: MapPin },
      { label: "QR Menu (Demo)", to: "/customer-menu/M1", icon: Utensils },
      { label: "Settings", to: "/settings", icon: Settings },
    ],
  },
];
