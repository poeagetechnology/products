import { db, type PoeageHotelDatabase } from '@/database/db';
import { seededRandom } from '@/utils/id';
import { addISODays, todayISODate, roundCurrency } from '@/utils/format';
import { USER_ROLES, type PermissionAction, type UserRoleId } from '@/config/roles';
import type {
  Property,
  Building,
  Floor,
  RoomType,
  Room,
  RoomBlock,
  Guest,
  Reservation,
  GroupBooking,
  WaitlistEntry,
  RatePlan,
  SeasonalRate,
  PackageOffer,
  Stay,
  RoomTransfer,
  HousekeepingTask,
  LinenItem,
  LaundryRecord,
  LostFoundRecord,
  MaintenanceTicket,
  Equipment,
  MenuItem,
  RestaurantTable,
  RestaurantOrder,
  RoomServiceOrder,
  GuestRequest,
  Amenity,
  AmenityBooking,
  EventVenue,
  EventBooking,
  CorporateAccount,
  TravelAgent,
  Folio,
  FolioCharge,
  Invoice,
  Payment,
  CashierSession,
  NightAuditRecord,
  InventoryItem,
  StockMovement,
  Supplier,
  PurchaseOrder,
  Expense,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  GuestFeedback,
  AppNotification,
  ActivityLog,
  ReferenceCounter,
  AppSettings,
  BookingSource,
  ReservationStatus,
} from '@/types/models';

const FIRST_NAMES = [
  'Aarav', 'Karthik', 'Prakash', 'Vikram', 'Suresh', 'Ramesh', 'Ganesh', 'Arvind', 'Deepak', 'Manoj',
  'Senthil', 'Bala', 'Harish', 'Nikhil', 'Rohan', 'Siddharth', 'Venkatesh', 'Mahesh', 'Ashok', 'Rajesh',
  'Ananya', 'Divya', 'Priya', 'Kavitha', 'Lakshmi', 'Meena', 'Nandhini', 'Padma', 'Revathi', 'Shanthi',
  'Sneha', 'Swathi', 'Vidhya', 'Aishwarya', 'Bhavani', 'Chitra', 'Deepika', 'Gayathri', 'Janani', 'Malathi',
];
const LAST_NAMES = [
  'Subramanian', 'Krishnan', 'Natarajan', 'Sundaram', 'Iyer', 'Narayanan', 'Murugan', 'Velu', 'Balakrishnan', 'Raman',
  'Rajan', 'Shanmugam', 'Palani', 'Gopal', 'Menon', 'Nair', 'Reddy', 'Sharma', 'Patel', 'Pillai',
  'Srinivasan', 'Venkat', 'Raghavan', 'Jayaraman', 'Selvam', 'Kumar', 'Prabhu', 'Moorthy', 'Kannan', 'Chandran',
];
const CITIES = ['Chennai', 'Coimbatore', 'Erode', 'Madurai', 'Salem', 'Trichy', 'Ooty', 'Tiruppur', 'Bengaluru', 'Kochi', 'Hyderabad', 'Mysuru', 'Vellore', 'Thanjavur'];
const STATES: Record<string, string> = {
  Chennai: 'Tamil Nadu', Coimbatore: 'Tamil Nadu', Erode: 'Tamil Nadu', Madurai: 'Tamil Nadu',
  Salem: 'Tamil Nadu', Trichy: 'Tamil Nadu', Ooty: 'Tamil Nadu', Tiruppur: 'Tamil Nadu',
  Vellore: 'Tamil Nadu', Thanjavur: 'Tamil Nadu', Bengaluru: 'Karnataka', Mysuru: 'Karnataka',
  Kochi: 'Kerala', Hyderabad: 'Telangana',
};

const ROOM_TYPE_TEMPLATES = [
  { code: 'STD', name: 'Standard Room', baseRate: 2200, defaultOcc: 2, maxOcc: 2, adults: 2, children: 1, bed: 'Queen Bed', color: '#426DA9', amenities: ['Wi-Fi', 'AC', 'LED TV', 'Work Desk', 'Tea/Coffee'] },
  { code: 'DLX', name: 'Deluxe Room', baseRate: 3200, defaultOcc: 2, maxOcc: 3, adults: 2, children: 1, bed: 'King Bed', color: '#205B49', amenities: ['Wi-Fi', 'AC', 'Smart TV', 'Mini Fridge', 'Rain Shower', 'Safe'] },
  { code: 'EXE', name: 'Executive Room', baseRate: 4500, defaultOcc: 2, maxOcc: 3, adults: 3, children: 1, bed: 'King Bed', color: '#2E7D63', amenities: ['Wi-Fi', 'Executive Lounge', 'Work Desk', 'Mini Bar', 'Balcony'] },
  { code: 'PRM', name: 'Premium Room', baseRate: 5800, defaultOcc: 2, maxOcc: 3, adults: 3, children: 1, bed: 'King + Daybed', color: '#B47A23', amenities: ['Wi-Fi', 'City View', 'Bathtub', 'Espresso Machine', 'Turndown'] },
  { code: 'FAM', name: 'Family Suite', baseRate: 6500, defaultOcc: 4, maxOcc: 5, adults: 4, children: 2, bed: '2 Queen Beds', color: '#7A5EA7', amenities: ['Wi-Fi', 'Separate Living', 'Dining Nook', 'Kids Amenities', '2 TVs'] },
  { code: 'JNR', name: 'Junior Suite', baseRate: 7500, defaultOcc: 2, maxOcc: 4, adults: 3, children: 2, bed: 'King Bed + Sofa', color: '#B9A16B', amenities: ['Wi-Fi', 'Lounge Area', 'Panoramic View', 'Bathtub', 'Butler Call'] },
  { code: 'LUX', name: 'Luxury Suite', baseRate: 11000, defaultOcc: 2, maxOcc: 4, adults: 3, children: 2, bed: 'Super King Bed', color: '#8F5B3C', amenities: ['Private Lounge', 'Jacuzzi', 'Walk-in Closet', 'Dining Table', 'Airport Pickup'] },
  { code: 'VIL', name: 'Private Resort Villa', baseRate: 15000, defaultOcc: 4, maxOcc: 6, adults: 4, children: 2, bed: '2 King Beds', color: '#174637', amenities: ['Private Garden', 'Plunge Pool', 'Fireplace', 'Dedicated Butler', 'Outdoor Deck'] },
];

const BOOKING_SOURCES: BookingSource[] = [
  'Direct Reservation',
  'Walk-in',
  'Phone Enquiry — Demo',
  'Website Enquiry — Demo',
  'Travel Agent',
  'Corporate Booking',
  'Online Travel Agency — Simulated',
];

const MENU_TEMPLATES: Array<{ name: string; cat: MenuItem['category']; price: number; diet: MenuItem['dietaryLabel']; outlet: string }> = [
  { name: 'Masala Dosa', cat: 'Breakfast', price: 160, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Ghee Pongal & Vadai', cat: 'Breakfast', price: 180, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Idli Sambar Set (3 Pcs)', cat: 'Breakfast', price: 120, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Appam with Veg Stew', cat: 'Breakfast', price: 210, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Egg Benedict Classic', cat: 'Breakfast', price: 280, diet: 'Egg', outlet: 'Café Veranda' },
  { name: 'Continental Breakfast Platter', cat: 'Breakfast', price: 390, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Poori Masala', cat: 'Breakfast', price: 150, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Rava Upma & Chutney', cat: 'Breakfast', price: 130, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Paneer Tikka', cat: 'Starters', price: 320, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Chicken 65 Classic', cat: 'Starters', price: 360, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'Gobi Manchurian Dry', cat: 'Starters', price: 260, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Crispy Corn Pepper Salt', cat: 'Starters', price: 240, diet: 'Vegan', outlet: 'Sky Lounge' },
  { name: 'Mutton Pepper Fry', cat: 'Starters', price: 480, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'Fish Fingers with Tartar', cat: 'Starters', price: 420, diet: 'Non-Veg', outlet: 'Sky Lounge' },
  { name: 'Mushroom Milagu Fry', cat: 'Starters', price: 290, diet: 'Vegan', outlet: 'Spice Garden' },
  { name: 'Chettinad Chicken Curry', cat: 'Main Course', price: 420, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'Vegetable Kurma', cat: 'Main Course', price: 290, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Hyderabadi Veg Biryani', cat: 'Main Course', price: 340, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Erode Nattu Kozhi Biryani', cat: 'Main Course', price: 460, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'Grilled Herb Chicken', cat: 'Main Course', price: 520, diet: 'Non-Veg', outlet: 'Café Veranda' },
  { name: 'Penne Alfredo Pasta', cat: 'Main Course', price: 380, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Mutton Dum Biryani', cat: 'Main Course', price: 540, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'South Indian Executive Meals', cat: 'South Indian Meals', price: 310, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Traditional Banana Leaf Feast', cat: 'South Indian Meals', price: 420, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Kongunadu Non-Veg Meals', cat: 'South Indian Meals', price: 490, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'Kothu Parotta (Veg)', cat: 'South Indian Meals', price: 240, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Kothu Parotta (Chicken)', cat: 'South Indian Meals', price: 310, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'Curd Rice with Pickle', cat: 'South Indian Meals', price: 180, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Paneer Butter Masala', cat: 'North Indian Dishes', price: 340, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Dal Makhani', cat: 'North Indian Dishes', price: 310, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Butter Chicken Masala', cat: 'North Indian Dishes', price: 440, diet: 'Non-Veg', outlet: 'Spice Garden' },
  { name: 'Garlic Butter Naan (2 Pcs)', cat: 'North Indian Dishes', price: 140, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Tandoori Roti (2 Pcs)', cat: 'North Indian Dishes', price: 110, diet: 'Vegan', outlet: 'Spice Garden' },
  { name: 'Kadai Vegetable', cat: 'North Indian Dishes', price: 290, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Jeera Pulao', cat: 'North Indian Dishes', price: 230, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Veg Club Sandwich', cat: 'Snacks', price: 240, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Chicken Kathi Roll', cat: 'Snacks', price: 280, diet: 'Non-Veg', outlet: 'Café Veranda' },
  { name: 'French Fries (Peri Peri)', cat: 'Snacks', price: 180, diet: 'Vegan', outlet: 'Sky Lounge' },
  { name: 'Samosa Chaat', cat: 'Snacks', price: 190, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Vazhaipoo Vadai Platter', cat: 'Snacks', price: 210, diet: 'Vegan', outlet: 'Spice Garden' },
  { name: 'Madras Filter Coffee', cat: 'Beverages', price: 95, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Masala Chai Pot', cat: 'Beverages', price: 120, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Fresh Lime Soda', cat: 'Beverages', price: 110, diet: 'Vegan', outlet: 'Sky Lounge' },
  { name: 'Watermelon Mint Cooler', cat: 'Beverages', price: 150, diet: 'Vegan', outlet: 'Sky Lounge' },
  { name: 'Cold Coffee with Ice Cream', cat: 'Beverages', price: 190, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Ooty Nilgiri Green Tea', cat: 'Beverages', price: 130, diet: 'Vegan', outlet: 'Café Veranda' },
  { name: 'Tender Coconut Refresher', cat: 'Beverages', price: 140, diet: 'Vegan', outlet: 'Spice Garden' },
  { name: 'Elaneer Payasam', cat: 'Desserts', price: 220, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Warm Gulab Jamun (2 Pcs)', cat: 'Desserts', price: 170, diet: 'Veg', outlet: 'Spice Garden' },
  { name: 'Sizzling Chocolate Brownie', cat: 'Desserts', price: 280, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Classic Filter Coffee Tiramisu', cat: 'Desserts', price: 310, diet: 'Veg', outlet: 'Café Veranda' },
  { name: 'Mango Kulfi Falooda', cat: 'Desserts', price: 230, diet: 'Veg', outlet: 'Spice Garden' },
];

export async function seedDatabaseIfEmpty(database: PoeageHotelDatabase = db): Promise<boolean> {
  const existingCount = await database.properties.count();
  if (existingCount > 0) return false;
  await seedDatabaseForce(database);
  return true;
}

export async function seedDatabaseForce(database: PoeageHotelDatabase = db): Promise<void> {
  const rand = seededRandom(20261221);
  const today = todayISODate();
  const year = Number(today.slice(0, 4));
  const now = new Date().toISOString();

  // 1. Settings
  const rolePermissions = {} as Record<UserRoleId, PermissionAction[]>;
  for (const r of USER_ROLES) {
    rolePermissions[r.id] = [...r.defaultPermissions];
  }
  const settings: AppSettings = {
    id: 'default',
    hotelGroupName: 'Poeage Hotels & Resorts — Demo',
    reservationPrefix: 'RES',
    defaultTaxRate: 12,
    restaurantTaxRate: 5,
    defaultCheckInTime: '14:00',
    defaultCheckOutTime: '11:00',
    excludeOooFromAvailable: true,
    requireInspectionBeforeClean: true,
    autoTurnoverOnCheckout: true,
    currency: 'INR',
    locale: 'en-IN',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    invoiceFooter: 'Thank you for staying with Poeage Hotels & Resorts (Demo). Demonstration document only — not a legally valid tax invoice.',
    rolePermissions,
    updatedAt: now,
  };

  // 2. Properties (3 fictional Tamil Nadu properties)
  const properties: Property[] = [
    {
      id: 'prop-poeage-erode',
      code: 'POEAGE-ERD',
      name: 'Poeage Grand Erode',
      propertyType: 'Business Hotel',
      address: '42 Perundurai Main Road (Fictional Address)',
      city: 'Erode',
      state: 'Tamil Nadu',
      pinCode: '638011',
      phone: '+91 424-000-0101',
      email: 'grand.erode@example.com',
      timezone: 'Asia/Kolkata',
      defaultCheckInTime: '14:00',
      defaultCheckOutTime: '11:00',
      businessDate: today,
      managerName: 'Rajeshwari Natarajan',
      currency: 'INR',
      status: 'active',
      totalRooms: 44,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prop-poeage-cbe',
      code: 'POEAGE-CBE',
      name: 'Poeage Business Suites Coimbatore',
      propertyType: 'Boutique Hotel',
      address: '18 Avinashi Road, Peelamedu (Fictional Address)',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pinCode: '641004',
      phone: '+91 422-000-0202',
      email: 'suites.cbe@example.com',
      timezone: 'Asia/Kolkata',
      defaultCheckInTime: '14:00',
      defaultCheckOutTime: '12:00',
      businessDate: today,
      managerName: 'Arunachalam Krishnan',
      currency: 'INR',
      status: 'active',
      totalRooms: 40,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prop-poeage-ooty',
      code: 'POEAGE-OTY',
      name: 'Poeage Hillside Resort Ooty',
      propertyType: 'Resort',
      address: '7 Doddabetta Ridge Road (Fictional Address)',
      city: 'Ooty',
      state: 'Tamil Nadu',
      pinCode: '643001',
      phone: '+91 423-000-0303',
      email: 'hillside.ooty@example.com',
      timezone: 'Asia/Kolkata',
      defaultCheckInTime: '13:00',
      defaultCheckOutTime: '11:00',
      businessDate: today,
      managerName: 'Karthikeyan Velu',
      currency: 'INR',
      status: 'active',
      totalRooms: 32,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // 3. Buildings, Floors, Room Types, Rooms (116 rooms total)
  const buildings: Building[] = [];
  const floors: Floor[] = [];
  const roomTypes: RoomType[] = [];
  const rooms: Room[] = [];
  const roomBlocks: RoomBlock[] = [];

  for (const prop of properties) {
    const b1: Building = {
      id: `bld-${prop.id}-main`,
      propertyId: prop.id,
      code: 'MAIN',
      name: prop.id === 'prop-poeage-ooty' ? 'Heritage Ridge Wing' : 'Main Tower',
      totalFloors: 4,
      description: 'Primary guest accommodation wing',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    buildings.push(b1);

    const floorList: Floor[] = [];
    for (let f = 1; f <= 4; f++) {
      const floor: Floor = {
        id: `flr-${prop.id}-${f}`,
        propertyId: prop.id,
        buildingId: b1.id,
        floorNumber: f,
        name: f === 1 ? 'First Floor' : f === 2 ? 'Second Floor' : f === 3 ? 'Third Floor' : 'Fourth Floor (Suites)',
        createdAt: now,
        updatedAt: now,
      };
      floors.push(floor);
      floorList.push(floor);
    }

    const propRoomTypes: RoomType[] = ROOM_TYPE_TEMPLATES.map((tpl) => {
      const priceFactor = prop.id === 'prop-poeage-ooty' ? 1.15 : prop.id === 'prop-poeage-cbe' ? 1.05 : 1.0;
      const rt: RoomType = {
        id: `rt-${prop.id}-${tpl.code}`,
        propertyId: prop.id,
        code: tpl.code,
        name: tpl.name,
        description: `Comfortably appointed ${tpl.name.toLowerCase()} at ${prop.name} with modern hospitality amenities.`,
        defaultOccupancy: tpl.defaultOcc,
        maxOccupancy: tpl.maxOcc,
        adultCapacity: tpl.adults,
        childCapacity: tpl.children,
        bedConfiguration: tpl.bed,
        baseRate: Math.round((tpl.baseRate * priceFactor) / 100) * 100,
        extraGuestRate: tpl.code === 'VIL' || tpl.code === 'LUX' ? 1500 : 800,
        amenities: tpl.amenities,
        color: tpl.color,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      roomTypes.push(rt);
      return rt;
    });

    const roomsPerFloor = prop.totalRooms / 4;
    for (let fIdx = 0; fIdx < 4; fIdx++) {
      const floor = floorList[fIdx];
      for (let rIdx = 1; rIdx <= roomsPerFloor; rIdx++) {
        const roomNo = `${fIdx + 1}${String(rIdx).padStart(2, '0')}`;
        const rtIdx =
          fIdx === 0
            ? rIdx % 2 === 0
              ? 0
              : 1
            : fIdx === 1
              ? rIdx % 3 === 0
                ? 2
                : 1
              : fIdx === 2
                ? rIdx % 2 === 0
                  ? 3
                  : 2
                : rIdx <= 3
                  ? 4
                  : rIdx <= 6
                    ? 5
                    : rIdx === roomsPerFloor
                      ? 7
                      : 6;
        const rt = propRoomTypes[Math.min(rtIdx, propRoomTypes.length - 1)];
        const hkRoll = rand();
        const housekeepingStatus: Room['housekeepingStatus'] =
          hkRoll < 0.72 ? 'clean' : hkRoll < 0.86 ? 'dirty' : hkRoll < 0.94 ? 'cleaning_in_progress' : 'inspection_pending';

        rooms.push({
          id: `rm-${prop.id}-${roomNo}`,
          propertyId: prop.id,
          buildingId: b1.id,
          floorId: floor.id,
          floorNumber: floor.floorNumber,
          roomTypeId: rt.id,
          roomNumber: roomNo,
          bedConfiguration: rt.bedConfiguration,
          maxOccupancy: rt.maxOccupancy,
          viewCategory: fIdx >= 2 ? (prop.id === 'prop-poeage-ooty' ? 'Valley View' : 'City Skyline') : 'Garden Courtyard',
          amenities: rt.amenities,
          accessibilityFeatures: rIdx === 1 && fIdx === 0 ? ['Step-free Access', 'Grab Rails'] : [],
          smokingPreference: fIdx === 3 && rIdx === 1 ? 'smoking' : 'non_smoking',
          housekeepingStatus,
          maintenanceStatus: 'operational',
          status: 'active',
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  }

  // Mark a few rooms with active maintenance blocks
  const blockSpecs = [
    { propId: 'prop-poeage-erode', roomNo: '104', type: 'out_of_order' as const, reason: 'Split AC compressor replacement', start: -1, end: 2 },
    { propId: 'prop-poeage-erode', roomNo: '309', type: 'out_of_service' as const, reason: 'Scheduled bathroom grouting refresh', start: 0, end: 1 },
    { propId: 'prop-poeage-cbe', roomNo: '207', type: 'out_of_order' as const, reason: 'Plumbing valve maintenance', start: -1, end: 3 },
    { propId: 'prop-poeage-ooty', roomNo: '203', type: 'out_of_service' as const, reason: 'Fireplace chimney inspection', start: 0, end: 2 },
  ];
  let blkSeq = 1;
  for (const bs of blockSpecs) {
    const rm = rooms.find((r) => r.propertyId === bs.propId && r.roomNumber === bs.roomNo);
    if (!rm) continue;
    rm.maintenanceStatus = bs.type;
    roomBlocks.push({
      id: `blk-${blkSeq}`,
      referenceNumber: `BLK-${year}-${String(blkSeq).padStart(5, '0')}`,
      propertyId: bs.propId,
      roomId: rm.id,
      blockType: bs.type,
      startDate: addISODays(today, bs.start),
      endDate: addISODays(today, bs.end),
      reason: bs.reason,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    blkSeq++;
  }

  // 4. Rate Plans, Seasonal Rates, Packages
  const ratePlanTemplates = [
    { code: 'BAR', name: 'Standard Flexible Rate', meal: 'Room Only', mod: 0, dep: 25, policy: 'Free cancellation up to 24 hrs prior to arrival' },
    { code: 'RO', name: 'Room Only', meal: 'Room Only', mod: -5, dep: 20, policy: 'Free cancellation up to 48 hrs prior' },
    { code: 'BB', name: 'Bed & Breakfast', meal: 'Complimentary Breakfast', mod: 12, dep: 25, policy: 'Free cancellation up to 24 hrs prior' },
    { code: 'HB', name: 'Half Board', meal: 'Breakfast + Dinner', mod: 24, dep: 30, policy: 'Free cancellation up to 48 hrs prior' },
    { code: 'FB', name: 'Full Board', meal: 'All Meals Included', mod: 36, dep: 35, policy: '50% refund up to 48 hrs prior' },
    { code: 'CORP', name: 'Corporate Rate', meal: 'Breakfast + Wi-Fi', mod: -8, dep: 0, policy: 'Flexible same-day cancellation till 6 PM' },
    { code: 'WKND', name: 'Weekend Package', meal: 'Breakfast + Late Checkout', mod: 8, dep: 30, policy: 'Free cancellation up to 72 hrs prior' },
    { code: 'EXT', name: 'Extended Stay Rate', meal: 'Room Only (5+ Nights)', mod: -14, dep: 25, policy: '1-night retention for late cancellation' },
    { code: 'ADV', name: 'Advance Booking Rate', meal: 'Room Only (Non-Refundable)', mod: -12, dep: 100, policy: 'Non-refundable promotional rate' },
  ];
  const ratePlans: RatePlan[] = [];
  const seasonalRates: SeasonalRate[] = [];
  const packages: PackageOffer[] = [];
  for (const prop of properties) {
    for (const tpl of ratePlanTemplates) {
      ratePlans.push({
        id: `rp-${prop.id}-${tpl.code}`,
        propertyId: prop.id,
        code: tpl.code,
        name: tpl.name,
        description: `${tpl.name} with ${tpl.meal.toLowerCase()} for ${prop.name}.`,
        mealPlan: tpl.meal,
        modifierPercent: tpl.mod,
        extraGuestAmount: 800,
        minStay: tpl.code === 'EXT' ? 5 : 1,
        cancellationPolicy: tpl.policy,
        depositPercent: tpl.dep,
        effectiveFrom: addISODays(today, -180),
        effectiveTo: addISODays(today, 365),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
    }
    seasonalRates.push(
      {
        id: `sea-${prop.id}-1`,
        propertyId: prop.id,
        name: 'Winter Peak Season',
        seasonType: 'peak',
        startDate: addISODays(today, -10),
        endDate: addISODays(today, 25),
        adjustmentPercent: prop.id === 'prop-poeage-ooty' ? 25 : 15,
        priority: 20,
        roomTypeIds: [],
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `sea-${prop.id}-2`,
        propertyId: prop.id,
        name: 'Holiday Festival Surge',
        seasonType: 'festival',
        startDate: addISODays(today, 26),
        endDate: addISODays(today, 45),
        adjustmentPercent: 20,
        priority: 30,
        roomTypeIds: [],
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `sea-${prop.id}-3`,
        propertyId: prop.id,
        name: 'Regular Season Tariff',
        seasonType: 'regular',
        startDate: addISODays(today, -120),
        endDate: addISODays(today, 180),
        adjustmentPercent: 0,
        priority: 1,
        roomTypeIds: [],
        status: 'active',
        createdAt: now,
        updatedAt: now,
      }
    );
    packages.push(
      {
        id: `pkg-${prop.id}-1`,
        propertyId: prop.id,
        code: 'FAM-ESC',
        name: 'Family Getaway Package',
        description: 'Breakfast buffet, kids activity voucher, and complimentary extra bed.',
        inclusions: ['Daily Breakfast', 'Kids Welcome Pack', 'Late Check-out (2 PM)'],
        priceAddon: 1200,
        minNights: 2,
        validFrom: addISODays(today, -30),
        validTo: addISODays(today, 180),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `pkg-${prop.id}-2`,
        propertyId: prop.id,
        code: 'ROM-RET',
        name: 'Anniversary Retreat',
        description: 'Decorated suite, candle-light dinner for two, and complimentary cake.',
        inclusions: ['Room Decoration', 'Candle-light Dinner', 'Breakfast in Room'],
        priceAddon: 2800,
        minNights: 1,
        validFrom: addISODays(today, -30),
        validTo: addISODays(today, 180),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      }
    );
  }

  // 5. Corporate Accounts & Travel Agents
  const corpNames = [
    'Kongu Textiles Pvt Ltd', 'Vetri Infotech Solutions', 'Kaveri Precision Engineering',
    'Southern Spices Exports', 'Nilgiri Agro Foods', 'Palar Logistics Group',
    'Noyyal Spinning Mills', 'Apex Pharma Distributors', 'Chola Renewable Energy',
    'Thamirabarani Motors', 'Bharathi MedTech Systems', 'Surya Solar Infra',
    'Deccan Digital Labs', 'Emerald Tea Estates', 'Metro Constructions TN',
  ];
  const corporateAccounts: CorporateAccount[] = corpNames.map((name, i) => ({
    id: `corp-${i + 1}`,
    code: `CORP-${String(i + 1).padStart(3, '0')}`,
    propertyId: properties[i % properties.length].id,
    companyName: name,
    contactPerson: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i + 5) % LAST_NAMES.length]}`,
    phone: `+91 90000-${String(10000 + i).slice(-5)}`,
    email: `corp${i + 1}@example.com`,
    address: `${10 + i} Industrial Estate, Tamil Nadu (Demo)`,
    creditLimit: 150000 + (i % 4) * 50000,
    outstandingBalance: i % 3 === 0 ? 18500 + i * 2400 : 0,
    paymentTermsDays: 30,
    discountPercent: 8 + (i % 5),
    status: 'active',
    createdAt: now,
    updatedAt: now,
  }));

  const agentNames = [
    'Horizon Travels India', 'Nilgiri Holidays', 'Southern Trails Tours', 'Voyage Planners TN',
    'Royal Heritage Tours', 'Golden Lotus Travel', 'Eastern Breeze Journeys', 'Deccan Getaways',
    'Blue Mountain Treks', 'Metro Corporate Travel',
  ];
  const travelAgents: TravelAgent[] = agentNames.map((name, i) => ({
    id: `agt-${i + 1}`,
    code: `AGT-${String(i + 1).padStart(3, '0')}`,
    propertyId: properties[i % properties.length].id,
    agencyName: name,
    contactPerson: `${FIRST_NAMES[(i + 10) % FIRST_NAMES.length]} ${LAST_NAMES[(i + 2) % LAST_NAMES.length]}`,
    phone: `+91 90001-${String(20000 + i).slice(-5)}`,
    email: `agent${i + 1}@example.com`,
    commissionPercent: 10 + (i % 4) * 2,
    paymentTermsDays: 15,
    totalBookingsValue: 45000 + i * 18000,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  }));

  // 6. Guests (260 fictional Indian guests)
  const guests: Guest[] = [];
  const guestCategories: Guest['category'][] = ['Leisure', 'Business', 'Corporate', 'Family', 'Group', 'Repeat Guest', 'Long-stay Guest'];
  for (let i = 1; i <= 260; i++) {
    const fn = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const ln = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const city = CITIES[Math.floor(rand() * CITIES.length)];
    const cat = guestCategories[Math.floor(rand() * guestCategories.length)];
    guests.push({
      id: `gst-${i}`,
      referenceNumber: `GST-${String(i).padStart(6, '0')}`,
      firstName: fn,
      lastName: ln,
      fullName: `${fn} ${ln}`,
      phone: `+91 9XXXX-${String(10000 + i).slice(-5)}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.com`,
      city,
      state: STATES[city] ?? 'Tamil Nadu',
      country: 'India',
      preferredLanguage: city === 'Bengaluru' ? 'Kannada' : city === 'Kochi' ? 'Malayalam' : city === 'Hyderabad' ? 'Telugu' : 'Tamil',
      category: cat,
      corporateAccountId: cat === 'Corporate' ? corporateAccounts[i % corporateAccounts.length].id : undefined,
      roomPreferences: i % 4 === 0 ? 'High floor, quiet room' : i % 3 === 0 ? 'Near elevator, extra pillows' : undefined,
      dietaryPreferences: i % 5 === 0 ? 'Pure Vegetarian' : i % 7 === 0 ? 'No spicy food' : undefined,
      vip: i % 15 === 0,
      totalStays: Math.floor(rand() * 5),
      lastStayDate: i % 2 === 0 ? addISODays(today, -Math.floor(rand() * 60 + 2)) : undefined,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
  }

  // 7. Employees (66 fictional staff across 3 properties)
  const employees: Employee[] = [];
  const deptDesignations: Array<{ dept: Employee['department']; title: string; salary: number; shift: Employee['shiftCategory'] }> = [
    { dept: 'Front Office', title: 'Front Office Manager', salary: 42000, shift: 'Morning' },
    { dept: 'Front Office', title: 'Senior Receptionist', salary: 26000, shift: 'Morning' },
    { dept: 'Front Office', title: 'Receptionist', salary: 22000, shift: 'Evening' },
    { dept: 'Front Office', title: 'Night Auditor', salary: 28000, shift: 'Night' },
    { dept: 'Reservations', title: 'Reservation Executive', salary: 27000, shift: 'General' },
    { dept: 'Housekeeping', title: 'Housekeeping Supervisor', salary: 30000, shift: 'Morning' },
    { dept: 'Housekeeping', title: 'Room Attendant', salary: 18000, shift: 'Morning' },
    { dept: 'Housekeeping', title: 'Room Attendant', salary: 18000, shift: 'Evening' },
    { dept: 'Housekeeping', title: 'Laundry Associate', salary: 17500, shift: 'General' },
    { dept: 'Restaurant', title: 'Restaurant Manager', salary: 38000, shift: 'Split Shift' },
    { dept: 'Restaurant', title: 'Restaurant Cashier', salary: 23000, shift: 'Evening' },
    { dept: 'Restaurant', title: 'Senior Steward', salary: 19500, shift: 'Split Shift' },
    { dept: 'Kitchen', title: 'Executive Chef', salary: 52000, shift: 'Morning' },
    { dept: 'Kitchen', title: 'Sous Chef', salary: 34000, shift: 'Evening' },
    { dept: 'Maintenance', title: 'Maintenance Technician', salary: 25000, shift: 'General' },
    { dept: 'Maintenance', title: 'Electrical Engineer', salary: 29000, shift: 'Morning' },
    { dept: 'Finance', title: 'Hotel Accountant', salary: 40000, shift: 'General' },
    { dept: 'Administration', title: 'General Manager', salary: 78000, shift: 'General' },
    { dept: 'Administration', title: 'HR Executive', salary: 30000, shift: 'General' },
    { dept: 'Security', title: 'Security Supervisor', salary: 22000, shift: 'Night' },
    { dept: 'Guest Services', title: 'Guest Relations Executive', salary: 27000, shift: 'Morning' },
    { dept: 'Guest Services', title: 'Bell Desk Executive', salary: 17000, shift: 'Evening' },
  ];
  let empSeq = 1;
  for (const prop of properties) {
    for (const dd of deptDesignations) {
      const fn = FIRST_NAMES[(empSeq * 3) % FIRST_NAMES.length];
      const ln = LAST_NAMES[(empSeq * 7) % LAST_NAMES.length];
      employees.push({
        id: `emp-${empSeq}`,
        referenceNumber: `EMP-${String(empSeq).padStart(5, '0')}`,
        propertyId: prop.id,
        fullName: `${fn} ${ln}`,
        department: dd.dept,
        designation: dd.title,
        employmentType: 'Full-Time',
        joiningDate: addISODays(today, -(120 + (empSeq % 400))),
        phone: `+91 90002-${String(30000 + empSeq).slice(-5)}`,
        email: `staff${empSeq}@example.com`,
        shiftCategory: dd.shift,
        basicSalary: dd.salary,
        allowances: Math.round(dd.salary * 0.2),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
      empSeq++;
    }
  }

  // 8. Reservations, Stays, Folios, FolioCharges, Invoices, Payments (strictly non-overlapping per room!)
  const reservations: Reservation[] = [];
  const stays: Stay[] = [];
  const folios: Folio[] = [];
  const folioCharges: FolioCharge[] = [];
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  let resSeq = 1;
  let stySeq = 1;
  let folSeq = 1;
  let invSeq = 1;
  let paySeq = 1;

  // Occupancy timeline per room: track occupied [start, end)
  const roomSchedule = new Map<string, Array<[string, string]>>();
  const isBlockedOrScheduled = (room: Room, start: string, end: string): boolean => {
    for (const b of roomBlocks) {
      if (b.roomId === room.id && b.status === 'active' && start < b.endDate && b.startDate < end) return true;
    }
    const entries = roomSchedule.get(room.id) ?? [];
    for (const [s, e] of entries) {
      if (start < e && s < end) return true;
    }
    return false;
  };
  const reserveRoomWindow = (roomId: string, start: string, end: string) => {
    const entries = roomSchedule.get(roomId) ?? [];
    entries.push([start, end]);
    roomSchedule.set(roomId, entries);
  };

  for (const prop of properties) {
    const propRooms = rooms.filter((r) => r.propertyId === prop.id);
    const propRPs = ratePlans.filter((rp) => rp.propertyId === prop.id);
    const operationalRooms = propRooms.filter((r) => r.maintenanceStatus === 'operational');

    // A. Active In-House Stays (~55% of operational rooms)
    const inHouseTarget = Math.floor(operationalRooms.length * 0.55);
    for (let i = 0; i < inHouseTarget; i++) {
      const rm = operationalRooms[i];
      const rt = roomTypes.find((t) => t.id === rm.roomTypeId)!;
      const guest = guests[(resSeq * 7) % guests.length];
      const rp = propRPs[resSeq % propRPs.length];
      const checkInOffset = -Math.floor(rand() * 3 + 1); // checked in 1-3 days ago
      // Some checking out today (for Departures list!)
      const checkOutOffset = i % 5 === 0 ? 0 : Math.floor(rand() * 4 + 1);
      const checkInDate = addISODays(today, checkInOffset);
      const checkOutDate = addISODays(today, checkOutOffset);
      if (checkOutDate <= checkInDate) continue;
      if (isBlockedOrScheduled(rm, checkInDate, checkOutDate)) continue;
      reserveRoomWindow(rm.id, checkInDate, checkOutDate);

      const nights = checkOutOffset - checkInOffset;
      const rate = roundCurrency(rt.baseRate * (1 + rp.modifierPercent / 100));
      const subtotal = roundCurrency(rate * nights);
      const taxAmount = roundCurrency(subtotal * 0.12);
      const totalAmount = roundCurrency(subtotal + taxAmount);
      const deposit = i % 2 === 0 ? roundCurrency(totalAmount * 0.3) : 0;

      const resId = `res-${resSeq}`;
      const resRef = `RES-${year}-${String(resSeq).padStart(5, '0')}`;
      const styId = `sty-${stySeq}`;
      const styRef = `STY-${year}-${String(stySeq).padStart(5, '0')}`;
      const folId = `fol-${folSeq}`;
      const folRef = `FOL-${year}-${String(folSeq).padStart(5, '0')}`;

      reservations.push({
        id: resId,
        referenceNumber: resRef,
        propertyId: prop.id,
        guestId: guest.id,
        guestName: guest.fullName,
        corporateAccountId: guest.corporateAccountId,
        roomTypeId: rt.id,
        assignedRoomId: rm.id,
        ratePlanId: rp.id,
        checkInDate,
        checkOutDate,
        nights,
        expectedArrivalTime: '14:00',
        adults: Math.min(rt.adultCapacity, 1 + (i % 2)),
        children: i % 4 === 0 ? 1 : 0,
        roomsCount: 1,
        bookingSource: BOOKING_SOURCES[resSeq % BOOKING_SOURCES.length],
        status: 'checked_in',
        paymentGuaranteeStatus: deposit > 0 ? 'guaranteed_demo' : 'pay_at_hotel',
        depositAmount: deposit,
        taxRate: 12,
        subtotalAmount: subtotal,
        taxAmount,
        totalAmount,
        nightlyRates: Array.from({ length: nights }).map((_, idx) => ({
          date: addISODays(checkInDate, idx),
          baseRate: rt.baseRate,
          seasonalAdjustment: roundCurrency(rate - rt.baseRate),
          effectiveRate: rate,
          ratePlanId: rp.id,
          ruleName: rp.name,
        })),
        specialRequests: i % 3 === 0 ? 'High floor, quiet corner room' : undefined,
        createdAt: now,
        updatedAt: now,
      });

      const stayedNightsSoFar = Math.max(1, -checkInOffset);
      let chargeTotal = 0;
      for (let d = 0; d < stayedNightsSoFar; d++) {
        const bDate = addISODays(checkInDate, d);
        const tax = roundCurrency(rate * 0.12);
        const lineTot = roundCurrency(rate + tax);
        chargeTotal += lineTot;
        folioCharges.push({
          id: `fc-${folId}-rn-${d}`,
          folioId: folId,
          propertyId: prop.id,
          chargeDate: bDate,
          businessDate: bDate,
          category: 'accommodation',
          sourceType: 'room_night',
          sourceId: `${styId}_${bDate}`,
          description: `Room Night — Room ${rm.roomNumber} (${bDate})`,
          quantity: 1,
          unitAmount: rate,
          taxRate: 12,
          taxAmount: tax,
          totalAmount: lineTot,
          isCredit: false,
          recordedBy: 'Night Audit (Demo)',
          createdAt: now,
          updatedAt: now,
        });
      }

      // Add a restaurant charge on some folios
      if (i % 3 === 0) {
        const fbAmt = 680 + (i % 5) * 180;
        const fbTax = roundCurrency(fbAmt * 0.05);
        const fbTot = roundCurrency(fbAmt + fbTax);
        chargeTotal += fbTot;
        folioCharges.push({
          id: `fc-${folId}-fb`,
          folioId: folId,
          propertyId: prop.id,
          chargeDate: today,
          businessDate: today,
          category: 'restaurant',
          sourceType: 'restaurant_order_demo',
          sourceId: `fb-${styId}`,
          description: 'Spice Garden Dinner — Posted to Room',
          quantity: 1,
          unitAmount: fbAmt,
          taxRate: 5,
          taxAmount: fbTax,
          totalAmount: fbTot,
          isCredit: false,
          recordedBy: 'Restaurant Cashier (Demo)',
          createdAt: now,
          updatedAt: now,
        });
      }

      let paidTotal = 0;
      if (deposit > 0) {
        paidTotal = deposit;
        payments.push({
          id: `pay-${paySeq}`,
          referenceNumber: `DEP-${year}-${String(paySeq).padStart(5, '0')}`,
          propertyId: prop.id,
          folioId: folId,
          reservationId: resId,
          guestId: guest.id,
          payerName: guest.fullName,
          paymentType: 'payment',
          method: 'UPI — Simulated',
          amount: deposit,
          paymentDate: checkInDate,
          businessDate: checkInDate,
          counterName: 'Front Desk Main',
          externalRef: `DEMO-UPI-${paySeq}`,
          receivedBy: 'Receptionist (Demo)',
          allocated: true,
          notes: 'Advance deposit applied to stay folio.',
          createdAt: now,
          updatedAt: now,
        });
        paySeq++;
      }

      stays.push({
        id: styId,
        referenceNumber: styRef,
        propertyId: prop.id,
        reservationId: resId,
        guestId: guest.id,
        guestName: guest.fullName,
        roomId: rm.id,
        roomNumber: rm.roomNumber,
        roomTypeId: rt.id,
        folioId: folId,
        checkInAt: `${checkInDate}T14:15:00.000Z`,
        checkInDate,
        expectedCheckOutDate: checkOutDate,
        nights,
        adults: Math.min(rt.adultCapacity, 1 + (i % 2)),
        children: i % 4 === 0 ? 1 : 0,
        nightlyRate: rate,
        identityVerificationDemo: 'recorded_demo',
        specialRequests: i % 3 === 0 ? 'Extra pillows requested' : undefined,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });

      folios.push({
        id: folId,
        referenceNumber: folRef,
        propertyId: prop.id,
        folioType: 'guest',
        stayId: styId,
        reservationId: resId,
        guestId: guest.id,
        guestName: guest.fullName,
        roomNumber: rm.roomNumber,
        totalCharges: roundCurrency(chargeTotal),
        totalCredits: 0,
        totalPayments: roundCurrency(paidTotal),
        appliedDeposits: 0,
        balance: roundCurrency(Math.max(0, chargeTotal - paidTotal)),
        status: 'open',
        createdAt: now,
        updatedAt: now,
      });

      resSeq++;
      stySeq++;
      folSeq++;
    }

    // B. Today's Expected Arrivals & Upcoming Reservations (next 1-25 days)
    for (let i = 0; i < 45; i++) {
      const rm = operationalRooms[Math.floor(rand() * operationalRooms.length)];
      const rt = roomTypes.find((t) => t.id === rm.roomTypeId)!;
      const guest = guests[(resSeq * 11 + i) % guests.length];
      const rp = propRPs[i % propRPs.length];
      const checkInOffset = i < 8 ? 0 : Math.floor(rand() * 24 + 1);
      const nights = Math.floor(rand() * 3 + 1);
      const checkInDate = addISODays(today, checkInOffset);
      const checkOutDate = addISODays(checkInDate, nights);

      const assignRoom = !isBlockedOrScheduled(rm, checkInDate, checkOutDate);
      if (assignRoom) {
        reserveRoomWindow(rm.id, checkInDate, checkOutDate);
      }

      const rate = roundCurrency(rt.baseRate * (1 + rp.modifierPercent / 100));
      const subtotal = roundCurrency(rate * nights);
      const taxAmount = roundCurrency(subtotal * 0.12);
      const totalAmount = roundCurrency(subtotal + taxAmount);
      const status: ReservationStatus =
        i % 9 === 0 ? 'tentative' : assignRoom ? 'room_assigned' : 'confirmed';

      reservations.push({
        id: `res-${resSeq}`,
        referenceNumber: `RES-${year}-${String(resSeq).padStart(5, '0')}`,
        propertyId: prop.id,
        guestId: guest.id,
        guestName: guest.fullName,
        corporateAccountId: guest.corporateAccountId,
        roomTypeId: rt.id,
        assignedRoomId: assignRoom ? rm.id : undefined,
        ratePlanId: rp.id,
        checkInDate,
        checkOutDate,
        nights,
        expectedArrivalTime: i % 2 === 0 ? '14:00' : '16:30',
        adults: Math.min(rt.adultCapacity, 1 + (i % 2)),
        children: i % 5 === 0 ? 1 : 0,
        roomsCount: 1,
        bookingSource: BOOKING_SOURCES[(resSeq + i) % BOOKING_SOURCES.length],
        status,
        paymentGuaranteeStatus: i % 3 === 0 ? 'guaranteed_demo' : 'deposit_pending',
        depositAmount: i % 3 === 0 ? roundCurrency(totalAmount * 0.25) : 0,
        taxRate: 12,
        subtotalAmount: subtotal,
        taxAmount,
        totalAmount,
        nightlyRates: Array.from({ length: nights }).map((_, idx) => ({
          date: addISODays(checkInDate, idx),
          baseRate: rt.baseRate,
          seasonalAdjustment: roundCurrency(rate - rt.baseRate),
          effectiveRate: rate,
          ratePlanId: rp.id,
          ruleName: rp.name,
        })),
        createdAt: now,
        updatedAt: now,
      });
      resSeq++;
    }

    // C. Historical Completed Stays + Invoices + Payments (past 35 days)
    for (let i = 0; i < 60; i++) {
      const rm = operationalRooms[i % operationalRooms.length];
      const rt = roomTypes.find((t) => t.id === rm.roomTypeId)!;
      const guest = guests[(resSeq * 5 + i) % guests.length];
      const rp = propRPs[i % propRPs.length];
      const nights = Math.floor(rand() * 3 + 1);
      const checkOutOffset = -Math.floor(rand() * 30 + 1);
      const checkOutDate = addISODays(today, checkOutOffset);
      const checkInDate = addISODays(checkOutDate, -nights);
      if (isBlockedOrScheduled(rm, checkInDate, checkOutDate)) continue;
      reserveRoomWindow(rm.id, checkInDate, checkOutDate);

      const rate = roundCurrency(rt.baseRate * (1 + rp.modifierPercent / 100));
      const subtotal = roundCurrency(rate * nights);
      const taxAmount = roundCurrency(subtotal * 0.12);
      const totalAmount = roundCurrency(subtotal + taxAmount);

      const resId = `res-${resSeq}`;
      const styId = `sty-${stySeq}`;
      const folId = `fol-${folSeq}`;
      const invId = `inv-${invSeq}`;

      reservations.push({
        id: resId,
        referenceNumber: `RES-${year}-${String(resSeq).padStart(5, '0')}`,
        propertyId: prop.id,
        guestId: guest.id,
        guestName: guest.fullName,
        roomTypeId: rt.id,
        assignedRoomId: rm.id,
        ratePlanId: rp.id,
        checkInDate,
        checkOutDate,
        nights,
        expectedArrivalTime: '14:00',
        adults: 2,
        children: 0,
        roomsCount: 1,
        bookingSource: BOOKING_SOURCES[i % BOOKING_SOURCES.length],
        status: 'checked_out',
        paymentGuaranteeStatus: 'guaranteed_demo',
        depositAmount: 0,
        taxRate: 12,
        subtotalAmount: subtotal,
        taxAmount,
        totalAmount,
        nightlyRates: Array.from({ length: nights }).map((_, idx) => ({
          date: addISODays(checkInDate, idx),
          baseRate: rt.baseRate,
          seasonalAdjustment: roundCurrency(rate - rt.baseRate),
          effectiveRate: rate,
          ratePlanId: rp.id,
          ruleName: rp.name,
        })),
        createdAt: now,
        updatedAt: now,
      });

      stays.push({
        id: styId,
        referenceNumber: `STY-${year}-${String(stySeq).padStart(5, '0')}`,
        propertyId: prop.id,
        reservationId: resId,
        guestId: guest.id,
        guestName: guest.fullName,
        roomId: rm.id,
        roomNumber: rm.roomNumber,
        roomTypeId: rt.id,
        folioId: folId,
        checkInAt: `${checkInDate}T14:00:00.000Z`,
        checkInDate,
        expectedCheckOutDate: checkOutDate,
        actualCheckOutAt: `${checkOutDate}T10:45:00.000Z`,
        nights,
        adults: 2,
        children: 0,
        nightlyRate: rate,
        identityVerificationDemo: 'recorded_demo',
        status: 'checked_out',
        createdAt: now,
        updatedAt: now,
      });

      folioCharges.push({
        id: `fc-${folId}-all`,
        folioId: folId,
        propertyId: prop.id,
        chargeDate: checkOutDate,
        businessDate: checkOutDate,
        category: 'accommodation',
        sourceType: 'room_night',
        sourceId: `${styId}_summary`,
        description: `Accommodation (${nights} night${nights > 1 ? 's' : ''}) — Room ${rm.roomNumber}`,
        quantity: nights,
        unitAmount: rate,
        taxRate: 12,
        taxAmount,
        totalAmount,
        isCredit: false,
        recordedBy: 'Night Audit (Demo)',
        createdAt: now,
        updatedAt: now,
      });

      const isPaid = i % 10 !== 0;
      const paidAmt = isPaid ? totalAmount : roundCurrency(totalAmount * 0.5);
      folios.push({
        id: folId,
        referenceNumber: `FOL-${year}-${String(folSeq).padStart(5, '0')}`,
        propertyId: prop.id,
        folioType: 'guest',
        stayId: styId,
        reservationId: resId,
        guestId: guest.id,
        guestName: guest.fullName,
        roomNumber: rm.roomNumber,
        totalCharges: totalAmount,
        totalCredits: 0,
        totalPayments: paidAmt,
        appliedDeposits: 0,
        balance: roundCurrency(totalAmount - paidAmt),
        status: isPaid ? 'settled' : 'open',
        createdAt: now,
        updatedAt: now,
      });

      invoices.push({
        id: invId,
        referenceNumber: `INV-${year}-${String(invSeq).padStart(5, '0')}`,
        propertyId: prop.id,
        folioId: folId,
        reservationId: resId,
        guestId: guest.id,
        billedToName: guest.fullName,
        invoiceDate: checkOutDate,
        dueDate: checkOutDate,
        lines: [
          {
            description: `Room Stay — ${rt.name} (${nights} nights)`,
            category: 'accommodation',
            quantity: nights,
            unitPrice: rate,
            discount: 0,
            taxRate: 12,
            taxAmount,
            lineTotal: totalAmount,
          },
        ],
        subtotal,
        discountAmount: 0,
        taxAmount,
        totalAmount,
        paidAmount: paidAmt,
        outstandingAmount: roundCurrency(totalAmount - paidAmt),
        status: isPaid ? 'paid' : 'partially_paid',
        createdAt: now,
        updatedAt: now,
      });

      payments.push({
        id: `pay-${paySeq}`,
        referenceNumber: `RCT-${year}-${String(paySeq).padStart(5, '0')}`,
        propertyId: prop.id,
        folioId: folId,
        invoiceId: invId,
        reservationId: resId,
        guestId: guest.id,
        payerName: guest.fullName,
        paymentType: 'payment',
        method: i % 3 === 0 ? 'Card — Simulated' : i % 2 === 0 ? 'UPI — Simulated' : 'Cash — Demo',
        amount: paidAmt,
        paymentDate: checkOutDate,
        businessDate: checkOutDate,
        counterName: 'Front Desk Main',
        externalRef: `DEMO-PAY-${paySeq}`,
        receivedBy: 'Front Office (Demo)',
        allocated: true,
        createdAt: now,
        updatedAt: now,
      });

      resSeq++;
      stySeq++;
      folSeq++;
      invSeq++;
      paySeq++;
    }

    // D. Cancelled & No-show reservations for realistic analytics
    for (let i = 0; i < 12; i++) {
      const rt = roomTypes.filter((t) => t.propertyId === prop.id)[i % 8];
      const guest = guests[(resSeq + i * 3) % guests.length];
      const rp = propRPs[0];
      const checkInDate = addISODays(today, -(i * 2 + 1));
      const checkOutDate = addISODays(checkInDate, 2);
      const sub = rt.baseRate * 2;
      reservations.push({
        id: `res-${resSeq}`,
        referenceNumber: `RES-${year}-${String(resSeq).padStart(5, '0')}`,
        propertyId: prop.id,
        guestId: guest.id,
        guestName: guest.fullName,
        roomTypeId: rt.id,
        ratePlanId: rp.id,
        checkInDate,
        checkOutDate,
        nights: 2,
        expectedArrivalTime: '14:00',
        adults: 2,
        children: 0,
        roomsCount: 1,
        bookingSource: BOOKING_SOURCES[i % BOOKING_SOURCES.length],
        status: i % 4 === 0 ? 'no_show' : 'cancelled',
        paymentGuaranteeStatus: 'deposit_pending',
        depositAmount: 0,
        taxRate: 12,
        subtotalAmount: sub,
        taxAmount: roundCurrency(sub * 0.12),
        totalAmount: roundCurrency(sub * 1.12),
        nightlyRates: [],
        cancellationReason: i % 4 === 0 ? 'Guest did not arrive on expected date (demo).' : 'Schedule change requested by guest (demo).',
        createdAt: now,
        updatedAt: now,
      });
      resSeq++;
    }
  }

  // 9. Group Bookings (18)
  const groupCategories: GroupBooking['category'][] = ['Corporate Group', 'Wedding Group', 'Tour Group', 'Conference Group', 'Family Gathering', 'Educational Group'];
  const groupBookings: GroupBooking[] = Array.from({ length: 18 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const rt = roomTypes.find((t) => t.propertyId === prop.id && t.code === 'DLX')!;
    const blocked = 6 + (idx % 8);
    const assigned = Math.min(blocked, idx % 3 === 0 ? blocked : Math.floor(blocked * 0.6));
    const arr = addISODays(today, idx * 3 - 6);
    const dep = addISODays(arr, 2 + (idx % 3));
    const nights = 2 + (idx % 3);
    const est = blocked * rt.baseRate * 0.9 * nights;
    return {
      id: `grp-${idx + 1}`,
      referenceNumber: `GRP-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      groupName: `${groupCategories[idx % groupCategories.length]} — Batch ${idx + 1}`,
      category: groupCategories[idx % groupCategories.length],
      organizerName: `${FIRST_NAMES[idx % FIRST_NAMES.length]} ${LAST_NAMES[idx % LAST_NAMES.length]}`,
      organizerPhone: `+91 90003-${String(40000 + idx).slice(-5)}`,
      organizerEmail: `group${idx + 1}@example.com`,
      corporateAccountId: idx % 2 === 0 ? corporateAccounts[idx % corporateAccounts.length].id : undefined,
      checkInDate: arr,
      checkOutDate: dep,
      releaseDate: addISODays(arr, -3),
      allocations: [{ roomTypeId: rt.id, roomsBlocked: blocked, groupRate: roundCurrency(rt.baseRate * 0.9) }],
      totalRoomsBlocked: blocked,
      totalRoomsAssigned: assigned,
      totalGuests: blocked * 2,
      depositRequired: roundCurrency(est * 0.3),
      depositPaid: idx % 3 === 0 ? roundCurrency(est * 0.3) : 0,
      estimatedAmount: roundCurrency(est),
      billingArrangement: idx % 2 === 0 ? 'master_folio' : 'split',
      status: idx < 3 ? 'in_house' : idx % 3 === 0 ? 'fully_assigned' : idx % 2 === 0 ? 'confirmed' : 'rooming_list_pending',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 10. Waitlist Entries (10)
  const waitlist: WaitlistEntry[] = Array.from({ length: 10 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const rt = roomTypes.find((t) => t.propertyId === prop.id && t.code === 'LUX')!;
    const guest = guests[(idx * 13) % guests.length];
    return {
      id: `wlt-${idx + 1}`,
      referenceNumber: `WLT-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      guestId: guest.id,
      guestName: guest.fullName,
      roomTypeId: rt.id,
      checkInDate: addISODays(today, idx + 2),
      checkOutDate: addISODays(today, idx + 4),
      adults: 2,
      children: idx % 2,
      priority: idx % 3 === 0 ? 'high' : 'medium',
      status: idx < 2 ? 'notified' : 'waiting',
      notes: 'Requested early check-in if available.',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 11. Housekeeping Tasks, Linen, Laundry, Lost & Found
  const hkCategories: HousekeepingTask['category'][] = ['Departure Turnover', 'Stayover Service', 'Room Preparation', 'General Cleaning', 'Inspection Request'];
  const hkStatuses: HousekeepingTask['status'][] = ['pending', 'assigned', 'in_progress', 'inspection_pending', 'completed'];
  const housekeepingTasks: HousekeepingTask[] = [];
  let hkSeq = 1;
  for (const prop of properties) {
    const hkStaff = employees.filter((e) => e.propertyId === prop.id && e.department === 'Housekeeping');
    const propRooms = rooms.filter((r) => r.propertyId === prop.id).slice(0, 28);
    for (let i = 0; i < propRooms.length; i++) {
      const rm = propRooms[i];
      const staff = hkStaff[i % hkStaff.length];
      const status =
        rm.housekeepingStatus === 'dirty'
          ? 'pending'
          : rm.housekeepingStatus === 'cleaning_in_progress'
            ? 'in_progress'
            : rm.housekeepingStatus === 'inspection_pending'
              ? 'inspection_pending'
              : hkStatuses[i % hkStatuses.length];
      housekeepingTasks.push({
        id: `hk-${hkSeq}`,
        referenceNumber: `HK-${year}-${String(hkSeq).padStart(5, '0')}`,
        propertyId: prop.id,
        roomId: rm.id,
        roomNumber: rm.roomNumber,
        floorNumber: rm.floorNumber,
        category: hkCategories[i % hkCategories.length],
        priority: i % 5 === 0 ? 'high' : i % 7 === 0 ? 'urgent' : 'normal',
        assignedEmployeeId: status === 'pending' ? undefined : staff?.id,
        assignedEmployeeName: status === 'pending' ? undefined : staff?.fullName,
        scheduledDate: today,
        dueTime: `${String(11 + (i % 7)).padStart(2, '0')}:30`,
        checklist: ['Strip & change linen', 'Bathroom sanitization', 'Restock amenities', 'Floor vacuum & mop'],
        status,
        createdAt: now,
        updatedAt: now,
      });
      hkSeq++;
    }
  }

  const linenItems: LinenItem[] = [];
  const linenCats: LinenItem['category'][] = ['Bed Sheets', 'Pillow Covers', 'Bath Towels', 'Hand Towels', 'Bath Mats', 'Duvet Covers', 'Restaurant Linen'];
  for (const prop of properties) {
    linenCats.forEach((cat, idx) => {
      const total = 180 + idx * 40;
      const inUse = Math.floor(total * 0.4);
      const inLnd = Math.floor(total * 0.15);
      linenItems.push({
        id: `lin-${prop.id}-${idx}`,
        propertyId: prop.id,
        category: cat,
        name: `Premium ${cat}`,
        totalStock: total,
        cleanStock: total - inUse - inLnd - 2,
        inUseCount: inUse,
        inLaundryCount: inLnd,
        damagedCount: 2,
        createdAt: now,
        updatedAt: now,
      });
    });
  }

  const laundryRecords: LaundryRecord[] = Array.from({ length: 18 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    return {
      id: `lnd-${idx + 1}`,
      referenceNumber: `LND-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      sourceType: idx % 3 === 0 ? 'guest_paid' : 'room',
      sourceRef: `Room ${101 + (idx % 12)}`,
      category: linenCats[idx % linenCats.length],
      quantity: 4 + (idx % 15),
      chargeAmount: idx % 3 === 0 ? 350 + idx * 40 : 0,
      folioPosted: false,
      assignedTo: 'In-house Laundry Team',
      receivedDate: addISODays(today, -(idx % 4)),
      expectedReturnDate: addISODays(today, idx % 2),
      status: idx < 4 ? 'in_processing' : idx < 8 ? 'collected' : 'completed',
      createdAt: now,
      updatedAt: now,
    };
  });

  const lostFound: LostFoundRecord[] = [
    { id: 'lf-1', referenceNumber: `LF-${year}-00001`, propertyId: 'prop-poeage-erode', description: 'Black leather spectacle case', category: 'Personal Accessory', foundLocation: 'Room 204', roomNumber: '204', foundDate: addISODays(today, -2), recordedBy: 'Housekeeping Supervisor', storageLocation: 'Front Office Locker A2', status: 'in_storage', createdAt: now, updatedAt: now },
    { id: 'lf-2', referenceNumber: `LF-${year}-00002`, propertyId: 'prop-poeage-erode', description: 'USB-C Laptop Charger (White)', category: 'Electronics', foundLocation: 'Conference Hall', foundDate: addISODays(today, -5), recordedBy: 'Banquet Attendant', storageLocation: 'Front Office Locker B1', status: 'claim_recorded', claimedBy: 'Demo Guest Enquiry', createdAt: now, updatedAt: now },
    { id: 'lf-3', referenceNumber: `LF-${year}-00003`, propertyId: 'prop-poeage-cbe', description: 'Navy silk shawl', category: 'Clothing', foundLocation: 'Spice Garden Table 4', foundDate: addISODays(today, -1), recordedBy: 'Restaurant Steward', storageLocation: 'HK Store Cabinet 3', status: 'recorded', createdAt: now, updatedAt: now },
    { id: 'lf-4', referenceNumber: `LF-${year}-00004`, propertyId: 'prop-poeage-ooty', description: 'Stainless steel water flask', category: 'Personal Item', foundLocation: 'Garden Lawn', foundDate: addISODays(today, -3), recordedBy: 'Grounds Staff', storageLocation: 'Reception Drawer C', status: 'returned', returnedAt: addISODays(today, -1), createdAt: now, updatedAt: now },
  ];

  // 12. Maintenance Tickets & Equipment
  const mntCats: MaintenanceTicket['category'][] = ['Electrical', 'Plumbing', 'Air Conditioning', 'Furniture', 'Internet', 'Lighting', 'Room Fixtures'];
  const maintenanceTickets: MaintenanceTicket[] = Array.from({ length: 30 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const rm = rooms.filter((r) => r.propertyId === prop.id)[idx % 20];
    const tech = employees.find((e) => e.propertyId === prop.id && e.department === 'Maintenance');
    return {
      id: `mnt-${idx + 1}`,
      referenceNumber: `MNT-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      roomId: rm?.id,
      roomNumber: rm?.roomNumber,
      title: `${mntCats[idx % mntCats.length]} check in Room ${rm?.roomNumber}`,
      category: mntCats[idx % mntCats.length],
      description: `Scheduled inspection and repair for ${mntCats[idx % mntCats.length].toLowerCase()} unit.`,
      priority: idx % 6 === 0 ? 'critical' : idx % 3 === 0 ? 'high' : 'medium',
      assignedEmployeeId: tech?.id,
      assignedEmployeeName: tech?.fullName,
      requestedDate: addISODays(today, -(idx % 10)),
      estimatedCompletion: addISODays(today, (idx % 3) + 1),
      estimatedCost: 450 + (idx % 6) * 650,
      createBlock: idx < 4,
      status: idx < 6 ? 'open' : idx < 12 ? 'in_progress' : idx < 16 ? 'assigned' : 'completed',
      createdAt: now,
      updatedAt: now,
    };
  });

  const equipment: Equipment[] = properties.flatMap((prop, pIdx) => [
    { id: `eq-${pIdx}-1`, propertyId: prop.id, code: 'EQ-CHILL-01', name: 'Central HVAC Chiller Plant', category: 'HVAC', location: 'Rooftop Plant Room', purchaseDate: '2023-04-12', lastServiceDate: addISODays(today, -45), nextServiceDate: addISODays(today, 45), status: 'operational', createdAt: now, updatedAt: now },
    { id: `eq-${pIdx}-2`, propertyId: prop.id, code: 'EQ-GEN-01', name: '125 kVA Standby DG Set', category: 'Power Backup', location: 'Basement Yard', purchaseDate: '2022-08-20', lastServiceDate: addISODays(today, -20), nextServiceDate: addISODays(today, 10), status: 'maintenance_due', createdAt: now, updatedAt: now },
    { id: `eq-${pIdx}-3`, propertyId: prop.id, code: 'EQ-LIFT-01', name: 'Guest Passenger Elevator A', category: 'Vertical Transport', location: 'Main Lobby', purchaseDate: '2023-01-15', lastServiceDate: addISODays(today, -15), nextServiceDate: addISODays(today, 75), status: 'operational', createdAt: now, updatedAt: now },
    { id: `eq-${pIdx}-4`, propertyId: prop.id, code: 'EQ-BOIL-01', name: 'Solar Water Heater Bank', category: 'Plumbing', location: 'Terrace Block', purchaseDate: '2023-06-01', lastServiceDate: addISODays(today, -60), nextServiceDate: addISODays(today, 30), status: 'operational', createdAt: now, updatedAt: now },
  ]);

  // 13. Menu Items, Restaurant Tables, Orders, Room Service
  const menuItems: MenuItem[] = [];
  for (const prop of properties) {
    MENU_TEMPLATES.forEach((m, idx) => {
      menuItems.push({
        id: `mnu-${prop.id}-${idx + 1}`,
        propertyId: prop.id,
        code: `MNU-${String(idx + 1).padStart(3, '0')}`,
        name: m.name,
        category: m.cat,
        description: `Freshly prepared ${m.name.toLowerCase()} served at ${m.outlet}.`,
        price: m.price,
        taxRate: 5,
        outlet: m.outlet,
        dietaryLabel: m.diet,
        available: idx % 19 !== 0,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
    });
  }

  const restaurantTables: RestaurantTable[] = [];
  for (const prop of properties) {
    for (let t = 1; t <= 12; t++) {
      restaurantTables.push({
        id: `tbl-${prop.id}-${t}`,
        propertyId: prop.id,
        tableNumber: `T${String(t).padStart(2, '0')}`,
        outlet: t <= 8 ? 'Spice Garden' : 'Café Veranda',
        capacity: t % 3 === 0 ? 6 : t % 2 === 0 ? 4 : 2,
        section: t <= 6 ? 'Indoor Hall' : t <= 8 ? 'Family Section' : 'Terrace View',
        status: t === 2 || t === 5 ? 'occupied' : t === 4 ? 'reserved' : t === 9 ? 'billing_pending' : 'available',
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  const restaurantOrders: RestaurantOrder[] = Array.from({ length: 45 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const m1 = menuItems.find((m) => m.propertyId === prop.id && m.code === 'MNU-016')!;
    const m2 = menuItems.find((m) => m.propertyId === prop.id && m.code === 'MNU-032')!;
    const sub = m1.price + m2.price * 2;
    const tax = roundCurrency(sub * 0.05);
    return {
      id: `pos-${idx + 1}`,
      referenceNumber: `POS-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      outlet: 'Spice Garden',
      orderType: idx % 4 === 0 ? 'room_charge' : 'dine_in',
      tableNumber: `T${String((idx % 8) + 1).padStart(2, '0')}`,
      items: [
        { menuItemId: m1.id, name: m1.name, quantity: 1, unitPrice: m1.price, taxRate: 5 },
        { menuItemId: m2.id, name: m2.name, quantity: 2, unitPrice: m2.price, taxRate: 5 },
      ],
      subtotal: sub,
      discountAmount: 0,
      taxAmount: tax,
      totalAmount: roundCurrency(sub + tax),
      paymentMode: idx % 4 === 0 ? 'room_folio' : idx % 2 === 0 ? 'upi_simulated' : 'cash_demo',
      folioPosted: idx % 4 === 0,
      businessDate: addISODays(today, -(idx % 12)),
      status: idx < 3 ? 'open' : 'billed',
      createdAt: now,
      updatedAt: now,
    };
  });

  const activeStaysList = stays.filter((s) => s.status === 'active');
  const roomServiceOrders: RoomServiceOrder[] = activeStaysList.slice(0, 12).map((s, idx) => {
    const m = menuItems.find((item) => item.propertyId === s.propertyId)!;
    const sub = m.price * 2;
    const tax = roundCurrency(sub * 0.05);
    return {
      id: `rs-${idx + 1}`,
      referenceNumber: `RS-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: s.propertyId,
      stayId: s.id,
      roomNumber: s.roomNumber,
      guestName: s.guestName,
      folioId: s.folioId,
      items: [{ menuItemId: m.id, name: m.name, quantity: 2, unitPrice: m.price, taxRate: 5 }],
      subtotal: sub,
      taxAmount: tax,
      totalAmount: roundCurrency(sub + tax),
      requestedTime: '19:30',
      folioPosted: false,
      status: idx < 4 ? 'received' : idx < 7 ? 'assigned' : 'completed',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 14. Guest Requests, Amenities, Events
  const reqCats: GuestRequest['category'][] = [
    'Extra Towels', 'Additional Pillow', 'Extra Bed', 'Room Cleaning', 'Luggage Assistance',
    'Wake-up Request', 'Maintenance Request', 'Taxi Arrangement — Demo', 'Airport Transfer — Demo',
  ];
  const guestRequests: GuestRequest[] = activeStaysList.slice(0, 20).map((s, idx) => ({
    id: `req-${idx + 1}`,
    referenceNumber: `REQ-${year}-${String(idx + 1).padStart(5, '0')}`,
    propertyId: s.propertyId,
    stayId: s.id,
    guestName: s.guestName,
    roomNumber: s.roomNumber,
    category: reqCats[idx % reqCats.length],
    description: `Guest requested ${reqCats[idx % reqCats.length].toLowerCase()} for Room ${s.roomNumber}.`,
    department: reqCats[idx % reqCats.length].includes('Maintenance') ? 'Maintenance' : reqCats[idx % reqCats.length].includes('Taxi') || reqCats[idx % reqCats.length].includes('Airport') ? 'Guest Services' : 'Housekeeping',
    requestedAt: now,
    dueTime: `${String(12 + (idx % 8)).padStart(2, '0')}:00`,
    chargeAmount: reqCats[idx % reqCats.length] === 'Extra Bed' ? 1200 : reqCats[idx % reqCats.length].includes('Airport') ? 1800 : 0,
    folioPosted: false,
    status: idx < 6 ? 'open' : idx < 12 ? 'in_progress' : 'completed',
    createdAt: now,
    updatedAt: now,
  }));

  const amenities: Amenity[] = properties.flatMap((prop, pIdx) => [
    { id: `amn-${pIdx}-1`, propertyId: prop.id, code: 'SPA-01', name: 'Spa Appointment — Demo', category: 'Wellness', durationMinutes: 60, capacity: 2, price: 2500, complimentary: false, status: 'active', createdAt: now, updatedAt: now },
    { id: `amn-${pIdx}-2`, propertyId: prop.id, code: 'POOL-01', name: 'Swimming Pool Slot', category: 'Recreation', durationMinutes: 60, capacity: 12, price: 0, complimentary: true, status: 'active', createdAt: now, updatedAt: now },
    { id: `amn-${pIdx}-3`, propertyId: prop.id, code: 'GYM-01', name: 'Fitness Centre Access', category: 'Wellness', durationMinutes: 60, capacity: 10, price: 0, complimentary: true, status: 'active', createdAt: now, updatedAt: now },
    { id: `amn-${pIdx}-4`, propertyId: prop.id, code: 'AIR-PU', name: 'Airport Pickup — Demo', category: 'Transport', durationMinutes: 90, capacity: 4, price: 1800, complimentary: false, status: 'active', createdAt: now, updatedAt: now },
    { id: `amn-${pIdx}-5`, propertyId: prop.id, code: 'AIR-DR', name: 'Airport Drop — Demo', category: 'Transport', durationMinutes: 90, capacity: 4, price: 1800, complimentary: false, status: 'active', createdAt: now, updatedAt: now },
    { id: `amn-${pIdx}-6`, propertyId: prop.id, code: 'BIZ-01', name: 'Business Centre Boardroom', category: 'Business', durationMinutes: 120, capacity: 8, price: 1500, complimentary: false, status: 'active', createdAt: now, updatedAt: now },
  ]);

  const amenityBookings: AmenityBooking[] = activeStaysList.slice(0, 12).map((s, idx) => {
    const amn = amenities.find((a) => a.propertyId === s.propertyId && idx % amenities.length >= 0)!;
    return {
      id: `ab-${idx + 1}`,
      referenceNumber: `AMN-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: s.propertyId,
      amenityId: amn.id,
      amenityName: amn.name,
      stayId: s.id,
      guestName: s.guestName,
      roomNumber: s.roomNumber,
      bookingDate: addISODays(today, idx % 3),
      startTime: `${String(9 + (idx % 9)).padStart(2, '0')}:00`,
      participants: 1 + (idx % 2),
      amount: amn.complimentary ? 0 : amn.price,
      folioPosted: false,
      status: idx < 5 ? 'confirmed' : 'completed',
      createdAt: now,
      updatedAt: now,
    };
  });

  const eventVenues: EventVenue[] = properties.flatMap((prop, pIdx) => [
    { id: `ven-${pIdx}-1`, propertyId: prop.id, name: 'Grand Lotus Ballroom', capacity: 350, setupCategory: 'Banquet / Theatre', hourlyRate: 12000, dailyRate: 85000, amenities: ['Stage', 'AV System', 'AC', 'Green Room'], status: 'available', createdAt: now, updatedAt: now },
    { id: `ven-${pIdx}-2`, propertyId: prop.id, name: 'Emerald Boardroom', capacity: 40, setupCategory: 'Conference U-Shape', hourlyRate: 3500, dailyRate: 24000, amenities: ['Projector', 'Wi-Fi', 'Video Conf', 'Tea Service'], status: 'available', createdAt: now, updatedAt: now },
    { id: `ven-${pIdx}-3`, propertyId: prop.id, name: 'Courtyard Lawn', capacity: 200, setupCategory: 'Outdoor Reception', hourlyRate: 9000, dailyRate: 62000, amenities: ['Lawn Lighting', 'Gazebo', 'Catering Bay'], status: 'available', createdAt: now, updatedAt: now },
  ]);

  const evtCats: EventBooking['category'][] = ['Wedding', 'Conference', 'Corporate Meeting', 'Birthday', 'Reception', 'Training Programme'];
  const eventBookings: EventBooking[] = Array.from({ length: 18 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const ven = eventVenues.filter((v) => v.propertyId === prop.id)[idx % 3];
    const venueCharge = ven.dailyRate;
    const catering = 450 * (40 + (idx % 5) * 20);
    const services = 12000;
    const tax = roundCurrency((venueCharge + catering + services) * 0.12);
    const total = roundCurrency(venueCharge + catering + services + tax);
    return {
      id: `evt-${idx + 1}`,
      referenceNumber: `EVT-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      eventName: `${evtCats[idx % evtCats.length]} — Event ${idx + 1}`,
      category: evtCats[idx % evtCats.length],
      organizerName: `${FIRST_NAMES[idx % FIRST_NAMES.length]} ${LAST_NAMES[idx % LAST_NAMES.length]}`,
      corporateAccountId: idx % 2 === 0 ? corporateAccounts[idx % corporateAccounts.length].id : undefined,
      venueId: ven.id,
      venueName: ven.name,
      eventDate: addISODays(today, idx * 2 - 4),
      startTime: '10:00',
      endTime: '17:00',
      expectedAttendees: Math.min(ven.capacity, 35 + (idx % 5) * 25),
      seatingArrangement: 'Round Table Banquet',
      foodPackage: 'Premium Veg & Non-Veg Buffet',
      venueCharge,
      cateringCharge: catering,
      servicesCharge: services,
      taxAmount: tax,
      totalAmount: total,
      depositAmount: roundCurrency(total * 0.3),
      paidAmount: idx < 6 ? roundCurrency(total * 0.3) : 0,
      status: idx < 3 ? 'completed' : idx < 10 ? 'confirmed' : 'tentative',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 15. Cashier Sessions & Historical Night Audits
  const cashierSessions: CashierSession[] = properties.map((prop, idx) => ({
    id: `csh-${idx + 1}`,
    referenceNumber: `CSH-${year}-${String(idx + 1).padStart(5, '0')}`,
    propertyId: prop.id,
    counterName: 'Front Desk Main',
    cashierName: 'Priya Dharshini (Demo)',
    businessDate: today,
    openedAt: `${today}T08:00:00.000Z`,
    openingCash: 15000,
    cashReceipts: 24500 + idx * 4200,
    cashRefunds: 1200,
    cashExpenses: 850,
    expectedClosingCash: 15000 + 24500 + idx * 4200 - 1200 - 850,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  }));

  const nightAudits: NightAuditRecord[] = properties.flatMap((prop, pIdx) =>
    [1, 2, 3].map((daysAgo) => {
      const bDate = addISODays(today, -daysAgo);
      return {
        id: `na-${pIdx}-${daysAgo}`,
        referenceNumber: `NA-${year}-${String(pIdx * 3 + daysAgo).padStart(5, '0')}`,
        propertyId: prop.id,
        businessDate: bDate,
        nextBusinessDate: addISODays(bDate, 1),
        executedAt: `${bDate}T23:50:00.000Z`,
        executedBy: 'Night Auditor (Demo)',
        activeStaysCount: 18 + daysAgo * 2,
        chargesPostedCount: 18 + daysAgo * 2,
        roomRevenuePosted: 78500 + daysAgo * 6400,
        openCashierCount: 0,
        unprocessedArrivalsCount: 0,
        pendingDeparturesCount: 1,
        exceptions: ['1 late departure held overnight with approval.'],
        status: 'completed' as const,
        createdAt: now,
        updatedAt: now,
      };
    })
  );

  // 16. Inventory, Suppliers, Purchase Orders, Expenses
  const suppliers: Supplier[] = [
    { id: 'sup-1', code: 'SUP-001', companyName: 'Nilgiri Fresh Produce', category: 'Restaurant Ingredients', contactPerson: 'Raghavan M', phone: '+91 90004-00001', email: 'sup1@example.com', city: 'Coimbatore', paymentTermsDays: 15, status: 'active', createdAt: now, updatedAt: now },
    { id: 'sup-2', code: 'SUP-002', companyName: 'PureCare Hospitality Supplies', category: 'Guest Toiletries', contactPerson: 'Meera S', phone: '+91 90004-00002', email: 'sup2@example.com', city: 'Erode', paymentTermsDays: 30, status: 'active', createdAt: now, updatedAt: now },
    { id: 'sup-3', code: 'SUP-003', companyName: 'Kaveri Linen & Textiles', category: 'Linen', contactPerson: 'Prakash K', phone: '+91 90004-00003', email: 'sup3@example.com', city: 'Tiruppur', paymentTermsDays: 45, status: 'active', createdAt: now, updatedAt: now },
    { id: 'sup-4', code: 'SUP-004', companyName: 'SparkleClean Chemicals', category: 'Housekeeping Supplies', contactPerson: 'Bala R', phone: '+91 90004-00004', email: 'sup4@example.com', city: 'Chennai', paymentTermsDays: 30, status: 'active', createdAt: now, updatedAt: now },
    { id: 'sup-5', code: 'SUP-005', companyName: 'Apex MEP Hardware', category: 'Maintenance Materials', contactPerson: 'Karthik V', phone: '+91 90004-00005', email: 'sup5@example.com', city: 'Coimbatore', paymentTermsDays: 30, status: 'active', createdAt: now, updatedAt: now },
  ];

  const invTemplates: Array<{ name: string; cat: InventoryItem['category']; unit: string; cost: number; qty: number; reorder: number }> = [
    { name: 'Herbal Bath Soap (35g)', cat: 'Guest Toiletries', unit: 'pcs', cost: 18, qty: 420, reorder: 150 },
    { name: 'Conditioning Shampoo (40ml)', cat: 'Guest Toiletries', unit: 'btl', cost: 26, qty: 110, reorder: 120 },
    { name: 'Dental Kit Disposable', cat: 'Guest Toiletries', unit: 'set', cost: 22, qty: 300, reorder: 100 },
    { name: 'Floor Disinfectant Liquid', cat: 'Housekeeping Supplies', unit: 'ltr', cost: 165, qty: 45, reorder: 20 },
    { name: 'Glass Cleaner Spray', cat: 'Housekeeping Supplies', unit: 'btl', cost: 110, qty: 14, reorder: 18 },
    { name: 'Microfiber Dusting Cloths', cat: 'Housekeeping Supplies', unit: 'pcs', cost: 45, qty: 80, reorder: 30 },
    { name: 'Ponni Raw Rice (25kg)', cat: 'Restaurant Ingredients', unit: 'bag', cost: 1450, qty: 16, reorder: 6 },
    { name: 'Filter Coffee Powder (Kumbakonam)', cat: 'Beverages', unit: 'kg', cost: 520, qty: 24, reorder: 10 },
    { name: 'Refined Sunflower Oil', cat: 'Restaurant Ingredients', unit: 'ltr', cost: 155, qty: 65, reorder: 25 },
    { name: 'Packaged Drinking Water (1L)', cat: 'Beverages', unit: 'btl', cost: 12, qty: 480, reorder: 200 },
    { name: 'LED Bulb 12W Warm White', cat: 'Maintenance Materials', unit: 'pcs', cost: 140, qty: 38, reorder: 15 },
    { name: 'A4 Copier Paper Ream', cat: 'Office Supplies', unit: 'ream', cost: 280, qty: 18, reorder: 8 },
  ];
  const inventoryItems: InventoryItem[] = [];
  const stockMovements: StockMovement[] = [];
  let invItemIdx = 1;
  for (const prop of properties) {
    for (const tpl of invTemplates) {
      const id = `itm-${invItemIdx}`;
      inventoryItems.push({
        id,
        propertyId: prop.id,
        code: `ITM-${String(invItemIdx).padStart(4, '0')}`,
        name: tpl.name,
        category: tpl.cat,
        unit: tpl.unit,
        location: tpl.cat === 'Restaurant Ingredients' || tpl.cat === 'Beverages' ? 'Kitchen Store' : 'Main HK Store',
        quantity: tpl.qty,
        reorderLevel: tpl.reorder,
        unitCost: tpl.cost,
        supplierId: suppliers[invItemIdx % suppliers.length].id,
        expiryDate: tpl.cat === 'Restaurant Ingredients' ? addISODays(today, 90) : undefined,
        status: tpl.qty <= 0 ? 'out_of_stock' : tpl.qty <= tpl.reorder ? 'low_stock' : 'in_stock',
        createdAt: now,
        updatedAt: now,
      });
      stockMovements.push({
        id: `sm-${invItemIdx}`,
        propertyId: prop.id,
        itemId: id,
        itemName: tpl.name,
        movementType: 'receipt',
        quantityDelta: tpl.qty,
        previousQty: 0,
        newQty: tpl.qty,
        reference: 'OPENING-BALANCE',
        department: 'Central Store',
        reason: 'Initial demonstration stock balance',
        actor: 'Store Manager (Demo)',
        createdAt: now,
        updatedAt: now,
      });
      invItemIdx++;
    }
  }

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 12 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const sup = suppliers[idx % suppliers.length];
    const itm = inventoryItems.find((i) => i.propertyId === prop.id)!;
    const qty = 50 + idx * 10;
    const sub = qty * itm.unitCost;
    const tax = roundCurrency(sub * 0.12);
    return {
      id: `po-${idx + 1}`,
      referenceNumber: `PO-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      supplierId: sup.id,
      supplierName: sup.companyName,
      storeLocation: 'Main Store',
      orderDate: addISODays(today, -(idx * 2)),
      expectedDeliveryDate: addISODays(today, 4 - (idx % 3)),
      lines: [
        {
          itemId: itm.id,
          itemName: itm.name,
          orderedQty: qty,
          receivedQty: idx < 4 ? qty : 0,
          unitCost: itm.unitCost,
          taxRate: 12,
          lineTotal: roundCurrency(sub + tax),
        },
      ],
      subtotal: sub,
      taxAmount: tax,
      totalAmount: roundCurrency(sub + tax),
      status: idx < 4 ? 'received' : idx < 8 ? 'approved' : 'submitted',
      createdAt: now,
      updatedAt: now,
    };
  });

  const expCats: Expense['category'][] = ['Electricity', 'Water', 'Food Purchases', 'Maintenance', 'Housekeeping', 'Linen and Laundry', 'Marketing', 'Administrative Expenses'];
  const expenses: Expense[] = Array.from({ length: 24 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const amt = 3500 + (idx % 6) * 4200;
    return {
      id: `exp-${idx + 1}`,
      referenceNumber: `EXP-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      category: expCats[idx % expCats.length],
      department: idx % 2 === 0 ? 'Operations' : 'Administration',
      description: `Monthly ${expCats[idx % expCats.length].toLowerCase()} record (${prop.code})`,
      expenseDate: addISODays(today, -(idx * 2)),
      amount: amt,
      payee: `Demo Vendor ${idx + 1}`,
      paymentMethod: 'Bank Transfer — Simulated',
      approvalStatus: idx < 5 ? 'pending_approval' : 'approved',
      paymentStatus: idx < 7 ? 'unpaid' : 'paid',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 17. Attendance, Leave, Payroll
  const attendance: AttendanceRecord[] = [];
  const leaveRequests: LeaveRequest[] = [];
  const payroll: PayrollRecord[] = [];
  const currentPeriod = today.slice(0, 7);

  employees.slice(0, 30).forEach((emp, idx) => {
    attendance.push({
      id: `att-${emp.id}-${today}`,
      propertyId: emp.propertyId,
      employeeId: emp.id,
      employeeName: emp.fullName,
      date: today,
      shiftCategory: emp.shiftCategory,
      checkInTime: '08:55',
      checkOutTime: undefined,
      hoursWorked: 8,
      status: idx % 14 === 0 ? 'approved_leave' : idx % 11 === 0 ? 'weekly_off' : 'present',
      createdAt: now,
      updatedAt: now,
    });

    const gross = emp.basicSalary + emp.allowances;
    const deduct = Math.round(gross * 0.05);
    payroll.push({
      id: `payr-${emp.id}-${currentPeriod}`,
      referenceNumber: `PAY-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: emp.propertyId,
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      payPeriod: currentPeriod,
      basicSalary: emp.basicSalary,
      allowances: emp.allowances,
      unpaidLeaveDeduction: 0,
      otherDeductions: deduct,
      grossPay: gross,
      netPay: gross - deduct,
      status: idx < 10 ? 'draft' : idx < 20 ? 'approved' : 'paid',
      paidAt: idx >= 20 ? now : undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  employees.slice(0, 8).forEach((emp, idx) => {
    leaveRequests.push({
      id: `lv-${idx + 1}`,
      propertyId: emp.propertyId,
      employeeId: emp.id,
      employeeName: emp.fullName,
      leaveType: idx % 2 === 0 ? 'Casual Leave' : 'Sick Leave',
      startDate: addISODays(today, idx + 1),
      endDate: addISODays(today, idx + 2),
      halfDay: false,
      daysCount: 2,
      reason: 'Personal family commitment (demo request).',
      status: idx < 4 ? 'pending' : 'approved',
      createdAt: now,
      updatedAt: now,
    });
  });

  // 18. Guest Feedback
  const fbCats: GuestFeedback['category'][] = ['Room Comfort', 'Housekeeping', 'Restaurant', 'Staff Service', 'Check-in Experience', 'Overall Stay'];
  const guestFeedback: GuestFeedback[] = Array.from({ length: 24 }).map((_, idx) => {
    const prop = properties[idx % properties.length];
    const guest = guests[idx * 5];
    const rating = idx % 7 === 0 ? 3 : idx % 5 === 0 ? 4 : 5;
    return {
      id: `fdb-${idx + 1}`,
      referenceNumber: `FDB-${year}-${String(idx + 1).padStart(5, '0')}`,
      propertyId: prop.id,
      guestId: guest.id,
      guestName: guest.fullName,
      category: fbCats[idx % fbCats.length],
      rating,
      comment: rating >= 4
        ? 'Warm hospitality, spotless room, and delicious South Indian breakfast. Fictional demo review.'
        : 'Room AC took a while to cool; front office responded promptly. Fictional demo review.',
      status: rating >= 4 ? 'resolved' : idx % 2 === 0 ? 'open' : 'under_review',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 19. Notifications & Activity Logs
  const notifications: AppNotification[] = [
    { id: 'ntf-1', propertyId: 'prop-poeage-erode', dedupeKey: 'arr-today', category: 'arrivals', title: 'Expected Arrivals Today', message: '8 confirmed arrivals scheduled for check-in today. Ensure rooms are inspected.', severity: 'info', linkPath: '/arrivals', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-2', propertyId: 'prop-poeage-erode', dedupeKey: 'hk-pending', category: 'housekeeping', title: 'Rooms Pending Turnover', message: 'Several vacant dirty rooms require housekeeping attention before afternoon arrivals.', severity: 'warning', linkPath: '/housekeeping', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-3', propertyId: 'prop-poeage-erode', dedupeKey: 'inv-low', category: 'inventory', title: 'Low Stock Alert', message: 'Conditioning Shampoo and Glass Cleaner are below configured reorder thresholds.', severity: 'warning', linkPath: '/inventory', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-4', propertyId: 'prop-poeage-erode', dedupeKey: 'mnt-ooo', category: 'maintenance', title: 'Room 104 Out of Order', message: 'Split AC compressor replacement active through upcoming business date.', severity: 'danger', linkPath: '/maintenance', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-5', propertyId: 'prop-poeage-erode', dedupeKey: 'na-reminder', category: 'night_audit', title: 'End-of-Day Night Audit Ready', message: 'Open cashier sessions and unposted charges should be reviewed before advancing business date.', severity: 'info', linkPath: '/night-audit', read: false, dismissed: false, createdAt: now, updatedAt: now },
  ];

  const activityLogs: ActivityLog[] = [
    { id: 'act-1', propertyId: 'prop-poeage-erode', businessDate: today, module: 'System', action: 'Initialize Demo Database', reference: 'SEED-V1', demoUser: 'Poeage Hotel PMS', description: 'Populated 3 fictional properties, 116 rooms, 260 guests, reservations, stays, folios, and analytics.', linkPath: '/dashboard', createdAt: now, updatedAt: now },
    { id: 'act-2', propertyId: 'prop-poeage-erode', businessDate: today, module: 'Night Audit', action: 'Previous Date Closed', reference: `NA-${year}-00001`, demoUser: 'Night Auditor (Demo)', description: 'Completed automated nightly room charge posting and business date rollover.', linkPath: '/night-audit', createdAt: now, updatedAt: now },
    { id: 'act-3', propertyId: 'prop-poeage-erode', businessDate: today, module: 'Front Office', action: 'Cashier Shift Opened', reference: `CSH-${year}-00001`, demoUser: 'Priya Dharshini (Demo)', description: 'Opened Front Desk Main counter with ₹15,000 opening float.', linkPath: '/cashier', createdAt: now, updatedAt: now },
  ];

  const referenceCounters: ReferenceCounter[] = [
    { key: 'GST', prefix: 'GST', nextValue: guests.length + 1 },
    { key: 'EMP', prefix: 'EMP', nextValue: employees.length + 1 },
    { key: `RES-${year}`, prefix: 'RES', year, nextValue: resSeq + 1 },
    { key: `GRP-${year}`, prefix: 'GRP', year, nextValue: groupBookings.length + 1 },
    { key: `WLT-${year}`, prefix: 'WLT', year, nextValue: waitlist.length + 1 },
    { key: `STY-${year}`, prefix: 'STY', year, nextValue: stySeq + 1 },
    { key: `FOL-${year}`, prefix: 'FOL', year, nextValue: folSeq + 1 },
    { key: `INV-${year}`, prefix: 'INV', year, nextValue: invSeq + 1 },
    { key: `RCT-${year}`, prefix: 'RCT', year, nextValue: paySeq + 1 },
    { key: `DEP-${year}`, prefix: 'DEP', year, nextValue: paySeq + 1 },
    { key: `POS-${year}`, prefix: 'POS', year, nextValue: restaurantOrders.length + 1 },
    { key: `RS-${year}`, prefix: 'RS', year, nextValue: roomServiceOrders.length + 1 },
    { key: `HK-${year}`, prefix: 'HK', year, nextValue: hkSeq + 1 },
    { key: `LND-${year}`, prefix: 'LND', year, nextValue: laundryRecords.length + 1 },
    { key: `LF-${year}`, prefix: 'LF', year, nextValue: lostFound.length + 1 },
    { key: `MNT-${year}`, prefix: 'MNT', year, nextValue: maintenanceTickets.length + 1 },
    { key: `BLK-${year}`, prefix: 'BLK', year, nextValue: blkSeq + 1 },
    { key: `REQ-${year}`, prefix: 'REQ', year, nextValue: guestRequests.length + 1 },
    { key: `AMN-${year}`, prefix: 'AMN', year, nextValue: amenityBookings.length + 1 },
    { key: `EVT-${year}`, prefix: 'EVT', year, nextValue: eventBookings.length + 1 },
    { key: `PO-${year}`, prefix: 'PO', year, nextValue: purchaseOrders.length + 1 },
    { key: `EXP-${year}`, prefix: 'EXP', year, nextValue: expenses.length + 1 },
    { key: `CSH-${year}`, prefix: 'CSH', year, nextValue: cashierSessions.length + 1 },
    { key: `NA-${year}`, prefix: 'NA', year, nextValue: nightAudits.length + 1 },
    { key: `PAY-${year}`, prefix: 'PAY', year, nextValue: payroll.length + 1 },
    { key: `FDB-${year}`, prefix: 'FDB', year, nextValue: guestFeedback.length + 1 },
  ];

  // Transactional bulk write
  await database.transaction('rw', database.tables, async () => {
    for (const t of database.tables) {
      await t.clear();
    }
    await database.settings.put(settings);
    await database.properties.bulkPut(properties);
    await database.buildings.bulkPut(buildings);
    await database.floors.bulkPut(floors);
    await database.roomTypes.bulkPut(roomTypes);
    await database.rooms.bulkPut(rooms);
    await database.roomBlocks.bulkPut(roomBlocks);
    await database.ratePlans.bulkPut(ratePlans);
    await database.seasonalRates.bulkPut(seasonalRates);
    await database.packages.bulkPut(packages);
    await database.corporateAccounts.bulkPut(corporateAccounts);
    await database.travelAgents.bulkPut(travelAgents);
    await database.guests.bulkPut(guests);
    await database.employees.bulkPut(employees);
    await database.reservations.bulkPut(reservations);
    await database.stays.bulkPut(stays);
    await database.folios.bulkPut(folios);
    await database.folioCharges.bulkPut(folioCharges);
    await database.invoices.bulkPut(invoices);
    await database.payments.bulkPut(payments);
    await database.groupBookings.bulkPut(groupBookings);
    await database.waitlist.bulkPut(waitlist);
    await database.housekeepingTasks.bulkPut(housekeepingTasks);
    await database.linenItems.bulkPut(linenItems);
    await database.laundryRecords.bulkPut(laundryRecords);
    await database.lostFound.bulkPut(lostFound);
    await database.maintenanceTickets.bulkPut(maintenanceTickets);
    await database.equipment.bulkPut(equipment);
    await database.menuItems.bulkPut(menuItems);
    await database.restaurantTables.bulkPut(restaurantTables);
    await database.restaurantOrders.bulkPut(restaurantOrders);
    await database.roomServiceOrders.bulkPut(roomServiceOrders);
    await database.guestRequests.bulkPut(guestRequests);
    await database.amenities.bulkPut(amenities);
    await database.amenityBookings.bulkPut(amenityBookings);
    await database.eventVenues.bulkPut(eventVenues);
    await database.eventBookings.bulkPut(eventBookings);
    await database.cashierSessions.bulkPut(cashierSessions);
    await database.nightAudits.bulkPut(nightAudits);
    await database.suppliers.bulkPut(suppliers);
    await database.inventoryItems.bulkPut(inventoryItems);
    await database.stockMovements.bulkPut(stockMovements);
    await database.purchaseOrders.bulkPut(purchaseOrders);
    await database.expenses.bulkPut(expenses);
    await database.attendance.bulkPut(attendance);
    await database.leaveRequests.bulkPut(leaveRequests);
    await database.payroll.bulkPut(payroll);
    await database.guestFeedback.bulkPut(guestFeedback);
    await database.notifications.bulkPut(notifications);
    await database.activityLogs.bulkPut(activityLogs);
    await database.referenceCounters.bulkPut(referenceCounters);
  });
}
