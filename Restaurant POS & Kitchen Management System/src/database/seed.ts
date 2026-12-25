import { db } from "@/database/db";
import { BRAND } from "@/config/brand";
import { calculateOrderTotals } from "@/services/pricing.service";
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  ApprovalRequest,
  BaseUnit,
  Bill,
  Branch,
  CashierShift,
  Combo,
  Customer,
  CustomerFeedback,
  DeliveryZone,
  DiningArea,
  DiningSession,
  Employee,
  EmployeeAttendance,
  ExpenseRecord,
  GoodsReceipt,
  Ingredient,
  IngredientStockBatch,
  InventoryTransaction,
  JournalEntry,
  KitchenOrderTicket,
  KitchenStation,
  LoyaltyTransaction,
  MenuCategory,
  MenuItem,
  ModifierGroup,
  OfferCoupon,
  Order,
  OrderLine,
  OrderType,
  PaymentMethod,
  PaymentRecord,
  PayrollRecord,
  PurchaseOrder,
  Recipe,
  RefundRecord,
  RestaurantTable,
  RoleId,
  Stocktake,
  StockTransfer,
  StockWastage,
  Supplier,
  SupplierBill,
  TableReservation,
  TableShape,
  TableStatus,
  TaxGroup,
  WaitingListEntry,
} from "@/types";

// Deterministic PRNG (Mulberry32)
function makeRng(seed = 20261221) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDaysAgo(daysAgo: number, hour = 12, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function dateDaysAgo(daysAgo: number): string {
  return isoDaysAgo(daysAgo).slice(0, 10);
}

const RAW_MENU: Array<{
  cat: string;
  name: string;
  tamil: string;
  diet: "veg" | "non_veg" | "egg" | "vegan";
  price: number;
  station: string;
  prep: number;
  best?: boolean;
  requiresKitchen?: boolean;
  vars?: Array<[string, number]>;
}> = [
  // South Indian
  { cat: "cat_south", name: "Soft Idli (2 pcs)", tamil: "இட்லி", diet: "vegan", price: 50, station: "South Indian", prep: 6, best: true },
  { cat: "cat_south", name: "Medu Vada (2 pcs)", tamil: "மெது வடை", diet: "vegan", price: 60, station: "South Indian", prep: 7 },
  { cat: "cat_south", name: "Ven Pongal", tamil: "வெண் பொங்கல்", diet: "veg", price: 85, station: "South Indian", prep: 8, best: true },
  { cat: "cat_south", name: "Plain Dosa", tamil: "சாதா தோசை", diet: "veg", price: 80, station: "South Indian", prep: 8 },
  { cat: "cat_south", name: "Masala Dosa", tamil: "மசாலா தோசை", diet: "veg", price: 110, station: "South Indian", prep: 10, best: true, vars: [["Regular", 110], ["Ghee Roast", 145], ["Podi Roast", 135]] },
  { cat: "cat_south", name: "Onion Uthappam", tamil: "வெங்காய ஊத்தப்பம்", diet: "veg", price: 115, station: "South Indian", prep: 10 },
  { cat: "cat_south", name: "Rava Dosa", tamil: "ரவா தோசை", diet: "veg", price: 120, station: "South Indian", prep: 11 },
  { cat: "cat_south", name: "Poori Masala (2 pcs)", tamil: "பூரி மசாலா", diet: "veg", price: 95, station: "South Indian", prep: 9 },
  { cat: "cat_south", name: "Ghee Paper Roast", tamil: "நெய் பேப்பர் ரோஸ்ட்", diet: "veg", price: 140, station: "South Indian", prep: 10, best: true },
  { cat: "cat_south", name: "Paniyaram (6 pcs)", tamil: "குழி பணியாரம்", diet: "veg", price: 90, station: "South Indian", prep: 9 },
  { cat: "cat_south", name: "Kothu Parotta (Veg)", tamil: "வெஜ் கொத்து பரோட்டா", diet: "veg", price: 150, station: "South Indian", prep: 12 },
  { cat: "cat_south", name: "Kothu Parotta (Chicken)", tamil: "சிக்கன் கொத்து பரோட்டா", diet: "non_veg", price: 210, station: "South Indian", prep: 14, best: true },
  { cat: "cat_south", name: "Kothu Parotta (Egg)", tamil: "முட்டை கொத்து பரோட்டா", diet: "egg", price: 175, station: "South Indian", prep: 12 },
  { cat: "cat_south", name: "Malabar Parotta (2 pcs)", tamil: "மலபார் பரோட்டா", diet: "veg", price: 70, station: "South Indian", prep: 8 },
  { cat: "cat_south", name: "South Indian Veg Meals", tamil: "சைவ சாப்பாடு", diet: "veg", price: 165, station: "South Indian", prep: 10, best: true, vars: [["Regular", 165], ["Special Unlimited", 220]] },
  { cat: "cat_south", name: "Mini Tiffin Combo", tamil: "மினி டிபன்", diet: "veg", price: 150, station: "South Indian", prep: 12 },
  // Rice & Biryani
  { cat: "cat_rice", name: "Vegetable Dum Biryani", tamil: "வெஜ் பிரியாணி", diet: "veg", price: 195, station: "Indian Curry", prep: 15, vars: [["Single", 195], ["Family Pack", 520]] },
  { cat: "cat_rice", name: "Paneer Biryani", tamil: "பன்னீர் பிரியாணி", diet: "veg", price: 235, station: "Indian Curry", prep: 16, vars: [["Single", 235], ["Family Pack", 640]] },
  { cat: "cat_rice", name: "Salem Chicken Biryani", tamil: "சேலம் சிக்கன் பிரியாணி", diet: "non_veg", price: 265, station: "Indian Curry", prep: 16, best: true, vars: [["Half", 180], ["Full", 265], ["Bucket (4)", 960]] },
  { cat: "cat_rice", name: "Mutton Dum Biryani", tamil: "மட்டன் பிரியாணி", diet: "non_veg", price: 345, station: "Indian Curry", prep: 18, best: true, vars: [["Half", 240], ["Full", 345]] },
  { cat: "cat_rice", name: "Egg Biryani", tamil: "முட்டை பிரியாணி", diet: "egg", price: 210, station: "Indian Curry", prep: 14 },
  { cat: "cat_rice", name: "Curd Rice", tamil: "தயிர் சாதம்", diet: "veg", price: 110, station: "South Indian", prep: 6 },
  { cat: "cat_rice", name: "Lemon Rice", tamil: "எலுமிச்சை சாதம்", diet: "vegan", price: 105, station: "South Indian", prep: 6 },
  { cat: "cat_rice", name: "Sambar Rice", tamil: "சாம்பார் சாதம்", diet: "veg", price: 115, station: "South Indian", prep: 7 },
  { cat: "cat_rice", name: "Jeera Pulao", tamil: "ஜீரா சாதம்", diet: "veg", price: 160, station: "Indian Curry", prep: 10 },
  { cat: "cat_rice", name: "Ghee Rice", tamil: "நெய் சாதம்", diet: "veg", price: 175, station: "Indian Curry", prep: 10 },
  // Chinese
  { cat: "cat_chinese", name: "Vegetable Fried Rice", tamil: "வெஜ் ஃப்ரைடு ரைஸ்", diet: "vegan", price: 165, station: "Chinese & Grill", prep: 11 },
  { cat: "cat_chinese", name: "Mushroom Fried Rice", tamil: "காளான் ஃப்ரைடு ரைஸ்", diet: "vegan", price: 185, station: "Chinese & Grill", prep: 12 },
  { cat: "cat_chinese", name: "Paneer Fried Rice", tamil: "பன்னீர் ஃப்ரைடு ரைஸ்", diet: "veg", price: 205, station: "Chinese & Grill", prep: 12 },
  { cat: "cat_chinese", name: "Chicken Fried Rice", tamil: "சிக்கன் ஃப்ரைடு ரைஸ்", diet: "non_veg", price: 225, station: "Chinese & Grill", prep: 13, best: true },
  { cat: "cat_chinese", name: "Schezwan Veg Noodles", tamil: "ஷெஸ்வான் நூடுல்ஸ்", diet: "vegan", price: 180, station: "Chinese & Grill", prep: 12 },
  { cat: "cat_chinese", name: "Chicken Hakka Noodles", tamil: "சிக்கன் நூடுல்ஸ்", diet: "non_veg", price: 230, station: "Chinese & Grill", prep: 13 },
  { cat: "cat_chinese", name: "Egg Fried Rice", tamil: "முட்டை ஃப்ரைடு ரைஸ்", diet: "egg", price: 185, station: "Chinese & Grill", prep: 11 },
  { cat: "cat_chinese", name: "Veg Manchurian Gravy", tamil: "வெஜ் மஞ்சூரியன்", diet: "vegan", price: 195, station: "Chinese & Grill", prep: 13 },
  // Starters
  { cat: "cat_starters", name: "Gobi Manchurian Dry", tamil: "கோபி மஞ்சூரியன்", diet: "vegan", price: 175, station: "Chinese & Grill", prep: 12, best: true },
  { cat: "cat_starters", name: "Paneer Tikka", tamil: "பன்னீர் டிக்கா", diet: "veg", price: 245, station: "Tandoor & Bread", prep: 15, best: true },
  { cat: "cat_starters", name: "Mushroom Pepper Fry", tamil: "காளான் மிளகு வறுவல்", diet: "vegan", price: 195, station: "Chinese & Grill", prep: 12 },
  { cat: "cat_starters", name: "Chilli Paneer Dry", tamil: "சில்லி பன்னீர்", diet: "veg", price: 220, station: "Chinese & Grill", prep: 12 },
  { cat: "cat_starters", name: "Chicken 65 (Boneless)", tamil: "சிக்கன் 65", diet: "non_veg", price: 235, station: "Chinese & Grill", prep: 12, best: true, vars: [["Half", 145], ["Full", 235]] },
  { cat: "cat_starters", name: "Pepper Chicken Roast", tamil: "மிளகு சிக்கன்", diet: "non_veg", price: 255, station: "Indian Curry", prep: 14 },
  { cat: "cat_starters", name: "Tandoori Chicken", tamil: "தந்தூரி சிக்கன்", diet: "non_veg", price: 320, station: "Tandoor & Bread", prep: 18, vars: [["Quarter", 190], ["Half", 320], ["Full", 590]] },
  { cat: "cat_starters", name: "Crispy Corn Pepper", tamil: "கிரிஸ்பி கார்ன்", diet: "vegan", price: 165, station: "Chinese & Grill", prep: 10 },
  { cat: "cat_starters", name: "Chicken Lollipop (6 pcs)", tamil: "சிக்கன் லாலிபாப்", diet: "non_veg", price: 265, station: "Chinese & Grill", prep: 14 },
  { cat: "cat_starters", name: "Fish Finger Fry", tamil: "ஃபிஷ் ஃபிங்கர்", diet: "non_veg", price: 295, station: "Chinese & Grill", prep: 14 },
  // North Indian Curries
  { cat: "cat_north", name: "Paneer Butter Masala", tamil: "பன்னீர் பட்டர் மசாலா", diet: "veg", price: 240, station: "Indian Curry", prep: 14, best: true },
  { cat: "cat_north", name: "Kadai Paneer", tamil: "கடாய் பன்னீர்", diet: "veg", price: 245, station: "Indian Curry", prep: 14 },
  { cat: "cat_north", name: "Dal Tadka", tamil: "தால் தட்கா", diet: "veg", price: 185, station: "Indian Curry", prep: 12 },
  { cat: "cat_north", name: "Dal Makhani", tamil: "தால் மக்னி", diet: "veg", price: 215, station: "Indian Curry", prep: 14 },
  { cat: "cat_north", name: "Mixed Vegetable Curry", tamil: "மிக்ஸ்டு வெஜ் கறி", diet: "veg", price: 195, station: "Indian Curry", prep: 13 },
  { cat: "cat_north", name: "Chettinad Chicken Masala", tamil: "செட்டிநாடு சிக்கன்", diet: "non_veg", price: 275, station: "Indian Curry", prep: 15, best: true },
  { cat: "cat_north", name: "Butter Chicken", tamil: "பட்டர் சிக்கன்", diet: "non_veg", price: 285, station: "Indian Curry", prep: 15, best: true },
  { cat: "cat_north", name: "Mutton Sukka Masala", tamil: "மட்டன் சுக்கா", diet: "non_veg", price: 360, station: "Indian Curry", prep: 18 },
  { cat: "cat_north", name: "Palak Paneer", tamil: "பாலக் பன்னீர்", diet: "veg", price: 235, station: "Indian Curry", prep: 13 },
  { cat: "cat_north", name: "Mushroom Masala", tamil: "காளான் மசாலா", diet: "veg", price: 210, station: "Indian Curry", prep: 13 },
  // Breads
  { cat: "cat_bread", name: "Tandoori Roti", tamil: "தந்தூரி ரொட்டி", diet: "vegan", price: 40, station: "Tandoor & Bread", prep: 6 },
  { cat: "cat_bread", name: "Butter Roti", tamil: "பட்டர் ரொட்டி", diet: "veg", price: 50, station: "Tandoor & Bread", prep: 6 },
  { cat: "cat_bread", name: "Plain Naan", tamil: "சாதா நான்", diet: "veg", price: 50, station: "Tandoor & Bread", prep: 6 },
  { cat: "cat_bread", name: "Butter Naan", tamil: "பட்டர் நான்", diet: "veg", price: 65, station: "Tandoor & Bread", prep: 6, best: true },
  { cat: "cat_bread", name: "Garlic Naan", tamil: "பூண்டு நான்", diet: "veg", price: 80, station: "Tandoor & Bread", prep: 7 },
  { cat: "cat_bread", name: "Cheese Naan", tamil: "சீஸ் நான்", diet: "veg", price: 95, station: "Tandoor & Bread", prep: 7 },
  { cat: "cat_bread", name: "Butter Kulcha", tamil: "பட்டர் குல்சா", diet: "veg", price: 70, station: "Tandoor & Bread", prep: 7 },
  { cat: "cat_bread", name: "Wheat Chapathi (2 pcs)", tamil: "சப்பாத்தி", diet: "vegan", price: 65, station: "Tandoor & Bread", prep: 7 },
  // Snacks & Soups
  { cat: "cat_snacks", name: "Sweet Corn Veg Soup", tamil: "ஸ்வீட் கார்ன் சூப்", diet: "vegan", price: 110, station: "Chinese & Grill", prep: 8 },
  { cat: "cat_snacks", name: "Hot & Sour Chicken Soup", tamil: "சிக்கன் சூப்", diet: "non_veg", price: 135, station: "Chinese & Grill", prep: 9 },
  { cat: "cat_snacks", name: "Cream of Tomato Soup", tamil: "தக்காளி சூப்", diet: "veg", price: 105, station: "Chinese & Grill", prep: 8 },
  { cat: "cat_snacks", name: "French Fries", tamil: "ஃபிரெஞ்ச் ஃப்ரைஸ்", diet: "vegan", price: 115, station: "Chinese & Grill", prep: 7, vars: [["Regular", 115], ["Peri Peri Large", 155]] },
  { cat: "cat_snacks", name: "Veg Club Sandwich", tamil: "வெஜ் சாண்ட்விச்", diet: "veg", price: 145, station: "Beverages & Desserts", prep: 8 },
  { cat: "cat_snacks", name: "Chicken Tikka Wrap", tamil: "சிக்கன் ரேப்", diet: "non_veg", price: 185, station: "Tandoor & Bread", prep: 10 },
  { cat: "cat_snacks", name: "Paneer Kathi Roll", tamil: "பன்னீர் ரோல்", diet: "veg", price: 165, station: "Tandoor & Bread", prep: 10 },
  { cat: "cat_snacks", name: "Samosa Plate (2 pcs)", tamil: "சமோசா", diet: "vegan", price: 55, station: "South Indian", prep: 5 },
  // Salads
  { cat: "cat_salads", name: "Garden Green Salad", tamil: "பச்சை சாலட்", diet: "vegan", price: 95, station: "Beverages & Desserts", prep: 5 },
  { cat: "cat_salads", name: "Cucumber Raita", tamil: "வெள்ளரி ரைத்தா", diet: "veg", price: 70, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_salads", name: "Roasted Papad (2 pcs)", tamil: "அப்பளம்", diet: "vegan", price: 45, station: "Tandoor & Bread", prep: 4 },
  { cat: "cat_salads", name: "Masala Papad", tamil: "மசாலா அப்பளம்", diet: "vegan", price: 75, station: "Tandoor & Bread", prep: 5 },
  // Beverages
  { cat: "cat_beverages", name: "Salem Filter Coffee", tamil: "பில்டர் காபி", diet: "veg", price: 45, station: "Beverages & Desserts", prep: 4, best: true },
  { cat: "cat_beverages", name: "Masala Chai", tamil: "மசாலா டீ", diet: "veg", price: 40, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_beverages", name: "Ginger Lemon Tea", tamil: "இஞ்சி எலுமிச்சை டீ", diet: "vegan", price: 35, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_beverages", name: "Fresh Lime Soda", tamil: "எலுமிச்சை சோடா", diet: "vegan", price: 65, station: "Beverages & Desserts", prep: 3, vars: [["Sweet", 65], ["Salt", 65], ["Sweet & Salt", 70]] },
  { cat: "cat_beverages", name: "Spiced Buttermilk", tamil: "மோர்", diet: "veg", price: 50, station: "Beverages & Desserts", prep: 3 },
  { cat: "cat_beverages", name: "Sweet Lassi", tamil: "லஸ்ஸி", diet: "veg", price: 85, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_beverages", name: "Mango Lassi", tamil: "மாம்பழ லஸ்ஸி", diet: "veg", price: 110, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_beverages", name: "Fresh Watermelon Juice", tamil: "தர்பூசணி ஜூஸ்", diet: "vegan", price: 80, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_beverages", name: "Fresh Orange Juice", tamil: "ஆரஞ்சு ஜூஸ்", diet: "vegan", price: 95, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_beverages", name: "Cold Coffee", tamil: "கோல்டு காபி", diet: "veg", price: 120, station: "Beverages & Desserts", prep: 5 },
  { cat: "cat_beverages", name: "Mineral Water (1L)", tamil: "குடிநீர்", diet: "vegan", price: 25, station: "Beverages & Desserts", prep: 1, requiresKitchen: false },
  { cat: "cat_beverages", name: "Soft Drink Can (300ml)", tamil: "குளிர்பானம்", diet: "vegan", price: 55, station: "Beverages & Desserts", prep: 1, requiresKitchen: false },
  // Desserts
  { cat: "cat_desserts", name: "Hot Gulab Jamun (2 pcs)", tamil: "குலாப் ஜாமுன்", diet: "veg", price: 85, station: "Beverages & Desserts", prep: 4, best: true },
  { cat: "cat_desserts", name: "Elaneer Payasam", tamil: "இளநீர் பாயசம்", diet: "veg", price: 110, station: "Beverages & Desserts", prep: 4, best: true },
  { cat: "cat_desserts", name: "Vanilla Ice Cream Scoop", tamil: "வெண்ணிலா ஐஸ்கிரீம்", diet: "veg", price: 75, station: "Beverages & Desserts", prep: 3, requiresKitchen: false },
  { cat: "cat_desserts", name: "Chocolate Brownie", tamil: "சாக்லேட் பிரவுனி", diet: "egg", price: 140, station: "Beverages & Desserts", prep: 5 },
  { cat: "cat_desserts", name: "Brownie with Ice Cream", tamil: "சூடான பிரவுனி & ஐஸ்கிரீம்", diet: "egg", price: 185, station: "Beverages & Desserts", prep: 6, best: true },
  { cat: "cat_desserts", name: "Fresh Fruit Salad", tamil: "பழ சாலட்", diet: "vegan", price: 115, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_desserts", name: "Badam Halwa", tamil: "பாதாம் அல்வா", diet: "veg", price: 130, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_desserts", name: "Kulfi Stick", tamil: "குல்பி", diet: "veg", price: 70, station: "Beverages & Desserts", prep: 2, requiresKitchen: false },
  { cat: "cat_desserts", name: "Carrot Halwa", tamil: "கேரட் அல்வா", diet: "veg", price: 105, station: "Beverages & Desserts", prep: 4 },
  { cat: "cat_desserts", name: "Royal Falooda", tamil: "ராயல் பலூடா", diet: "veg", price: 155, station: "Beverages & Desserts", prep: 6 },
];

const FIRST_NAMES = [
  "Karthik", "Priya", "Senthil", "Divya", "Vijay", "Lakshmi", "Ramesh", "Anitha",
  "Suresh", "Kavitha", "Manoj", "Meena", "Prakash", "Nithya", "Aravind", "Deepa",
  "Ganesh", "Revathi", "Hari", "Shanthi", "Dinesh", "Swathi", "Rajesh", "Geetha",
  "Naveen", "Bhuvana", "Saravanan", "Vidya", "Bala", "Janani", "Vignesh", "Aishwarya",
];
const LAST_NAMES = [
  "Murugan", "Subramanian", "Natarajan", "Selvam", "Kumar", "Rajan", "Krishnan",
  "Sundaram", "Balasubramanian", "Venkatesh", "Palani", "Sankar", "Govind", "Perumal",
];

const INGREDIENT_LIST: Array<[string, string, BaseUnit, number, number]> = [
  ["Ponni Raw Rice", "Rice & Grains", "kg", 58, 120],
  ["Basmati Rice (Aged)", "Rice & Grains", "kg", 115, 95],
  ["Idli Rice", "Rice & Grains", "kg", 54, 140],
  ["Urad Dal (Whole)", "Pulses", "kg", 132, 60],
  ["Toor Dal", "Pulses", "kg", 148, 55],
  ["Chana Dal", "Pulses", "kg", 98, 40],
  ["Maida Flour", "Flour", "kg", 46, 80],
  ["Whole Wheat Atta", "Flour", "kg", 52, 70],
  ["Sooji / Rava", "Flour", "kg", 58, 45],
  ["Sunflower Oil", "Cooking Oil", "l", 138, 65],
  ["Pure Cow Ghee", "Dairy", "l", 640, 22],
  ["Gingelly (Sesame) Oil", "Cooking Oil", "l", 295, 18],
  ["Fresh Paneer", "Dairy", "kg", 360, 24],
  ["Fresh Curd", "Dairy", "kg", 62, 40],
  ["Full Cream Milk", "Dairy", "l", 64, 85],
  ["Butter (Unsalted)", "Dairy", "kg", 540, 14],
  ["Fresh Cream", "Dairy", "l", 240, 12],
  ["Farm Fresh Eggs", "Eggs", "pcs", 7.5, 420],
  ["Boneless Chicken", "Meat", "kg", 285, 38],
  ["Whole Curry Chicken", "Meat", "kg", 220, 46],
  ["Mutton (Goat)", "Meat", "kg", 760, 16],
  ["Seer Fish Fillet", "Seafood", "kg", 680, 10],
  ["Red Onions", "Vegetables", "kg", 36, 95],
  ["Ripe Tomatoes", "Vegetables", "kg", 32, 85],
  ["Potatoes", "Vegetables", "kg", 28, 70],
  ["Green Chillies", "Vegetables", "kg", 65, 14],
  ["Fresh Ginger", "Vegetables", "kg", 140, 12],
  ["Garlic Peeled", "Vegetables", "kg", 190, 11],
  ["Fresh Coriander", "Vegetables", "kg", 80, 8],
  ["Curry Leaves", "Vegetables", "kg", 70, 5],
  ["Cauliflower", "Vegetables", "kg", 48, 22],
  ["Button Mushrooms", "Vegetables", "kg", 210, 14],
  ["Capsicum (Green)", "Vegetables", "kg", 68, 16],
  ["Carrots", "Vegetables", "kg", 54, 24],
  ["Fresh Lemons", "Fruits", "pcs", 5, 180],
  ["Watermelon", "Fruits", "kg", 26, 30],
  ["Oranges", "Fruits", "kg", 85, 20],
  ["Coconuts", "Vegetables", "pcs", 38, 110],
  ["Turmeric Powder", "Spices", "kg", 240, 8],
  ["Kashmiri Chilli Powder", "Spices", "kg", 420, 10],
  ["Coriander Powder", "Spices", "kg", 210, 9],
  ["Garam Masala", "Spices", "kg", 680, 6],
  ["Black Peppercorns", "Spices", "kg", 690, 4.5],
  ["Cumin Seeds (Jeera)", "Spices", "kg", 460, 5],
  ["Filter Coffee Powder", "Beverages", "kg", 520, 14],
  ["Assam Tea Dust", "Beverages", "kg", 340, 12],
  ["Refined Sugar", "Grocery", "kg", 44, 65],
  ["Iodized Salt", "Grocery", "kg", 24, 30],
  ["Takeaway Container 500ml", "Packaging", "pcs", 6.5, 900],
  ["Paper Carry Bag (Kraft)", "Packaging", "pcs", 8.0, 650],
];

export async function seedDatabaseIfEmpty(force = false): Promise<boolean> {
  if (!force) {
    const branchCount = await db.branches.count();
    if (branchCount > 0) return false;
  }

  const rng = makeRng(20261221);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const now = new Date().toISOString();

  // Clear all tables if forced reset
  if (force) {
    await Promise.all(db.tables.map((t) => t.clear()));
  }

  // 1. Settings
  const settings: AppSettings = {
    id: "global",
    restaurantName: BRAND.demoRestaurantName,
    restaurantAddress: "42 Five Roads Junction, Fairlands, Salem, Tamil Nadu 636016",
    restaurantPhone: "+91 427 244 8900",
    restaurantWebsite: "https://poeagetechnology.com",
    restaurantType: "Multi-Cuisine Family Restaurant",
    currency: "INR",
    defaultOrderType: "dine_in",
    requireTableClearance: true,
    discountApprovalThresholdPercent: 15,
    roundingMode: "nearest_rupee",
    stockConsumptionTiming: "on_prep_start",
    allowNegativeStock: false,
    kitchenSoundEnabled: true,
    kotDelayWarningMinutes: 15,
    businessDateCutoffHour: 4,
    receiptTemplate: "80mm",
    posTileDensity: "comfortable",
    kdsFontSize: "normal",
    loyaltyEarnPer100: 5,
    loyaltyRedeemValuePerPoint: 1,
    serviceChargePercent: 0,
    packagingChargeDefault: 20,
    demoReferenceDate: dateDaysAgo(0),
  };

  // 2. Tax Groups (Demo Configuration)
  const taxGroups: TaxGroup[] = [
    {
      id: "tax_gst5",
      name: "Demo Restaurant GST 5% (Excl.)",
      inclusive: false,
      components: [
        { id: "c1", label: "CGST (Demo)", ratePercent: 2.5 },
        { id: "c2", label: "SGST (Demo)", ratePercent: 2.5 },
      ],
      totalRatePercent: 5,
      isDemoConfig: true,
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tax_gst12",
      name: "Demo GST 12% (Excl.)",
      inclusive: false,
      components: [
        { id: "c3", label: "CGST (Demo)", ratePercent: 6 },
        { id: "c4", label: "SGST (Demo)", ratePercent: 6 },
      ],
      totalRatePercent: 12,
      isDemoConfig: true,
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tax_gst5_incl",
      name: "Demo GST 5% (Inclusive)",
      inclusive: true,
      components: [
        { id: "c5", label: "CGST (Demo)", ratePercent: 2.5 },
        { id: "c6", label: "SGST (Demo)", ratePercent: 2.5 },
      ],
      totalRatePercent: 5,
      isDemoConfig: true,
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tax_exempt",
      name: "Exempt / Zero Rate (Demo)",
      inclusive: false,
      components: [],
      totalRatePercent: 0,
      isDemoConfig: true,
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
  ];

  // 3. Branches (3)
  const branches: Branch[] = [
    {
      id: "br_salem",
      code: "SLM-01",
      restaurantName: BRAND.demoRestaurantName,
      name: "Salem Main Branch",
      address: "42 Five Roads Junction, Fairlands, Salem 636016",
      city: "Salem",
      phone: "+91 427 244 8901",
      email: "salem@poeagespice.demo",
      managerName: "Karthik Natarajan",
      businessHours: "07:00 AM – 11:00 PM",
      taxGroupId: "tax_gst5",
      seatingCapacity: 112,
      status: "active",
      createdAt: isoDaysAgo(180),
      updatedAt: now,
    },
    {
      id: "br_erode",
      code: "ERD-02",
      restaurantName: BRAND.demoRestaurantName,
      name: "Erode Branch",
      address: "118 Perundurai Road, Sampath Nagar, Erode 638011",
      city: "Erode",
      phone: "+91 424 225 4412",
      email: "erode@poeagespice.demo",
      managerName: "Priya Subramanian",
      businessHours: "07:30 AM – 10:30 PM",
      taxGroupId: "tax_gst5",
      seatingCapacity: 98,
      status: "active",
      createdAt: isoDaysAgo(140),
      updatedAt: now,
    },
    {
      id: "br_cbe",
      code: "CBE-03",
      restaurantName: BRAND.demoRestaurantName,
      name: "Coimbatore Branch",
      address: "275 Avinashi Road, Peelamedu, Coimbatore 641004",
      city: "Coimbatore",
      phone: "+91 422 257 6103",
      email: "coimbatore@poeagespice.demo",
      managerName: "Senthil Murugan",
      businessHours: "07:00 AM – 11:30 PM",
      taxGroupId: "tax_gst5",
      seatingCapacity: 124,
      status: "active",
      createdAt: isoDaysAgo(110),
      updatedAt: now,
    },
  ];

  // 4. Dining Areas (12 = 4 per branch) & Tables (75 = 25 per branch)
  const diningAreas: DiningArea[] = [];
  const tables: RestaurantTable[] = [];
  const areaDefs: Array<[string, DiningArea["type"], number, number]> = [
    ["Main Dining", "main", 36, 9],
    ["AC Family Dining", "ac", 38, 8],
    ["Private Dining", "private", 18, 4],
    ["Outdoor Seating", "outdoor", 20, 4],
  ];

  for (const br of branches) {
    areaDefs.forEach(([name, type, cap, tCount], aIdx) => {
      const areaId = `area_${br.id}_${aIdx + 1}`;
      diningAreas.push({
        id: areaId,
        branchId: br.id,
        name,
        type,
        capacity: cap,
        displayOrder: aIdx + 1,
        status: "active",
        createdAt: isoDaysAgo(90),
        updatedAt: now,
      });

      const prefix = ["M", "F", "P", "O"][aIdx];
      for (let i = 1; i <= tCount; i++) {
        const col = (i - 1) % 4;
        const row = Math.floor((i - 1) / 4);
        const shape: TableShape = type === "private" ? "rectangle" : type === "outdoor" ? "round" : i % 3 === 0 ? "booth" : "square";
        const seatCap = type === "private" ? 6 : shape === "booth" ? 6 : i % 2 === 0 ? 4 : 2;
        tables.push({
          id: `tbl_${br.id}_${prefix}${i}`,
          branchId: br.id,
          areaId,
          tableNumber: `${prefix}${i}`,
          displayName: `${name} - ${prefix}${i}`,
          capacity: seatCap,
          shape,
          posX: 30 + col * 170,
          posY: 30 + row * 130,
          width: shape === "rectangle" ? 132 : 108,
          height: shape === "rectangle" ? 84 : 84,
          status: "available",
          createdAt: isoDaysAgo(90),
          updatedAt: now,
        });
      }
    });
  }

  // 5. Kitchen Stations (15 = 5 per branch)
  const stationNames = ["South Indian", "Indian Curry", "Tandoor & Bread", "Chinese & Grill", "Beverages & Desserts"];
  const kitchenStations: KitchenStation[] = [];
  for (const br of branches) {
    stationNames.forEach((stName, idx) => {
      kitchenStations.push({
        id: `st_${br.id}_${idx + 1}`,
        branchId: br.id,
        name: stName,
        code: `${br.code.slice(0, 3)}-${stName.slice(0, 3).toUpperCase()}`,
        chefName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        displayOrder: idx + 1,
        priority: idx < 3 ? "high" : "normal",
        status: "active",
        createdAt: isoDaysAgo(90),
        updatedAt: now,
      });
    });
  }

  const getStationId = (branchId: string, stationName: string) => {
    return kitchenStations.find((s) => s.branchId === branchId && s.name === stationName)?.id ?? kitchenStations[0].id;
  };

  // 6. Menu Categories
  const categoryDefs = [
    ["cat_south", "South Indian", "Utensils"],
    ["cat_rice", "Rice & Biryani", "Flame"],
    ["cat_chinese", "Chinese", "Soup"],
    ["cat_starters", "Starters", "Sparkles"],
    ["cat_north", "North Indian", "ChefHat"],
    ["cat_bread", "Bread", "Cookie"],
    ["cat_snacks", "Snacks & Soups", "Coffee"],
    ["cat_salads", "Salads & Sides", "Leaf"],
    ["cat_beverages", "Beverages", "CupSoda"],
    ["cat_desserts", "Desserts", "IceCream"],
  ];
  const menuCategories: MenuCategory[] = categoryDefs.map(([id, name, icon], i) => ({
    id,
    name,
    displayOrder: i + 1,
    icon,
    availability: "available",
    status: "active",
    createdAt: isoDaysAgo(90),
    updatedAt: now,
  }));

  // 7. Modifier Groups (10 core groups covering all common customizations)
  const modifierGroups: ModifierGroup[] = [
    {
      id: "mod_spice",
      name: "Spice Preference",
      selectionType: "single",
      minChoices: 0,
      maxChoices: 1,
      required: false,
      status: "active",
      options: [
        { id: "mo_sp1", name: "Mild", price: 0, availability: "available", kitchenInstruction: "Low spice" },
        { id: "mo_sp2", name: "Medium", price: 0, availability: "available", kitchenInstruction: "Standard spice" },
        { id: "mo_sp3", name: "Spicy", price: 0, availability: "available", kitchenInstruction: "Extra chilli" },
        { id: "mo_sp4", name: "Extra Spicy", price: 0, availability: "available", kitchenInstruction: "Very spicy" },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "mod_addons_south",
      name: "South Indian Add-ons",
      selectionType: "multiple",
      minChoices: 0,
      maxChoices: 4,
      required: false,
      status: "active",
      options: [
        { id: "mo_sa1", name: "Extra Ghee", price: 25, availability: "available", kitchenInstruction: "Top with ghee" },
        { id: "mo_sa2", name: "Extra Chutney", price: 15, availability: "available" },
        { id: "mo_sa3", name: "Extra Sambar", price: 20, availability: "available" },
        { id: "mo_sa4", name: "Idli Podi", price: 20, availability: "available" },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "mod_toppings",
      name: "Extra Toppings & Sides",
      selectionType: "multiple",
      minChoices: 0,
      maxChoices: 4,
      required: false,
      status: "active",
      options: [
        { id: "mo_tp1", name: "Extra Cheese", price: 35, availability: "available" },
        { id: "mo_tp2", name: "Butter Topping", price: 20, availability: "available" },
        { id: "mo_tp3", name: "Extra Raita", price: 30, availability: "available" },
        { id: "mo_tp4", name: "Boiled Egg", price: 25, availability: "available" },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "mod_sugar",
      name: "Sweetness Level",
      selectionType: "single",
      minChoices: 0,
      maxChoices: 1,
      required: false,
      status: "active",
      options: [
        { id: "mo_sw1", name: "No Sugar", price: 0, availability: "available" },
        { id: "mo_sw2", name: "Less Sugar", price: 0, availability: "available" },
        { id: "mo_sw3", name: "Normal Sugar", price: 0, availability: "available" },
        { id: "mo_sw4", name: "Extra Strong / Sweet", price: 10, availability: "available" },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];

  // 8. Menu Items (all ~96 rich realistic items)
  const palette = ["#F6E7DC", "#E9F0DF", "#FBF0D9", "#EAE8F6", "#E0F1F4", "#F9E2E2"];
  const menuItems: MenuItem[] = RAW_MENU.map((m, i) => {
    const id = `item_${String(i + 1).padStart(3, "0")}`;
    const isBev = m.cat === "cat_beverages";
    const isSouth = m.cat === "cat_south";
    const modifierGroupIds = isBev ? ["mod_sugar"] : isSouth ? ["mod_spice", "mod_addons_south"] : ["mod_spice", "mod_toppings"];
    return {
      id,
      code: `MNU-${String(i + 1).padStart(3, "0")}`,
      name: m.name,
      localName: m.tamil,
      categoryId: m.cat,
      description: `Freshly prepared ${m.name.toLowerCase()} from our ${m.station} station.`,
      dietary: m.diet,
      basePrice: m.price,
      taxGroupId: "tax_gst5",
      variations: (m.vars ?? []).map(([vn, vp], vi) => ({
        id: `${id}_v${vi + 1}`,
        name: vn,
        price: vp,
        prepTimeMinutes: m.prep + vi * 2,
        availability: "available",
        displayOrder: vi + 1,
      })),
      modifierGroupIds,
      recipeId: `rec_${String(i + 1).padStart(3, "0")}`,
      stationId: getStationId("br_salem", m.station),
      prepTimeMinutes: m.prep,
      requiresKitchen: m.requiresKitchen !== false,
      availability: i === 29 ? "sold_out" : "available",
      isBestseller: Boolean(m.best),
      imageColor: palette[i % palette.length],
      status: "active",
      createdAt: isoDaysAgo(90),
      updatedAt: now,
    };
  });

  // 9. Combos (12)
  const combos: Combo[] = [
    { id: "cmb_1", code: "CMB-01", name: "South Indian Breakfast Duo", description: "Masala Dosa + Filter Coffee", comboPrice: 140, taxGroupId: "tax_gst5", availability: "available", status: "active", components: [{ menuItemId: "item_005", itemName: "Masala Dosa", quantity: 1 }, { menuItemId: "item_075", itemName: "Salem Filter Coffee", quantity: 1 }], createdAt: now, updatedAt: now },
    { id: "cmb_2", code: "CMB-02", name: "Salem Biryani Feast (2)", description: "2x Salem Chicken Biryani + Chicken 65 + 2x Lime Soda", comboPrice: 820, taxGroupId: "tax_gst5", availability: "available", status: "active", components: [{ menuItemId: "item_019", itemName: "Salem Chicken Biryani", quantity: 2 }, { menuItemId: "item_039", itemName: "Chicken 65 (Boneless)", quantity: 1 }, { menuItemId: "item_078", itemName: "Fresh Lime Soda", quantity: 2 }], createdAt: now, updatedAt: now },
    { id: "cmb_3", code: "CMB-03", name: "Paneer Family Dinner", description: "Paneer Butter Masala + 4x Butter Naan + Veg Biryani", comboPrice: 640, taxGroupId: "tax_gst5", availability: "available", status: "active", components: [{ menuItemId: "item_045", itemName: "Paneer Butter Masala", quantity: 1 }, { menuItemId: "item_058", itemName: "Butter Naan", quantity: 4 }, { menuItemId: "item_017", itemName: "Vegetable Dum Biryani", quantity: 1 }], createdAt: now, updatedAt: now },
    { id: "cmb_4", code: "CMB-04", name: "Evening Snack & Chai", description: "Samosa Plate + Masala Chai", comboPrice: 85, taxGroupId: "tax_gst5", availability: "available", status: "active", components: [{ menuItemId: "item_070", itemName: "Samosa Plate (2 pcs)", quantity: 1 }, { menuItemId: "item_076", itemName: "Masala Chai", quantity: 1 }], createdAt: now, updatedAt: now },
    { id: "cmb_5", code: "CMB-05", name: "Chinese Wok Combo", description: "Veg Fried Rice + Gobi Manchurian Dry", comboPrice: 310, taxGroupId: "tax_gst5", availability: "available", status: "active", components: [{ menuItemId: "item_027", itemName: "Vegetable Fried Rice", quantity: 1 }, { menuItemId: "item_035", itemName: "Gobi Manchurian Dry", quantity: 1 }], createdAt: now, updatedAt: now },
    { id: "cmb_6", code: "CMB-06", name: "Weekend Dessert Duo", description: "Brownie with Ice Cream + Hot Gulab Jamun", comboPrice: 245, taxGroupId: "tax_gst5", availability: "available", status: "active", components: [{ menuItemId: "item_091", itemName: "Brownie with Ice Cream", quantity: 1 }, { menuItemId: "item_087", itemName: "Hot Gulab Jamun (2 pcs)", quantity: 1 }], createdAt: now, updatedAt: now },
  ];

  // 10. Suppliers (20)
  const supplierNames = [
    "Kongu Fresh Produce", "Salem Agro Rice Mills", "Kaveri Dairy Co.", "Nilgiri Spices & Condiments",
    "Erode Farm Poultry", "Coimbatore Packaging House", "Sri Murugan Flour Mills", "Tamil Nadu Oil Traders",
    "Green Valley Vegetables", "Southern Seafoods Hub", "Annamalai Provisions", "Bharat Beverage Supply",
    "Deccan Gourmet Imports", "Classic Kitchen Cleaners", "Western Ghats Coffee",
  ];
  const suppliers: Supplier[] = supplierNames.map((name, i) => ({
    id: `sup_${i + 1}`,
    code: `SUP-${String(i + 1).padStart(3, "0")}`,
    companyName: name,
    contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    phone: `+91 98${String(40000000 + i * 123456).slice(0, 8)}`,
    email: `orders@${name.toLowerCase().replace(/[^a-z]/g, "")}.demo`,
    address: `${20 + i * 5} Market Road, ${["Salem", "Erode", "Coimbatore"][i % 3]}, TN`,
    categories: [["Vegetables", "Fruits"], ["Rice & Grains", "Pulses"], ["Dairy"], ["Spices"], ["Meat", "Seafood"]][i % 5],
    paymentTerms: i % 2 === 0 ? "Net 15 Days" : "Net 30 Days",
    outstandingBalance: i % 3 === 0 ? Math.round((rng() * 35000 + 8000) * 100) / 100 : 0,
    status: "active",
    createdAt: isoDaysAgo(120),
    updatedAt: now,
  }));

  // 11. Ingredients (150 = 50 per branch) & Stock Batches
  const ingredients: Ingredient[] = [];
  const stockBatches: IngredientStockBatch[] = [];
  for (const br of branches) {
    INGREDIENT_LIST.forEach(([name, category, baseUnit, stdCost, baseStock], i) => {
      const id = `ing_${br.id}_${String(i + 1).padStart(3, "0")}`;
      const factor = br.id === "br_salem" ? 1 : br.id === "br_erode" ? 0.78 : 1.1;
      const isLow = i % 9 === 0;
      const curStock = isLow
        ? Number((baseStock * 0.12).toFixed(2))
        : Number((baseStock * factor * (0.65 + rng() * 0.65)).toFixed(2));
      const reorderLevel = Number((baseStock * 0.25).toFixed(2));
      const sup = suppliers[i % suppliers.length];
      ingredients.push({
        id,
        sku: `${br.code.slice(0, 3)}-ING-${String(i + 1).padStart(3, "0")}`,
        name,
        category,
        baseUnit,
        purchaseUnit: baseUnit,
        conversionFactor: 1,
        currentStock: curStock,
        minStock: Number((baseStock * 0.15).toFixed(2)),
        reorderLevel,
        standardCost: stdCost,
        preferredSupplierId: sup.id,
        storageLocation: category === "Dairy" || category === "Meat" || category === "Seafood" ? "Cold Room" : category === "Vegetables" || category === "Fruits" ? "Chiller Rack" : "Dry Store",
        branchId: br.id,
        status: "active",
        createdAt: isoDaysAgo(90),
        updatedAt: now,
      });

      const nearExpiry = i % 7 === 0;
      stockBatches.push({
        id: `bat_${id}_1`,
        batchCode: `B-${br.code.slice(0, 3)}-${String(i + 1).padStart(3, "0")}`,
        ingredientId: id,
        ingredientName: name,
        branchId: br.id,
        supplierId: sup.id,
        receivedQty: curStock,
        remainingQty: curStock,
        baseUnit,
        unitCost: stdCost,
        receivedDate: dateDaysAgo(Math.floor(rng() * 14) + 1),
        expiryDate: dateDaysAgo(nearExpiry ? -3 : -45 - Math.floor(rng() * 60)),
        storageLocation: category === "Dairy" || category === "Meat" ? "Cold Room" : "Dry Store",
        status: nearExpiry ? "near_expiry" : "active",
        createdAt: isoDaysAgo(10),
        updatedAt: now,
      });
    });
  }

  // 12. Recipes (mapped to every menu item using Salem branch ingredient references)
  const recipes: Recipe[] = menuItems.map((item, i) => {
    const ing1 = ingredients[i % INGREDIENT_LIST.length];
    const ing2 = ingredients[(i + 9) % INGREDIENT_LIST.length];
    const ing3 = ingredients[(i + 22) % INGREDIENT_LIST.length];
    const comps = [
      { ingredientId: ing1.id, ingredientName: ing1.name, quantity: 0.12, unit: ing1.baseUnit, baseUnitQuantity: 0.12, unitCost: ing1.standardCost, wasteFactorPercent: 4 },
      { ingredientId: ing2.id, ingredientName: ing2.name, quantity: 0.04, unit: ing2.baseUnit, baseUnitQuantity: 0.04, unitCost: ing2.standardCost, wasteFactorPercent: 2 },
      { ingredientId: ing3.id, ingredientName: ing3.name, quantity: 0.08, unit: ing3.baseUnit, baseUnitQuantity: 0.08, unitCost: ing3.standardCost, wasteFactorPercent: 5 },
    ];
    const rawCost = comps.reduce((sum, c) => sum + c.baseUnitQuantity * c.unitCost * (1 + c.wasteFactorPercent / 100), 0);
    // Keep realistic food cost % around 25-40% of item price
    const scale = rawCost > item.basePrice * 0.42 ? (item.basePrice * 0.34) / rawCost : 1;
    const scaledComps = comps.map((c) => ({
      ...c,
      quantity: Number((c.quantity * scale).toFixed(3)),
      baseUnitQuantity: Number((c.baseUnitQuantity * scale).toFixed(3)),
    }));
    const totalCost = Number(
      scaledComps.reduce((s, c) => s + c.baseUnitQuantity * c.unitCost * (1 + c.wasteFactorPercent / 100), 0).toFixed(2)
    );
    return {
      id: `rec_${String(i + 1).padStart(3, "0")}`,
      menuItemId: item.id,
      menuItemName: item.name,
      version: 1,
      yieldQuantity: 1,
      instructions: `Prepare ${item.name} per standard Poeage Spice & Stone recipe SOP.`,
      components: scaledComps,
      totalCost,
      status: "active",
      createdAt: isoDaysAgo(60),
      updatedAt: now,
    };
  });

  // 13. Employees (36 across 3 branches)
  const employees: Employee[] = [];
  const empTemplates: Array<[string, Employee["department"], RoleId, number]> = [
    ["Branch Manager", "Management", "branch_manager", 52000],
    ["Cashier", "Cashier", "cashier", 24000],
    ["Cashier", "Cashier", "cashier", 22000],
    ["Floor Manager", "Service", "floor_manager", 34000],
    ["Captain", "Service", "captain", 26000],
    ["Waiter", "Service", "waiter", 18500],
    ["Waiter", "Service", "waiter", 18000],
    ["Waiter", "Service", "waiter", 17500],
    ["Head Chef", "Kitchen", "head_chef", 48000],
    ["Station Chef", "Kitchen", "station_chef", 29000],
    ["Station Chef", "Kitchen", "station_chef", 28000],
    ["Kitchen Assistant", "Kitchen", "kitchen_assistant", 16000],
  ];
  let eIdx = 1;
  for (const br of branches) {
    for (const [desig, dept, roleId, salary] of empTemplates) {
      const name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
      employees.push({
        id: `emp_${eIdx}`,
        employeeCode: `EMP-${String(eIdx).padStart(3, "0")}`,
        name,
        branchId: br.id,
        designation: desig,
        department: dept,
        roleId,
        employmentType: "full_time",
        joiningDate: dateDaysAgo(90 + Math.floor(rng() * 500)),
        phone: `+91 97${String(50000000 + eIdx * 93111).slice(0, 8)}`,
        email: `${name.toLowerCase().replace(/\s+/g, ".")}@poeagespice.demo`,
        shiftName: eIdx % 2 === 0 ? "Evening (2 PM - 11 PM)" : "Morning (7 AM - 4 PM)",
        assignedArea: dept === "Service" ? "Main Dining" : undefined,
        assignedStation: dept === "Kitchen" ? stationNames[eIdx % stationNames.length] : undefined,
        monthlySalary: salary,
        status: "active",
        createdAt: isoDaysAgo(90),
        updatedAt: now,
      });
      eIdx++;
    }
  }

  // 14. Customers (120 realistic customers)
  const customers: Customer[] = Array.from({ length: 120 }, (_, i) => {
    const name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    const spent = Math.round(rng() * 18500 + 450);
    const tier = spent > 12000 ? "Platinum" : spent > 7000 ? "Gold" : spent > 2500 ? "Silver" : "Bronze";
    return {
      id: `cust_${i + 1}`,
      customerCode: `CUS-${String(i + 1).padStart(4, "0")}`,
      name,
      phone: `+91 9${String(100000000 + i * 712345).slice(0, 9)}`,
      email: `${name.toLowerCase().replace(/\s+/g, ".")}${i}@mail.demo`,
      preferredBranchId: branches[i % branches.length].id,
      loyaltyTier: tier,
      totalVisits: Math.floor(rng() * 24) + 1,
      totalSpent: spent,
      loyaltyPoints: Math.floor(spent * 0.05),
      status: "active",
      createdAt: isoDaysAgo(Math.floor(rng() * 120) + 5),
      updatedAt: now,
    };
  });

  // 15. Cashier Shifts (3 open shifts + 6 closed)
  const cashierShifts: CashierShift[] = [];
  branches.forEach((br, idx) => {
    const cashier = employees.find((e) => e.branchId === br.id && e.roleId === "cashier")!;
    cashierShifts.push({
      id: `shift_open_${br.id}`,
      shiftNumber: `SHF-${br.code.slice(0, 3)}-OPEN`,
      branchId: br.id,
      cashierId: cashier.id,
      cashierName: cashier.name,
      businessDate: dateDaysAgo(0),
      openingTime: isoDaysAgo(0, 7, 15),
      openingCash: 5000,
      cashReceipts: 0,
      cashRefunds: 0,
      cashMovements: [{ id: `cm_${idx}`, type: "addition", amount: 2000, reason: "Change float top-up", timestamp: isoDaysAgo(0, 9, 30), approvedBy: br.managerName }],
      nonCashTotal: 0,
      expectedCash: 7000,
      status: "open",
      createdAt: isoDaysAgo(0, 7, 15),
      updatedAt: now,
    });
    for (let d = 1; d <= 2; d++) {
      const cashRec = Math.round(14000 + rng() * 12000);
      cashierShifts.push({
        id: `shift_cls_${br.id}_${d}`,
        shiftNumber: `SHF-${br.code.slice(0, 3)}-${String(100 + d)}`,
        branchId: br.id,
        cashierId: cashier.id,
        cashierName: cashier.name,
        businessDate: dateDaysAgo(d),
        openingTime: isoDaysAgo(d, 7, 0),
        closingTime: isoDaysAgo(d, 22, 30),
        openingCash: 5000,
        cashReceipts: cashRec,
        cashRefunds: 0,
        cashMovements: [],
        nonCashTotal: Math.round(22000 + rng() * 18000),
        expectedCash: 5000 + cashRec,
        countedCash: 5000 + cashRec - (d === 1 ? 0 : 20),
        variance: d === 1 ? 0 : -20,
        status: "approved",
        createdAt: isoDaysAgo(d, 7, 0),
        updatedAt: isoDaysAgo(d, 22, 35),
      });
    }
  });

  // 16. Historical + Live Orders (280 realistic orders over past 14 days + today)
  const orders: Order[] = [];
  const kots: KitchenOrderTicket[] = [];
  const bills: Bill[] = [];
  const payments: PaymentRecord[] = [];
  const inventoryTransactions: InventoryTransaction[] = [];
  const loyaltyTransactions: LoyaltyTransaction[] = [];
  const diningSessions: DiningSession[] = [];
  const methods: PaymentMethod[] = ["cash", "upi_ref", "credit_card_ref", "debit_card_ref"];

  for (let i = 1; i <= 260; i++) {
    const isToday = i > 215;
    const daysAgo = isToday ? 0 : Math.floor(rng() * 13) + 1;
    const br = branches[i % 3];
    const orderType: OrderType = rng() < 0.56 ? "dine_in" : rng() < 0.78 ? "takeaway" : "delivery";
    const brTables = tables.filter((t) => t.branchId === br.id);
    const tbl = orderType === "dine_in" ? brTables[i % brTables.length] : undefined;
    const cust = rng() < 0.68 ? pick(customers) : undefined;
    const waiter = employees.find((e) => e.branchId === br.id && e.roleId === "waiter")!;
    const cashier = employees.find((e) => e.branchId === br.id && e.roleId === "cashier")!;

    const hour = isToday ? Math.min(new Date().getHours(), 8 + (i % 12)) : 8 + Math.floor(rng() * 14);
    const minute = Math.floor(rng() * 59);
    const createdAt = isoDaysAgo(daysAgo, hour, minute);

    const lineCount = 2 + Math.floor(rng() * 3);
    const lines: OrderLine[] = [];
    for (let li = 0; li < lineCount; li++) {
      const mi = pick(menuItems.filter((m) => m.availability === "available"));
      const qty = 1 + (rng() < 0.35 ? 1 : 0);
      const stName = kitchenStations.find((s) => s.id === mi.stationId)?.name ?? "South Indian";
      lines.push({
        id: `ol_${i}_${li}`,
        menuItemId: mi.id,
        itemNameSnapshot: mi.name,
        localNameSnapshot: mi.localName,
        quantity: qty,
        sentQuantity: qty,
        servedQuantity: isToday && i > 246 ? 0 : qty,
        cancelledQuantity: 0,
        unitPrice: mi.basePrice,
        modifierPrice: 0,
        modifiers: [],
        lineDiscount: 0,
        taxRatePercent: 5,
        taxInclusive: false,
        taxGroupId: "tax_gst5",
        stationId: getStationId(br.id, stName),
        stationNameSnapshot: stName,
        requiresKitchen: mi.requiresKitchen,
        itemStatus: isToday && i > 246 ? "preparing" : "served",
        stockConsumedQty: qty,
        recipeId: mi.recipeId,
      });
    }

    const discPct = rng() < 0.14 ? 10 : 0;
    const totals = calculateOrderTotals({
      lines,
      orderDiscountType: discPct > 0 ? "percent" : undefined,
      orderDiscountValue: discPct,
      deliveryCharge: orderType === "delivery" ? 40 : 0,
      packagingCharge: orderType === "takeaway" ? 20 : 0,
      roundingMode: "nearest_rupee",
      taxGroups,
    });

    const isLive = isToday && i > 246;
    const isCancelled = !isLive && i % 43 === 0;
    const orderStatus = isCancelled
      ? "cancelled"
      : isLive
        ? i % 3 === 0
          ? "sent_to_kitchen"
          : i % 3 === 1
            ? "in_preparation"
            : "ready"
        : "paid";

    const orderId = `ord_${i}`;
    const orderNumber = `ORD-${String(1000 + i)}`;

    orders.push({
      id: orderId,
      orderNumber,
      branchId: br.id,
      businessDate: dateDaysAgo(daysAgo),
      orderType,
      source: orderType === "dine_in" ? "dine_in" : orderType === "takeaway" ? "walk_in_takeaway" : "direct_delivery",
      tableId: tbl?.id,
      tableNumberSnapshot: tbl?.tableNumber,
      guestCount: orderType === "dine_in" ? 2 + (i % 4) : 1,
      customerId: cust?.id,
      customerNameSnapshot: cust?.name ?? "Walk-in Guest",
      waiterId: waiter.id,
      waiterNameSnapshot: waiter.name,
      cashierId: cashier.id,
      cashierNameSnapshot: cashier.name,
      lines,
      orderDiscountType: discPct > 0 ? "percent" : undefined,
      orderDiscountValue: discPct || undefined,
      packagingCharge: orderType === "takeaway" ? 20 : 0,
      deliveryCharge: orderType === "delivery" ? 40 : 0,
      deliveryAddress: orderType === "delivery" ? `${15 + i} Cross Road, ${br.city}` : undefined,
      deliveryStatus: orderType === "delivery" ? (isLive ? "assigned" : "delivered") : undefined,
      packingStatus: orderType === "takeaway" ? (isLive ? "ready_for_packing" : "picked_up") : undefined,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      chargeTotal: totals.chargeTotal,
      taxTotal: totals.taxTotal,
      roundingAdjustment: totals.roundingAdjustment,
      grandTotal: totals.grandTotal,
      status: orderStatus,
      billedId: !isLive && !isCancelled ? `bill_${i}` : undefined,
      createdAt,
      updatedAt: createdAt,
    });

    // KOT
    const kotStatus = isCancelled
      ? "cancelled"
      : isLive
        ? orderStatus === "sent_to_kitchen"
          ? "new"
          : orderStatus === "in_preparation"
            ? "preparing"
            : "ready"
        : "completed";
    kots.push({
      id: `kot_${i}`,
      kotNumber: `KOT-${String(1000 + i)}`,
      orderId,
      orderNumber,
      branchId: br.id,
      tableId: tbl?.id,
      tableNumber: tbl?.tableNumber,
      orderType,
      stationId: lines[0].stationId,
      stationName: lines[0].stationNameSnapshot,
      waiterName: waiter.name,
      priority: i % 11 === 0 ? "rush" : i % 19 === 0 ? "vip" : "normal",
      isSupplementary: false,
      lines: lines.map((l, li) => ({
        id: `kl_${i}_${li}`,
        orderLineId: l.id,
        menuItemId: l.menuItemId,
        itemName: l.itemNameSnapshot,
        quantity: l.quantity,
        modifiers: [],
        status: kotStatus === "completed" ? "served" : kotStatus === "ready" ? "ready" : kotStatus === "preparing" ? "preparing" : kotStatus === "cancelled" ? "cancelled" : "new",
        startedAt: kotStatus !== "new" ? createdAt : undefined,
        readyAt: kotStatus === "ready" || kotStatus === "completed" ? createdAt : undefined,
      })),
      status: kotStatus,
      acceptedAt: kotStatus !== "new" ? createdAt : undefined,
      startedAt: kotStatus !== "new" ? createdAt : undefined,
      readyAt: kotStatus === "ready" || kotStatus === "completed" ? createdAt : undefined,
      createdAt,
      updatedAt: createdAt,
    });

    // Live table states
    if (isLive && tbl) {
      tbl.status = orderStatus === "ready" ? "ready_to_serve" : orderStatus === "in_preparation" ? "preparing" : "order_taken";
      const dsId = `ds_${i}`;
      tbl.activeSessionId = dsId;
      diningSessions.push({
        id: dsId,
        branchId: br.id,
        tableIds: [tbl.id],
        primaryTableId: tbl.id,
        guestCount: 2 + (i % 4),
        waiterId: waiter.id,
        customerId: cust?.id,
        orderIds: [orderId],
        startedAt: createdAt,
        status: "active",
        createdAt,
        updatedAt: createdAt,
      });
    }

    // Completed Bills & Payments
    if (!isLive && !isCancelled) {
      const billId = `bill_${i}`;
      const billNumber = `INV-${br.code.slice(0, 3)}-${String(2000 + i)}`;
      const method = pick(methods);
      bills.push({
        id: billId,
        billNumber,
        orderId,
        orderNumber,
        branchId: br.id,
        businessDate: dateDaysAgo(daysAgo),
        tableNumber: tbl?.tableNumber,
        orderType,
        cashierName: cashier.name,
        customerId: cust?.id,
        customerName: cust?.name ?? "Walk-in Guest",
        subtotal: totals.subtotal,
        discountTotal: totals.discountTotal,
        chargeTotal: totals.chargeTotal,
        taxBreakdown: totals.taxBreakdown,
        taxTotal: totals.taxTotal,
        roundingAdjustment: totals.roundingAdjustment,
        grandTotal: totals.grandTotal,
        paidAmount: totals.grandTotal,
        refundedAmount: 0,
        outstandingAmount: 0,
        status: "paid",
        lines: lines.map((l) => ({
          orderLineId: l.id,
          itemName: l.itemNameSnapshot,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          modifierPrice: l.modifierPrice,
          lineDiscount: l.lineDiscount,
          taxRatePercent: l.taxRatePercent,
          lineTotal: Number((l.unitPrice * l.quantity).toFixed(2)),
        })),
        createdAt,
        updatedAt: createdAt,
      });

      const openShift = cashierShifts.find((s) => s.branchId === br.id && s.status === "open")!;
      payments.push({
        id: `pay_${i}`,
        paymentNumber: `PAY-${String(3000 + i)}`,
        billId,
        billNumber,
        orderId,
        branchId: br.id,
        shiftId: isToday ? openShift.id : undefined,
        method,
        amount: totals.grandTotal,
        referenceNo: method === "cash" ? undefined : `REF${100000 + i * 37}`,
        cashierName: cashier.name,
        paymentDate: createdAt,
        status: "completed",
        createdAt,
        updatedAt: createdAt,
      });

      if (isToday) {
        if (method === "cash") {
          openShift.cashReceipts = Number((openShift.cashReceipts + totals.grandTotal).toFixed(2));
          openShift.expectedCash = Number((openShift.expectedCash + totals.grandTotal).toFixed(2));
        } else {
          openShift.nonCashTotal = Number((openShift.nonCashTotal + totals.grandTotal).toFixed(2));
        }
      }

      if (cust && i % 4 === 0) {
        loyaltyTransactions.push({
          id: `loy_${i}`,
          customerId: cust.id,
          customerName: cust.name,
          orderId,
          billId,
          type: "earned",
          points: Math.max(1, Math.floor(totals.grandTotal / 20)),
          description: `Earned on ${billNumber}`,
          createdAt,
          updatedAt: createdAt,
        });
      }
    }

    // Sample inventory consumption logs
    if (i <= 120) {
      const ing = ingredients[i % ingredients.length];
      inventoryTransactions.push({
        id: `itx_seed_${i}`,
        ingredientId: ing.id,
        ingredientName: ing.name,
        branchId: br.id,
        type: i % 5 === 0 ? "purchase_receipt" : "recipe_consumption",
        quantity: i % 5 === 0 ? 15 : -Number((rng() * 2.5 + 0.4).toFixed(2)),
        baseUnit: ing.baseUnit,
        unitCost: ing.standardCost,
        referenceId: orderId,
        referenceLabel: orderNumber,
        recordedBy: "System (Seed)",
        txDate: createdAt,
        createdAt,
        updatedAt: createdAt,
      });
    }
  }

  // Mark a few tables reserved & awaiting clearance
  tables[2].status = "reserved";
  tables[5].status = "awaiting_clearance";
  tables[27].status = "reserved";
  tables[52].status = "awaiting_clearance";

  // 17. Reservations (18) & Waiting List (6)
  const reservations: TableReservation[] = Array.from({ length: 18 }, (_, i) => {
    const br = branches[i % 3];
    const brArea = diningAreas.find((a) => a.branchId === br.id)!;
    return {
      id: `res_${i + 1}`,
      branchId: br.id,
      areaId: brArea.id,
      tableId: tables.find((t) => t.branchId === br.id)?.id,
      customerName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      contactRef: `+91 98${String(20000000 + i * 54321).slice(0, 8)}`,
      guestCount: 2 + (i % 6),
      reservationDate: dateDaysAgo(i < 6 ? 0 : -(i % 5)),
      startTime: `${String(12 + (i % 9)).padStart(2, "0")}:${i % 2 === 0 ? "00" : "30"}`,
      durationMinutes: 90,
      specialRequest: i % 3 === 0 ? "Window seat preferred" : undefined,
      status: i % 5 === 0 ? "requested" : "confirmed",
      createdAt: isoDaysAgo(1),
      updatedAt: now,
    };
  });

  const waitingList: WaitingListEntry[] = Array.from({ length: 5 }, (_, i) => ({
    id: `wl_${i + 1}`,
    branchId: branches[i % 2].id,
    queueNumber: i + 1,
    customerName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    guestCount: 2 + (i % 4),
    arrivalTime: isoDaysAgo(0, Math.max(8, new Date().getHours()), 10 + i * 4),
    estimatedWaitMinutes: 10 + i * 5,
    contactRef: `+91 94${String(11000000 + i * 98765).slice(0, 8)}`,
    status: i === 0 ? "table_available" : "waiting",
    createdAt: now,
    updatedAt: now,
  }));

  // 18. Purchase Orders, GRNs, Supplier Bills
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 16 }, (_, i) => {
    const br = branches[i % 3];
    const sup = suppliers[i % suppliers.length];
    const ing = ingredients[i % INGREDIENT_LIST.length];
    const qty = 20 + (i % 5) * 10;
    const total = Number((qty * ing.standardCost).toFixed(2));
    return {
      id: `po_${i + 1}`,
      poNumber: `PO-${String(500 + i)}`,
      branchId: br.id,
      supplierId: sup.id,
      supplierName: sup.companyName,
      orderDate: dateDaysAgo(i * 2),
      expectedDate: dateDaysAgo(i * 2 - 2),
      lines: [{ ingredientId: ing.id, ingredientName: ing.name, orderedQty: qty, receivedQty: i % 3 === 0 ? 0 : qty, unit: ing.baseUnit, unitCost: ing.standardCost, lineTotal: total }],
      subtotal: total,
      charges: 0,
      total,
      status: i % 4 === 0 ? "pending_approval" : i % 3 === 0 ? "ordered" : "received",
      createdAt: isoDaysAgo(i * 2),
      updatedAt: now,
    };
  });

  const goodsReceipts: GoodsReceipt[] = purchaseOrders
    .filter((p) => p.status === "received")
    .slice(0, 8)
    .map((p, i) => ({
      id: `grn_${i + 1}`,
      grnNumber: `GRN-${String(800 + i)}`,
      poId: p.id,
      poNumber: p.poNumber,
      branchId: p.branchId,
      supplierId: p.supplierId,
      supplierName: p.supplierName,
      receivedDate: p.expectedDate,
      receivedBy: "Inventory Manager",
      supplierInvoiceRef: `SI-${1020 + i}`,
      lines: p.lines.map((l) => ({
        ingredientId: l.ingredientId,
        ingredientName: l.ingredientName,
        orderedQty: l.orderedQty,
        receivedQty: l.orderedQty,
        acceptedQty: l.orderedQty,
        rejectedQty: 0,
        unit: l.unit,
        unitCost: l.unitCost,
        batchCode: `BAT-GRN-${800 + i}`,
        expiryDate: dateDaysAgo(-40),
      })),
      totalAcceptedValue: p.total,
      status: "verified",
      createdAt: isoDaysAgo(i + 1),
      updatedAt: now,
    }));

  const supplierBills: SupplierBill[] = purchaseOrders.slice(0, 10).map((p, i) => ({
    id: `sb_${i + 1}`,
    billNumber: `SB-${String(400 + i)}`,
    supplierId: p.supplierId,
    supplierName: p.supplierName,
    poId: p.id,
    branchId: p.branchId,
    billDate: p.orderDate,
    dueDate: dateDaysAgo(-15 + i),
    amount: p.total,
    paidAmount: i % 2 === 0 ? p.total : 0,
    status: i % 2 === 0 ? "paid" : "unpaid",
    createdAt: p.createdAt,
    updatedAt: now,
  }));

  // 19. Wastage, Stocktakes, Transfers
  const wastage: StockWastage[] = Array.from({ length: 12 }, (_, i) => {
    const ing = ingredients[i * 2];
    const qty = Number((rng() * 2 + 0.5).toFixed(2));
    return {
      id: `wst_${i + 1}`,
      wastageNumber: `WST-${String(100 + i)}`,
      branchId: branches[i % 3].id,
      ingredientId: ing.id,
      itemName: ing.name,
      stationName: stationNames[i % stationNames.length],
      quantity: qty,
      unit: ing.baseUnit,
      reason: ["Preparation waste", "Spoilage", "Overproduction", "Recorded expiry"][i % 4],
      estimatedCost: Number((qty * ing.standardCost).toFixed(2)),
      recordedBy: "Head Chef",
      isAlreadyConsumed: i % 3 === 0,
      status: i < 3 ? "pending" : "approved",
      createdAt: isoDaysAgo(i),
      updatedAt: now,
    };
  });

  const stocktakes: Stocktake[] = [
    {
      id: "stk_1",
      stocktakeNumber: "STK-2026-001",
      branchId: "br_salem",
      storageArea: "Dry Store",
      countedBy: "Inventory Manager",
      countDate: dateDaysAgo(3),
      items: ingredients.slice(0, 6).map((ing, i) => ({
        ingredientId: ing.id,
        ingredientName: ing.name,
        baseUnit: ing.baseUnit,
        expectedQty: ing.currentStock,
        countedQty: Number((ing.currentStock - (i % 2 === 0 ? 1.5 : -0.5)).toFixed(2)),
        variance: i % 2 === 0 ? -1.5 : 0.5,
        unitCost: ing.standardCost,
      })),
      totalVarianceValue: -245.5,
      status: "approved",
      createdAt: isoDaysAgo(3),
      updatedAt: isoDaysAgo(3),
    },
  ];

  const stockTransfers: StockTransfer[] = [
    {
      id: "trf_1",
      transferNumber: "TRF-001",
      fromBranchId: "br_salem",
      toBranchId: "br_erode",
      ingredientId: ingredients[0].id,
      ingredientName: ingredients[0].name,
      quantity: 20,
      baseUnit: ingredients[0].baseUnit,
      transferDate: dateDaysAgo(2),
      receivedDate: dateDaysAgo(1),
      status: "received",
      createdAt: isoDaysAgo(2),
      updatedAt: isoDaysAgo(1),
    },
    {
      id: "trf_2",
      transferNumber: "TRF-002",
      fromBranchId: "br_salem",
      toBranchId: "br_cbe",
      ingredientId: ingredients[10].id,
      ingredientName: ingredients[10].name,
      quantity: 5,
      baseUnit: ingredients[10].baseUnit,
      transferDate: dateDaysAgo(0),
      status: "dispatched",
      createdAt: isoDaysAgo(0),
      updatedAt: now,
    },
  ];

  // 20. Expenses, Refunds, Offers, Delivery Zones, Feedback, Attendance, Payroll
  const expenseCats = ["Electricity", "Cooking Fuel (LPG)", "Packaging Supplies", "Kitchen Maintenance", "Cleaning Supplies", "Rent", "Internet", "Marketing"];
  const expenses: ExpenseRecord[] = Array.from({ length: 24 }, (_, i) => ({
    id: `exp_${i + 1}`,
    voucherNumber: `EXP-${String(900 + i)}`,
    branchId: branches[i % 3].id,
    category: expenseCats[i % expenseCats.length],
    date: dateDaysAgo(i % 14),
    vendor: suppliers[i % suppliers.length].companyName,
    description: `${expenseCats[i % expenseCats.length]} monthly/operational voucher`,
    amount: Math.round(1200 + rng() * 14500),
    paymentMethod: i % 2 === 0 ? "bank_transfer_ref" : "cash",
    status: i < 4 ? "pending" : "paid",
    createdAt: isoDaysAgo(i % 14),
    updatedAt: now,
  }));

  const refunds: RefundRecord[] = [
    {
      id: "ref_1",
      refundNumber: "RFD-001",
      billId: bills[0]?.id ?? "bill_1",
      billNumber: bills[0]?.billNumber ?? "INV-SLM-2001",
      branchId: "br_salem",
      amount: 180,
      method: "cash",
      reason: "Item delayed beyond promised time (customer request)",
      requestedBy: "Cashier",
      approvedBy: "Karthik Natarajan",
      status: "processed",
      createdAt: isoDaysAgo(2),
      updatedAt: isoDaysAgo(2),
    },
  ];

  const offers: OfferCoupon[] = [
    { id: "off_1", name: "Welcome 10% Off", code: "POEAGE10", type: "percentage", value: 10, minOrderValue: 400, maxDiscount: 200, startDate: dateDaysAgo(30), endDate: dateDaysAgo(-60), usageLimit: 500, usedCount: 84, requiresApproval: false, status: "active", createdAt: now, updatedAt: now },
    { id: "off_2", name: "Family Feast Flat ₹150", code: "FEAST150", type: "fixed", value: 150, minOrderValue: 999, startDate: dateDaysAgo(15), endDate: dateDaysAgo(-45), usageLimit: 300, usedCount: 42, requiresApproval: false, status: "active", createdAt: now, updatedAt: now },
    { id: "off_3", name: "Happy Hour Beverages", code: "CHAI20", type: "percentage", value: 20, minOrderValue: 200, maxDiscount: 100, startDate: dateDaysAgo(10), endDate: dateDaysAgo(-30), usageLimit: 200, usedCount: 19, requiresApproval: false, status: "active", createdAt: now, updatedAt: now },
    { id: "off_4", name: "VIP Manager Special", code: "VIP25", type: "percentage", value: 25, minOrderValue: 1000, maxDiscount: 500, startDate: dateDaysAgo(5), endDate: dateDaysAgo(-90), usageLimit: 100, usedCount: 6, requiresApproval: true, status: "active", createdAt: now, updatedAt: now },
  ];

  const deliveryZones: DeliveryZone[] = branches.flatMap((br) => [
    { id: `dz_${br.id}_1`, branchId: br.id, name: "Zone A (0–3 km)", charge: 25, estimatedMinutes: 25, minOrderAmount: 200, status: "active", createdAt: now, updatedAt: now },
    { id: `dz_${br.id}_2`, branchId: br.id, name: "Zone B (3–6 km)", charge: 45, estimatedMinutes: 35, minOrderAmount: 350, status: "active", createdAt: now, updatedAt: now },
    { id: `dz_${br.id}_3`, branchId: br.id, name: "Zone C (6–10 km)", charge: 70, estimatedMinutes: 50, minOrderAmount: 500, status: "active", createdAt: now, updatedAt: now },
  ]);

  const feedback: CustomerFeedback[] = Array.from({ length: 18 }, (_, i) => ({
    id: `fb_${i + 1}`,
    branchId: branches[i % 3].id,
    orderNumber: orders[i]?.orderNumber,
    customerName: customers[i].name,
    rating: 3 + (i % 3),
    foodRating: 4 + (i % 2),
    serviceRating: 3 + (i % 3),
    cleanlinessRating: 4 + (i % 2),
    comments: [
      "Authentic Salem biryani flavor and quick table service.",
      "Filter coffee and masala dosa were served piping hot.",
      "Clean family dining area and polite staff.",
      "Slightly busy weekend wait, otherwise great food.",
    ][i % 4],
    status: i < 5 ? "new" : "reviewed",
    createdAt: isoDaysAgo(i),
    updatedAt: now,
  }));

  const attendance: EmployeeAttendance[] = employees.slice(0, 24).map((emp, i) => ({
    id: `att_${i + 1}`,
    employeeId: emp.id,
    employeeName: emp.name,
    branchId: emp.branchId,
    date: dateDaysAgo(0),
    checkIn: i % 9 === 0 ? undefined : "07:05",
    checkOut: undefined,
    hoursWorked: i % 9 === 0 ? 0 : 7.5,
    status: i % 9 === 0 ? "leave" : i % 7 === 0 ? "late" : "present",
    createdAt: now,
    updatedAt: now,
  }));

  const currentMonth = dateDaysAgo(0).slice(0, 7);
  const payroll: PayrollRecord[] = employees.slice(0, 12).map((emp, i) => {
    const allowances = Math.round(emp.monthlySalary * 0.12);
    const overtime = i % 3 === 0 ? 1500 : 0;
    const incentives = i % 2 === 0 ? 1200 : 500;
    const deductions = Math.round(emp.monthlySalary * 0.04);
    const grossPay = emp.monthlySalary + allowances + overtime + incentives;
    return {
      id: `pr_${i + 1}`,
      employeeId: emp.id,
      employeeName: emp.name,
      branchId: emp.branchId,
      month: currentMonth,
      basicPay: emp.monthlySalary,
      allowances,
      overtime,
      incentives,
      deductions,
      grossPay,
      netPay: grossPay - deductions,
      status: i < 4 ? "draft" : "approved",
      createdAt: now,
      updatedAt: now,
    };
  });

  // 21. Approvals, Notifications, Activity Logs, Journal Entries
  const approvals: ApprovalRequest[] = [
    { id: "apr_1", requestNumber: "APR-001", module: "POS", category: "discount", sourceId: orders[0]?.id ?? "ord_1", sourceLabel: "VIP25 Discount (25%)", branchId: "br_salem", requestedBy: "Cashier", requestedAmount: 420, reason: "Regular corporate group lunch", status: "pending", createdAt: isoDaysAgo(0, 11, 20), updatedAt: now },
    { id: "apr_2", requestNumber: "APR-002", module: "Inventory", category: "wastage", sourceId: "wst_1", sourceLabel: "WST-100", branchId: "br_salem", requestedBy: "Head Chef", requestedAmount: 360, reason: "Expired dairy batch quarantine", status: "pending", createdAt: isoDaysAgo(0, 10, 5), updatedAt: now },
    { id: "apr_3", requestNumber: "APR-003", module: "Purchasing", category: "purchase_order", sourceId: "po_1", sourceLabel: "PO-500", branchId: "br_salem", requestedBy: "Purchase Manager", requestedAmount: 18500, reason: "Weekly rice & oil restock", status: "pending", createdAt: isoDaysAgo(0, 9, 45), updatedAt: now },
  ];

  const notifications: AppNotification[] = [
    { id: "ntf_1", branchId: "br_salem", title: "Low Stock Alert", message: "3 ingredients at Salem Main Branch are below reorder level.", type: "stock", route: "/inventory/ingredients", read: false, createdAt: isoDaysAgo(0, 11, 0), updatedAt: now },
    { id: "ntf_2", branchId: "br_salem", title: "Active Kitchen Queue", message: "Live KOT tickets awaiting preparation on the KDS.", type: "kot", route: "/kitchen", read: false, createdAt: isoDaysAgo(0, 11, 30), updatedAt: now },
    { id: "ntf_3", branchId: "br_erode", title: "Near-Expiry Batch Warning", message: "Cold room batch nearing recorded expiry within 3 days.", type: "expiry", route: "/inventory", read: false, createdAt: isoDaysAgo(0, 9, 15), updatedAt: now },
    { id: "ntf_4", branchId: "br_salem", title: "3 Pending Approvals", message: "Discount, wastage, and purchase order awaiting review.", type: "approval", route: "/approvals", read: false, createdAt: isoDaysAgo(0, 10, 30), updatedAt: now },
  ];

  const activityLogs: ActivityLog[] = [
    { id: "act_1", timestamp: isoDaysAgo(0, 7, 15), user: employees[1].name, role: "Cashier", branchId: "br_salem", action: "SHIFT_OPEN", module: "Cashier Shifts", sourceRef: "SHF-SLM-OPEN", description: "Opened morning shift with ₹5,000.00 float", createdAt: now, updatedAt: now },
    { id: "act_2", timestamp: isoDaysAgo(0, 9, 45), user: "Purchase Manager", role: "Purchase Manager", branchId: "br_salem", action: "PO_CREATED", module: "Purchasing", sourceRef: "PO-500", description: "Created purchase order awaiting approval", createdAt: now, updatedAt: now },
    { id: "act_3", timestamp: isoDaysAgo(0, 11, 20), user: "System", role: "Super Administrator", branchId: "br_salem", action: "DEMO_SEEDED", module: "Settings", description: "Initialized Poeage DineFlow360 realistic demo dataset", createdAt: now, updatedAt: now },
  ];

  const journalEntries: JournalEntry[] = [
    {
      id: "je_1",
      entryNumber: "JE-0001",
      branchId: "br_salem",
      date: dateDaysAgo(1),
      description: "Daily cash & UPI restaurant sales summary (Demo)",
      sourceRef: "DAY-CLOSE",
      lines: [
        { accountCode: "1001", accountName: "Cash on Hand", debit: 18500, credit: 0 },
        { accountCode: "1002", accountName: "UPI / Bank Settlement (Demo)", debit: 26400, credit: 0 },
        { accountCode: "4001", accountName: "Food & Beverage Sales", debit: 0, credit: 42761.9 },
        { accountCode: "2001", accountName: "Output GST Payable (Demo)", debit: 0, credit: 2138.1 },
      ],
      totalDebit: 44900,
      totalCredit: 44900,
      status: "posted",
      createdAt: isoDaysAgo(1),
      updatedAt: now,
    },
  ];

  // Atomic bulk insert
  await db.transaction("rw", db.tables, async () => {
    await db.settings.put(settings);
    await db.taxGroups.bulkPut(taxGroups);
    await db.branches.bulkPut(branches);
    await db.diningAreas.bulkPut(diningAreas);
    await db.restaurantTables.bulkPut(tables);
    await db.kitchenStations.bulkPut(kitchenStations);
    await db.menuCategories.bulkPut(menuCategories);
    await db.modifierGroups.bulkPut(modifierGroups);
    await db.menuItems.bulkPut(menuItems);
    await db.combos.bulkPut(combos);
    await db.suppliers.bulkPut(suppliers);
    await db.ingredients.bulkPut(ingredients);
    await db.stockBatches.bulkPut(stockBatches);
    await db.recipes.bulkPut(recipes);
    await db.employees.bulkPut(employees);
    await db.customers.bulkPut(customers);
    await db.cashierShifts.bulkPut(cashierShifts);
    await db.diningSessions.bulkPut(diningSessions);
    await db.orders.bulkPut(orders);
    await db.kots.bulkPut(kots);
    await db.bills.bulkPut(bills);
    await db.payments.bulkPut(payments);
    await db.inventoryTransactions.bulkPut(inventoryTransactions);
    await db.loyaltyTransactions.bulkPut(loyaltyTransactions);
    await db.reservations.bulkPut(reservations);
    await db.waitingList.bulkPut(waitingList);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.goodsReceipts.bulkPut(goodsReceipts);
    await db.supplierBills.bulkPut(supplierBills);
    await db.wastage.bulkPut(wastage);
    await db.stocktakes.bulkPut(stocktakes);
    await db.stockTransfers.bulkPut(stockTransfers);
    await db.expenses.bulkPut(expenses);
    await db.refunds.bulkPut(refunds);
    await db.offers.bulkPut(offers);
    await db.deliveryZones.bulkPut(deliveryZones);
    await db.feedback.bulkPut(feedback);
    await db.attendance.bulkPut(attendance);
    await db.payroll.bulkPut(payroll);
    await db.approvals.bulkPut(approvals);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
    await db.journalEntries.bulkPut(journalEntries);
  });

  return true;
}
