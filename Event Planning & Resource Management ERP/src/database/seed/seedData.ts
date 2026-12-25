import { db } from '@/database/db';
import { DEFAULT_READINESS_CHECKLIST, PLANNING_PHASES, SERVICE_CATEGORIES } from '@/domain/calculations/operations';
import { calculateDocumentTotals, calculateLineItem } from '@/domain/calculations/finance';
import { addDaysISO, dateOnlyISO, toPaise } from '@/utils/format';
import type {
  Branch, DemoUser, Client, Lead, Quotation, Contract, EventRecord,
  EventTemplate, EventMilestone, EventTask, RunOfShowSegment, EventIncident,
  EventChangeRequest, EventRisk, Venue, VenueReservation, FloorPlan, Guest,
  SeatingZone, SeatAssignment, Warehouse, Equipment, ResourceReservation,
  EquipmentDispatch, EquipmentReturn, MaintenanceRecord, Vehicle, TransportTrip,
  Vendor, VendorQuote, VendorBooking, PurchaseOrder, GoodsReceipt, Employee,
  Freelancer, CrewAssignment, AttendanceRecord, TimesheetRecord, StaffPayment,
  EventBudget, Invoice, ClientPayment, Expense, VendorBill, VendorPayment,
  EventReview, DocumentRecord, NotificationItem, ActivityLog, AppSettings,
  EventCategory, EventStatus, PipelineStage, LineItem,
} from '@/types/erp';

const NOW = new Date();
const TS = NOW.toISOString();
const USER = 'Aravind Krishnan';

const baseMeta = (branchId = 'br-cbe', status = 'Active') => ({
  createdAt: TS,
  updatedAt: TS,
  createdBy: USER,
  updatedBy: USER,
  branchId,
  status,
});

function makeLineItem(id: string, category: string, description: string, quantity: number, unit: string, unitRateRupees: number, taxRate = 18, discountPct = 0): LineItem {
  const unitRatePaise = toPaise(unitRateRupees);
  const calc = calculateLineItem({
    quantity,
    unitRatePaise,
    discountType: 'percentage',
    discountValue: discountPct,
    taxRatePercent: taxRate,
  });
  return {
    id,
    category,
    description,
    quantity,
    unit,
    unitRatePaise,
    discountType: 'percentage',
    discountValue: discountPct,
    taxRatePercent: taxRate,
    lineTotalPaise: calc.lineTotalPaise,
  };
}

export async function seedDatabase(): Promise<void> {
  // 1. Branches (5)
  const branches: Branch[] = [
    { id: 'br-cbe', name: 'Coimbatore HQ', city: 'Coimbatore', state: 'Tamil Nadu', code: 'CBE', address: '42 Avinashi Road, Peelamedu, Coimbatore 641004', phone: '+91 422-XXXX-101', email: 'coimbatore@example.com', managerName: 'Aravind Krishnan', ...baseMeta('br-cbe', 'Active') },
    { id: 'br-erd', name: 'Erode Regional', city: 'Erode', state: 'Tamil Nadu', code: 'ERD', address: '18 Perundurai Road, Erode 638011', phone: '+91 424-XXXX-202', email: 'erode@example.com', managerName: 'Priya Dharshini', ...baseMeta('br-erd', 'Active') },
    { id: 'br-slm', name: 'Salem Operations', city: 'Salem', state: 'Tamil Nadu', code: 'SLM', address: '95 Five Roads Junction, Salem 636004', phone: '+91 427-XXXX-303', email: 'salem@example.com', managerName: 'Karthik Raj', ...baseMeta('br-slm', 'Active') },
    { id: 'br-chn', name: 'Chennai Metro', city: 'Chennai', state: 'Tamil Nadu', code: 'CHN', address: '112 Anna Salai, Teynampet, Chennai 600018', phone: '+91 44-XXXX-404', email: 'chennai@example.com', managerName: 'Meenakshi Sundaram', ...baseMeta('br-chn', 'Active') },
    { id: 'br-tpr', name: 'Tiruppur Desk', city: 'Tiruppur', state: 'Tamil Nadu', code: 'TPR', address: '27 Kumaran Road, Tiruppur 641601', phone: '+91 421-XXXX-505', email: 'tiruppur@example.com', managerName: 'Senthil Nathan', ...baseMeta('br-tpr', 'Active') },
  ];

  // 2. Demo Users (12)
  const demoUsers: DemoUser[] = [
    { id: 'usr-01', name: 'Aravind Krishnan', email: 'aravind@example.com', phone: '+91 98400-XXX01', roleId: 'super_admin', designation: 'Managing Director', department: 'Executive', avatarInitials: 'AK', ...baseMeta('br-cbe', 'Active') },
    { id: 'usr-02', name: 'Lakshmi Narayanan', email: 'lakshmi@example.com', phone: '+91 98400-XXX02', roleId: 'business_owner', designation: 'Founder & Director', department: 'Executive', avatarInitials: 'LN', ...baseMeta('br-cbe', 'Active') },
    { id: 'usr-03', name: 'Priya Dharshini', email: 'priya@example.com', phone: '+91 98400-XXX03', roleId: 'event_manager', designation: 'Senior Event Manager', department: 'Event Operations', avatarInitials: 'PD', ...baseMeta('br-erd', 'Active') },
    { id: 'usr-04', name: 'Karthik Raj', email: 'karthik@example.com', phone: '+91 98400-XXX04', roleId: 'event_manager', designation: 'Event Manager', department: 'Event Operations', avatarInitials: 'KR', ...baseMeta('br-slm', 'Active') },
    { id: 'usr-05', name: 'Meenakshi Sundaram', email: 'meenakshi@example.com', phone: '+91 98400-XXX05', roleId: 'sales_executive', designation: 'Sales Lead', department: 'Sales', avatarInitials: 'MS', ...baseMeta('br-chn', 'Active') },
    { id: 'usr-06', name: 'Senthil Nathan', email: 'senthil@example.com', phone: '+91 98400-XXX06', roleId: 'production_manager', designation: 'Head of Production', department: 'Production', avatarInitials: 'SN', ...baseMeta('br-tpr', 'Active') },
    { id: 'usr-07', name: 'Deepak Kumar', email: 'deepak@example.com', phone: '+91 98400-XXX07', roleId: 'resource_manager', designation: 'Resource & Inventory Manager', department: 'Logistics', avatarInitials: 'DK', ...baseMeta('br-cbe', 'Active') },
    { id: 'usr-08', name: 'Anitha Venkat', email: 'anitha@example.com', phone: '+91 98400-XXX08', roleId: 'accountant', designation: 'Finance Controller', department: 'Finance', avatarInitials: 'AV', ...baseMeta('br-cbe', 'Active') },
    { id: 'usr-09', name: 'Vignesh Babu', email: 'vignesh@example.com', phone: '+91 98400-XXX09', roleId: 'event_coordinator', designation: 'Event Coordinator', department: 'Event Operations', avatarInitials: 'VB', ...baseMeta('br-cbe', 'Active') },
    { id: 'usr-10', name: 'Kavya Subramanian', email: 'kavya@example.com', phone: '+91 98400-XXX10', roleId: 'sales_executive', designation: 'Client Relations Executive', department: 'Sales', avatarInitials: 'KS', ...baseMeta('br-cbe', 'Active') },
    { id: 'usr-11', name: 'Surya Prakash', email: 'surya@example.com', phone: '+91 98400-XXX11', roleId: 'crew_member', designation: 'Sound Technician', department: 'Technical', avatarInitials: 'SP', ...baseMeta('br-cbe', 'Active') },
    { id: 'usr-12', name: 'Divya Bharathi', email: 'divya@example.com', phone: '+91 98400-XXX12', roleId: 'event_coordinator', designation: 'Guest Relations Coordinator', department: 'Guest Ops', avatarInitials: 'DB', ...baseMeta('br-chn', 'Active') },
  ];

  // 3. Clients (24)
  const clientSeedNames: [string, string, Client['category'], string, string, string][] = [
    ['Aarohan Business Solutions', 'Rajeshwar Rao', 'Corporate Client', 'Coimbatore', 'br-cbe', '33AABCA1001F1Z1'],
    ['Meridian Textile Enterprises', 'Soundarya Velu', 'Corporate Client', 'Erode', 'br-erd', '33AABCM2002F1Z2'],
    ['Vaigai Industrial Networks', 'Muruganandam S', 'Association', 'Madurai', 'br-slm', '33AABCV3003F1Z3'],
    ['Kongu Innovation Collective', 'Dr. Selvam K', 'Association', 'Coimbatore', 'br-cbe', '33AABCK4004F1Z4'],
    ['NovaSphere Technologies', 'Neha Ramachandran', 'Corporate Client', 'Chennai', 'br-chn', '33AABCN5005F1Z5'],
    ['Varnam Creative Ventures', 'Harish Shankar', 'Entertainment Agency', 'Chennai', 'br-chn', '33AABCV6006F1Z6'],
    ['Bluecrest Manufacturing', 'Gopalakrishnan T', 'Corporate Client', 'Hosur', 'br-slm', '33AABCB7007F1Z7'],
    ['Southern Enterprise Forum', 'Padmavathi R', 'Exhibition Organizer', 'Coimbatore', 'br-cbe', '33AABCS8008F1Z8'],
    ['Tiruppur Apparel Guild', 'Balasubramanian P', 'Association', 'Tiruppur', 'br-tpr', '33AABCT9009F1Z9'],
    ['PSG Innovation Hub', 'Prof. Naveen Raj', 'Educational Institution', 'Coimbatore', 'br-cbe', ''],
    ['Cauvery Agro Exports', 'Janakiraman V', 'Corporate Client', 'Trichy', 'br-erd', '33AABCC1011F1Z1'],
    ['Kovai Health Alliance', 'Dr. Swathi Menon', 'Corporate Client', 'Coimbatore', 'br-cbe', '33AABCK1012F1Z2'],
    ['Surya Solar Infrastructure', 'Ashwin Kumar', 'Corporate Client', 'Salem', 'br-slm', '33AABCS1013F1Z3'],
    ['TN Civic Trade Board', 'Elangovan M', 'Government or Public Organization', 'Chennai', 'br-chn', ''],
    ['Marutham Resorts & Events', 'Keerthi Vasan', 'Event Partner', 'Coimbatore', 'br-cbe', '33AABCM1015F1Z5'],
    ['Apex Auto Components', 'Dinesh Karthik', 'Corporate Client', 'Chennai', 'br-chn', '33AABCA1016F1Z6'],
    ['Bharathi Engineering College', 'Dr. Uma Maheshwari', 'Educational Institution', 'Erode', 'br-erd', ''],
    ['Velan Cotton Mills', 'Thangavelu C', 'Corporate Client', 'Tiruppur', 'br-tpr', '33AABCV1018F1Z8'],
    ['Nila Cultural Foundation', 'Gayathri Mohan', 'Association', 'Madurai', 'br-slm', ''],
    ['Shree Karthikeya Family', 'Karthikeya N', 'Individual Client', 'Coimbatore', 'br-cbe', ''],
    ['Delta Robotics Pvt Ltd', 'Siddharth Iyer', 'Corporate Client', 'Chennai', 'br-chn', '33AABCD1021F1Z1'],
    ['Namakkal Logistics Forum', 'Ramasamy G', 'Association', 'Namakkal', 'br-slm', '33AABCN1022F1Z2'],
    ['Karur Home Textiles Expo', 'Sangeetha R', 'Exhibition Organizer', 'Karur', 'br-erd', '33AABCK1023F1Z3'],
    ['Orion FinServ India', 'Vikramaditya P', 'Corporate Client', 'Chennai', 'br-chn', '33AABCO1024F1Z4'],
  ];

  const clients: Client[] = clientSeedNames.map(([company, contact, category, city, branchId, gstin], i) => ({
    id: `cli-${String(i + 1).padStart(2, '0')}`,
    refNumber: `CLI-${String(i + 1).padStart(4, '0')}`,
    name: company,
    companyName: company,
    category,
    contactPerson: contact,
    phone: `+91 98420-XX${String(10 + i).padStart(2, '0')}`,
    email: `contact${i + 1}@example.com`,
    billingAddress: `${10 + i * 3} Main Commercial Avenue, ${city}`,
    city,
    state: 'Tamil Nadu',
    postalCode: `6410${String(10 + i).padStart(2, '0')}`,
    gstin: gstin || undefined,
    paymentTerms: i % 3 === 0 ? '50% Advance, 50% Post-Event' : 'Net 15 Days',
    accountManagerId: i % 2 === 0 ? 'usr-05' : 'usr-10',
    notes: 'Fictional demonstration client account.',
    ...baseMeta(branchId, 'Active'),
    status: 'Active',
  }));

  // 4. Warehouses (3)
  const warehouses: Warehouse[] = [
    { id: 'wh-cbe', name: 'Coimbatore Central Depot', code: 'WH-CBE', city: 'Coimbatore', address: 'SIDCO Industrial Estate, Kurichi, Coimbatore', managerName: 'Deepak Kumar', ...baseMeta('br-cbe', 'Active'), status: 'Active' },
    { id: 'wh-chn', name: 'Chennai Guindy Hub', code: 'WH-CHN', city: 'Chennai', address: 'Guindy Industrial Estate, Chennai', managerName: 'Senthil Nathan', ...baseMeta('br-chn', 'Active'), status: 'Active' },
    { id: 'wh-slm', name: 'Salem Production Store', code: 'WH-SLM', city: 'Salem', address: 'Omalur Main Road, Salem', managerName: 'Karthik Raj', ...baseMeta('br-slm', 'Active'), status: 'Active' },
  ];

  // 5. Venues (18)
  const venueDefs: [string, string, string, number, 'Indoor' | 'Outdoor' | 'Hybrid', number][] = [
    ['CODISSIA Trade Fair Complex', 'Exhibition Centre', 'Coimbatore', 3500, 'Indoor', 450000],
    ['Le Meridien Grand Ballroom', 'Hotel Ballroom', 'Coimbatore', 900, 'Indoor', 320000],
    ['Jenneys Residency Auditorium', 'Convention Centre', 'Coimbatore', 1200, 'Indoor', 240000],
    ['Hindusthan Open Arena', 'Outdoor Ground', 'Coimbatore', 4000, 'Outdoor', 210000],
    ['Erode Textile Convention Hall', 'Convention Centre', 'Erode', 1500, 'Indoor', 190000],
    ['Velalar College Auditorium', 'College Auditorium', 'Erode', 1100, 'Indoor', 120000],
    ['Salem Grand Palace', 'Banquet Hall', 'Salem', 850, 'Indoor', 180000],
    ['Five Roads Expo Centre', 'Exhibition Centre', 'Salem', 2000, 'Hybrid', 260000],
    ['Chennai Trade Centre Hall 2', 'Exhibition Centre', 'Chennai', 5000, 'Indoor', 680000],
    ['ITC Grand Chola Rajendra Hall', 'Hotel Ballroom', 'Chennai', 1400, 'Indoor', 750000],
    ['Sir Mutha Venkatasubba Rao Hall', 'Auditorium', 'Chennai', 1100, 'Indoor', 290000],
    ['Tiruppur Apparel Park Arena', 'Multipurpose Event Space', 'Tiruppur', 1800, 'Hybrid', 220000],
    ['Madurai Tamukkam Grounds', 'Outdoor Ground', 'Madurai', 4500, 'Outdoor', 230000],
    ['Courtyard by Marriott Ballroom', 'Hotel Ballroom', 'Madurai', 650, 'Indoor', 270000],
    ['Trichy Sangam Convention Hall', 'Convention Centre', 'Trichy', 1300, 'Indoor', 210000],
    ['Karur Silk Pavilion', 'Banquet Hall', 'Karur', 900, 'Indoor', 145000],
    ['Hosur Tech Campus Amphitheatre', 'Corporate Campus', 'Hosur', 750, 'Outdoor', 165000],
    ['Kovai Nilgiri Resort Lawns', 'Resort', 'Coimbatore', 600, 'Outdoor', 280000],
  ];

  const venues: Venue[] = venueDefs.map(([name, category, city, cap, io, rate], i) => ({
    id: `ven-${String(i + 1).padStart(2, '0')}`,
    refNumber: `VEN-${String(i + 1).padStart(4, '0')}`,
    name,
    category,
    address: `${20 + i * 5} Event Boulevard, ${city}, Tamil Nadu`,
    city,
    contactPerson: `Venue Desk ${i + 1}`,
    phone: `+91 422-XXXX-${String(300 + i)}`,
    email: `venue${i + 1}@example.com`,
    floorAreaSqFt: cap * 10,
    maxCapacity: cap,
    theatreCapacity: Math.round(cap * 0.85),
    classroomCapacity: Math.round(cap * 0.5),
    banquetCapacity: Math.round(cap * 0.6),
    indoorOutdoor: io,
    parkingAvailable: true,
    parkingCapacity: Math.round(cap * 0.25),
    accessibleEntrances: true,
    powerAvailability: '250 kVA Grid + Backup DG Point',
    stageDimensions: '40ft × 20ft × 4ft',
    loadingAccess: 'Heavy truck bay at rear gate',
    greenRooms: i % 2 === 0 ? 4 : 2,
    airConditioned: io !== 'Outdoor',
    internetAvailable: true,
    baseRentalRatePaise: toPaise(rate),
    depositRequiredPaise: toPaise(Math.round(rate * 0.3)),
    allowedHours: '06:00 – 23:00',
    restrictions: 'Illustrative demo venue specifications — not certified occupancy limits.',
    spaces: i % 2 === 0 ? ['Main Hall', 'Pre-Function Lobby', 'VIP Lounge'] : ['Main Arena', 'Breakout Room A'],
    ...baseMeta('br-cbe', 'Active'),
    status: i === 15 ? 'Maintenance' : 'Active',
  }));

  // 6. Event Templates (8)
  const templateDefs: [string, EventCategory, string][] = [
    ['Corporate Conference Standard', 'Corporate Conference', 'Full-day conference with keynote, panel discussions, AV production & registration.'],
    ['Product Launch Experience', 'Product Launch', 'High-impact reveal stage, LED backdrop, press zone, and live demonstration cues.'],
    ['Exhibition Booth & Pavilion', 'Trade Exhibition', 'Modular exhibition stalls, exhibitor power distribution, branding & visitor check-in.'],
    ['Award Ceremony Gala', 'Award Ceremony', 'Red-carpet arrival, gala dinner seating, trophy choreography & stage lighting.'],
    ['Wedding & Reception Production', 'Reception', 'Custom floral stage decor, banquet layout, ambient lighting & entertainment.'],
    ['College Cultural Festival', 'College Cultural Festival', 'Outdoor main stage, line-array sound, artist green rooms & crowd desk.'],
    ['Live Music Concert Setup', 'Music Concert', 'Concert-grade line array, moving heads, barricading, FOH console & power backup.'],
    ['Business Networking Meet', 'Business Networking Event', 'Cocktail/round-table setup, podium audio, registration & catering coordination.'],
  ];

  const eventTemplates: EventTemplate[] = templateDefs.map(([name, category, description], i) => ({
    id: `tpl-${String(i + 1).padStart(2, '0')}`,
    name,
    category,
    description,
    phases: [...PLANNING_PHASES],
    defaultTasks: [
      { title: 'Confirm venue layout and stage dimensions', phase: PLANNING_PHASES[3], category: 'Venue', daysBeforeEvent: 30, priority: 'High', estimatedHours: 4 },
      { title: 'Finalize AV and LED wall technical rider', phase: PLANNING_PHASES[4], category: 'Production', daysBeforeEvent: 21, priority: 'High', estimatedHours: 6 },
      { title: 'Approve guest registration desk flow', phase: PLANNING_PHASES[4], category: 'Guests', daysBeforeEvent: 14, priority: 'Medium', estimatedHours: 3 },
      { title: 'Confirm vendor arrival and load-in schedule', phase: PLANNING_PHASES[5], category: 'Vendors', daysBeforeEvent: 7, priority: 'High', estimatedHours: 4 },
      { title: 'Complete microphone & line-array sound check', phase: PLANNING_PHASES[6], category: 'Audio', daysBeforeEvent: 1, priority: 'Urgent', estimatedHours: 3 },
      { title: 'Conduct final lighting cue rehearsal', phase: PLANNING_PHASES[6], category: 'Lighting', daysBeforeEvent: 1, priority: 'High', estimatedHours: 2 },
    ],
    defaultMilestones: [
      { title: 'Client Sign-off & Advance Received', daysBeforeEvent: 45, priority: 'High' },
      { title: 'Venue & Core Vendors Locked', daysBeforeEvent: 30, priority: 'High' },
      { title: 'Production Freeze & Run Sheet Draft', daysBeforeEvent: 10, priority: 'Medium' },
      { title: 'Load-In & Technical Rehearsal Complete', daysBeforeEvent: 1, priority: 'High' },
    ],
    requiredServices: ['Stage production', 'Audio equipment', 'Lighting equipment', 'LED displays', 'Staffing'],
    equipmentRequirements: ['Line Array Speakers', 'LED Display Panels', 'Wireless Microphones', 'Moving Head Lights'],
    crewRoles: ['Event Manager', 'Sound Engineer', 'Lighting Technician', 'Stage Supervisor', 'Registration Executive'],
    budgetCategories: ['Venue', 'Production', 'Audio Equipment', 'Lighting Equipment', 'Crew', 'Catering', 'Contingency'],
    ...baseMeta('br-cbe', 'Active'),
    status: 'Active',
  }));

  // 7. Events (30) — relative to NOW so we have Completed, Live today, Upcoming this week, Planning, Tentative, Cancelled
  const eventDefs: [string, EventCategory, number, number, string, EventStatus, number, number][] = [
    ['Kongu Business Leadership Summit', 'Corporate Conference', 0, 1, 'ven-01', 'Live', 1200, 1850000],
    ['South India Innovation Expo', 'Trade Exhibition', 3, 5, 'ven-09', 'Ready', 3200, 3400000],
    ['Coimbatore Technology Connect', 'Corporate Conference', 5, 6, 'ven-02', 'Confirmed', 650, 980000],
    ['Erode Textile Business Conference', 'Corporate Conference', 6, 7, 'ven-05', 'Setup in Progress', 900, 1250000],
    ['Salem Corporate Excellence Awards', 'Award Ceremony', 10, 10, 'ven-07', 'Planning', 550, 1450000],
    ['Tiruppur Fashion Trade Showcase', 'Trade Exhibition', 14, 16, 'ven-12', 'Confirmed', 1500, 2100000],
    ['Chennai Enterprise Product Launch', 'Product Launch', 18, 18, 'ven-10', 'Planning', 450, 1650000],
    ['Madurai Cultural Evening', 'Community Festival', 22, 22, 'ven-13', 'Confirmed', 2500, 890000],
    ['Kovai Music Experience', 'Music Concert', 28, 29, 'ven-04', 'Tentative', 3800, 2600000],
    ['Green Energy Business Convention', 'Corporate Conference', 32, 33, 'ven-03', 'Confirmed', 800, 1320000],
    ['Campus Talent Festival', 'College Cultural Festival', 38, 39, 'ven-06', 'Planning', 1800, 620000],
    ['Regional Entrepreneurs Networking Meet', 'Business Networking Event', 2, 2, 'ven-02', 'Ready', 220, 420000],
    ['Shree Karthikeya Grand Reception', 'Reception', 12, 12, 'ven-18', 'Confirmed', 500, 1150000],
    ['Bluecrest Annual Celebration', 'Annual General Meeting', 42, 42, 'ven-17', 'Tentative', 400, 740000],
    ['Industrial Equipment Exhibition', 'Trade Exhibition', 50, 52, 'ven-08', 'Awaiting Approval', 1900, 2250000],
    ['Apex Dealers Conclave', 'Corporate Conference', -12, -11, 'ven-10', 'Completed', 600, 1520000],
    ['Cauvery Agri-Tech Forum', 'Corporate Conference', -20, -19, 'ven-15', 'Completed', 750, 880000],
    ['Kovai Healthcare Summit', 'Corporate Conference', -30, -29, 'ven-03', 'Completed', 520, 1120000],
    ['Karur Home Textiles Preview', 'Trade Exhibition', -40, -38, 'ven-16', 'Completed', 1100, 1380000],
    ['NovaSphere Hackathon Finale', 'Product Launch', -48, -47, 'ven-11', 'Completed', 480, 950000],
    ['Velan Cotton Annual Meet', 'Annual General Meeting', -55, -55, 'ven-12', 'Completed', 340, 640000],
    ['Delta Robotics Demo Day', 'Product Launch', -62, -62, 'ven-10', 'Completed', 280, 1080000],
    ['Orion FinServ Townhall', 'Corporate Conference', -70, -70, 'ven-09', 'Completed', 700, 1240000],
    ['Namakkal Logistics Roundtable', 'Business Networking Event', -78, -78, 'ven-07', 'Completed', 180, 390000],
    ['Madurai Heritage Showcase', 'Community Festival', -85, -84, 'ven-14', 'Completed', 620, 760000],
    ['PSG Innovation Fest', 'College Cultural Festival', -95, -94, 'ven-01', 'Completed', 2200, 1050000],
    ['Marutham Monsoon Gala', 'Private Celebration', -105, -105, 'ven-18', 'Completed', 240, 580000],
    ['TN Trade Policy Symposium', 'Government or Institutional Event', -115, -114, 'ven-11', 'Completed', 500, 920000],
    ['Surya Solar Roadshow', 'Promotional Roadshow', 16, 17, 'ven-08', 'Cancelled', 300, 540000],
    ['Southern Design Biennale', 'Trade Exhibition', 60, 62, 'ven-01', 'Draft', 2100, 1950000],
  ];

  const events: EventRecord[] = eventDefs.map(([name, category, startOff, endOff, venueId, status, guests, valueRupees], i) => {
    const cli = clients[i % clients.length];
    const isDone = status === 'Completed';
    const isReadyOrLive = status === 'Live' || status === 'Ready' || isDone;
    const isConfirmed = ['Confirmed', 'Setup in Progress', 'Planning'].includes(status);
    const checklist = DEFAULT_READINESS_CHECKLIST.map((item, idx) => ({
      ...item,
      completed: isReadyOrLive ? true : isConfirmed ? idx < (status === 'Setup in Progress' ? 6 : 4) : idx < 1,
      updatedAt: TS,
    }));
    const startISO = addDaysISO(NOW, startOff, 9, 0);
    const endISO = addDaysISO(NOW, endOff, 18, 0);
    const setupStartISO = addDaysISO(NOW, startOff - 1, 8, 0);
    const setupEndISO = addDaysISO(NOW, startOff, 7, 30);
    const dismantleStartISO = addDaysISO(NOW, endOff, 19, 0);
    const dismantleEndISO = addDaysISO(NOW, endOff + 1, 10, 0);
    return {
      id: `evt-${String(i + 1).padStart(2, '0')}`,
      refNumber: `EVT-2026-${String(i + 1).padStart(4, '0')}`,
      name,
      clientId: cli.id,
      category,
      description: `${category} organized for ${cli.companyName} in ${cli.city}. Demonstration operational record.`,
      objectives: 'Deliver seamless event execution, on-time run of show, and positive attendee satisfaction.',
      startDate: startISO,
      endDate: endISO,
      setupStart: setupStartISO,
      setupEnd: setupEndISO,
      dismantleStart: dismantleStartISO,
      dismantleEnd: dismantleEndISO,
      venueId,
      city: venues.find((v) => v.id === venueId)?.city ?? cli.city,
      expectedGuests: guests,
      eventManagerId: i % 2 === 0 ? 'usr-03' : 'usr-04',
      productionManagerId: 'usr-06',
      coordinatorId: i % 2 === 0 ? 'usr-09' : 'usr-12',
      salesExecutiveId: i % 2 === 0 ? 'usr-05' : 'usr-10',
      requiredServices: ['Stage production', 'Audio equipment', 'Lighting equipment', 'LED displays', 'Staffing'],
      contractValuePaise: toPaise(valueRupees),
      approvedBudgetPaise: toPaise(Math.round(valueRupees * 0.68)),
      depositRequiredPaise: toPaise(Math.round(valueRupees * 0.3)),
      readinessChecklist: checklist,
      operationalClosedAt: isDone ? addDaysISO(NOW, endOff + 2) : undefined,
      financiallyClosedAt: isDone && i < 24 ? addDaysISO(NOW, endOff + 5) : undefined,
      ...baseMeta(cli.branchId || 'br-cbe', status),
      status,
    };
  });

  // 8. Leads (40)
  const leadStatuses: Lead['status'][] = ['New', 'Contacted', 'Requirement Collected', 'Proposal Requested', 'Quotation Sent', 'Negotiation', 'Client Approved', 'Converted', 'Lost', 'Archived'];
  const stageMap: Record<Lead['status'], PipelineStage> = {
    New: 'New',
    Contacted: 'Requirement Discussion',
    'Requirement Collected': 'Requirement Discussion',
    'Proposal Requested': 'Proposal Preparation',
    'Quotation Sent': 'Quotation Sent',
    Negotiation: 'Negotiation',
    'Client Approved': 'Approved',
    Converted: 'Won',
    Lost: 'New',
    Archived: 'New',
  };
  const leads: Lead[] = Array.from({ length: 40 }, (_, i) => {
    const cli = clients[i % clients.length];
    const st = leadStatuses[i % leadStatuses.length];
    const estRupees = 350000 + (i % 10) * 180000;
    return {
      id: `lead-${String(i + 1).padStart(2, '0')}`,
      refNumber: `ENQ-2026-${String(i + 1).padStart(4, '0')}`,
      enquiryDate: dateOnlyISO(NOW, -30 + i),
      clientName: cli.contactPerson,
      organization: cli.companyName,
      contactPerson: cli.contactPerson,
      phone: cli.phone,
      email: cli.email,
      eventType: templateDefs[i % templateDefs.length][1],
      eventTitle: `${cli.companyName.split(' ')[0]} Annual ${templateDefs[i % templateDefs.length][1]} ${2026}`,
      preferredDate: dateOnlyISO(NOW, 15 + i * 2),
      city: cli.city,
      expectedGuests: 200 + (i % 8) * 150,
      budgetMinPaise: toPaise(Math.round(estRupees * 0.8)),
      budgetMaxPaise: toPaise(Math.round(estRupees * 1.2)),
      estimatedValuePaise: toPaise(estRupees),
      requiredServices: [SERVICE_CATEGORIES[i % SERVICE_CATEGORIES.length], SERVICE_CATEGORIES[(i + 2) % SERVICE_CATEGORIES.length]],
      eventBrief: 'Client requested end-to-end event planning, stage design, AV production, and guest coordination.',
      leadSource: ['Referral', 'Website Enquiry', 'LinkedIn', 'Trade Expo', 'Repeat Client'][i % 5],
      assignedExecutiveId: i % 2 === 0 ? 'usr-05' : 'usr-10',
      priority: (['Low', 'Medium', 'High', 'Urgent'] as const)[i % 4],
      nextFollowUpDate: dateOnlyISO(NOW, (i % 10) - 2),
      lastInteractionDate: dateOnlyISO(NOW, -(i % 7)),
      pipelineStage: stageMap[st],
      lostReason: st === 'Lost' ? 'Budget constraints / postponed to next quarter' : undefined,
      convertedClientId: st === 'Converted' ? cli.id : undefined,
      convertedEventId: st === 'Converted' ? events[i % events.length].id : undefined,
      ...baseMeta(cli.branchId || 'br-cbe', st),
      status: st,
    };
  });

  // 9. Quotations (32)
  const qStatuses: Quotation['status'][] = ['Draft', 'Internal Review', 'Ready', 'Shared Manually', 'Under Negotiation', 'Approved', 'Rejected', 'Converted'];
  const quotations: Quotation[] = Array.from({ length: 32 }, (_, i) => {
    const evt = events[i % events.length];
    const items = [
      makeLineItem(`qi-${i}-1`, 'Venue rental', 'Venue & hall coordination', 1, 'Package', Math.round((evt.contractValuePaise / 100) * 0.25)),
      makeLineItem(`qi-${i}-2`, 'Stage production', 'Stage fabrication, truss & backdrop', 1, 'Lot', Math.round((evt.contractValuePaise / 100) * 0.22)),
      makeLineItem(`qi-${i}-3`, 'Audio equipment', 'Line array sound & wireless mics', 1, 'Set', Math.round((evt.contractValuePaise / 100) * 0.18)),
      makeLineItem(`qi-${i}-4`, 'LED displays', 'P3 LED video wall & processor', 200, 'Sq.ft', Math.round(((evt.contractValuePaise / 100) * 0.18) / 200)),
      makeLineItem(`qi-${i}-5`, 'Staffing', 'Event production & guest crew', 12, 'Pax', Math.round(((evt.contractValuePaise / 100) * 0.17) / 12)),
    ];
    const totals = calculateDocumentTotals(items);
    const status = qStatuses[i % qStatuses.length];
    return {
      id: `qtn-${String(i + 1).padStart(2, '0')}`,
      refNumber: `QTN-2026-${String(i + 1).padStart(4, '0')}`,
      version: 1,
      clientId: evt.clientId,
      leadId: leads[i % leads.length].id,
      eventId: evt.id,
      eventTitle: evt.name,
      eventType: evt.category,
      eventDate: evt.startDate,
      venueName: venues.find((v) => v.id === evt.venueId)?.name,
      expectedGuests: evt.expectedGuests,
      issueDate: dateOnlyISO(NOW, -25 + (i % 20)),
      validUntil: dateOnlyISO(NOW, 15 + (i % 20)),
      salesExecutiveId: 'usr-05',
      paymentTerms: '40% on confirmation, 40% before setup, 20% post-event',
      scopeDescription: 'Turnkey event planning, stage production, AV, LED, lighting, and on-ground execution.',
      termsAndConditions: 'Illustrative demonstration quotation. Tax configuration is for demo purposes only.',
      items,
      ...totals,
      approvedAt: status === 'Approved' || status === 'Converted' ? addDaysISO(NOW, -5) : undefined,
      ...baseMeta(evt.branchId, status),
      status,
    };
  });

  // 10. Contracts (20)
  const cStatuses: Contract['status'][] = ['Draft', 'Internal Review', 'Client Review', 'Approval Recorded', 'Active', 'Completed'];
  const contracts: Contract[] = Array.from({ length: 20 }, (_, i) => {
    const evt = events[i];
    const st = evt.status === 'Completed' ? 'Completed' : cStatuses[i % cStatuses.length];
    return {
      id: `ctr-${String(i + 1).padStart(2, '0')}`,
      refNumber: `CTR-2026-${String(i + 1).padStart(4, '0')}`,
      clientId: evt.clientId,
      eventId: evt.id,
      quotationId: quotations[i]?.id,
      title: `${evt.name} — Service Agreement`,
      contractValuePaise: evt.contractValuePaise,
      agreementDate: dateOnlyISO(NOW, -20 + i),
      startDate: evt.startDate,
      endDate: evt.endDate,
      depositRequiredPaise: evt.depositRequiredPaise,
      depositRecordedPaise: st === 'Completed' || st === 'Active' ? evt.depositRequiredPaise : 0,
      scope: 'Complete planning, technical production, vendor coordination, and live show management.',
      deliverables: 'Stage & backdrop, AV & LED setup, run of show execution, guest registration desk.',
      includedServices: 'Event planning, production supervision, sound & lighting crew.',
      excludedServices: 'Statutory licenses, alcohol permits, and out-of-scope custom builds.',
      clientResponsibilities: 'Timely content approval, speaker bios, and milestone payments.',
      venueResponsibilities: 'Grid power supply, loading bay access, and house security.',
      cancellationTerms: 'Cancellation >30 days prior: 20% fee; <14 days: 50% fee.',
      changeRequestTerms: 'All scope changes require a written Change Request.',
      milestones: [
        { id: `cm-${i}-1`, title: 'Booking Advance', percentage: 40, amountPaise: Math.round(evt.contractValuePaise * 0.4), dueDate: dateOnlyISO(NOW, -10), invoiced: true },
        { id: `cm-${i}-2`, title: 'Pre-Event Setup', percentage: 40, amountPaise: Math.round(evt.contractValuePaise * 0.4), dueDate: dateOnlyISO(NOW, 5), invoiced: i < 12 },
        { id: `cm-${i}-3`, title: 'Final Closure', percentage: 20, amountPaise: evt.contractValuePaise - Math.round(evt.contractValuePaise * 0.8), dueDate: dateOnlyISO(NOW, 20), invoiced: evt.status === 'Completed' },
      ],
      responsibleManagerId: evt.eventManagerId,
      remarks: 'Demo contract record — not legally binding.',
      ...baseMeta(evt.branchId, st),
      status: st,
    };
  });

  // 11. Milestones (80) & Tasks (200)
  const eventMilestones: EventMilestone[] = [];
  const milestoneTitles = ['Concept & Client Brief Locked', 'Venue Reservation Confirmed', 'Vendor & Production Freeze', 'Run of Show Approved'];
  for (let i = 0; i < 20; i++) {
    const evt = events[i];
    milestoneTitles.forEach((title, m) => {
      const done = evt.status === 'Completed' || (evt.status === 'Live' && m < 4) || (evt.status === 'Ready' && m < 3);
      eventMilestones.push({
        id: `ms-${i + 1}-${m + 1}`,
        eventId: evt.id,
        title,
        phase: PLANNING_PHASES[m * 2],
        startDate: addDaysISO(new Date(evt.startDate), -(40 - m * 10)),
        dueDate: addDaysISO(new Date(evt.startDate), -(30 - m * 9)),
        ownerId: evt.eventManagerId,
        priority: m === 1 || m === 2 ? 'High' : 'Medium',
        dependencyIds: m > 0 ? [`ms-${i + 1}-${m}`] : [],
        completedAt: done ? TS : undefined,
        ...baseMeta(evt.branchId, done ? 'Completed' : 'In Progress'),
        status: done ? 'Completed' : m === 0 ? 'In Progress' : 'Not Started',
      });
    });
  }

  const taskTemplates = [
    'Confirm stage dimensions and riser height',
    'Approve guest registration desk layout',
    'Complete microphone sound check',
    'Finalize speaker presentation decks',
    'Verify LED wall content aspect ratio',
    'Coordinate power generator fuel backup',
    'Review catering menu & headcount',
    'Confirm VIP escort & seating plan',
    'Print lanyards, badges and signage',
    'Brief floor coordinators on run sheet',
  ];
  const eventTasks: EventTask[] = [];
  for (let i = 0; i < 20; i++) {
    const evt = events[i];
    taskTemplates.forEach((tTitle, t) => {
      const isDone = evt.status === 'Completed' || (evt.status === 'Live' && t < 7) || (i < 5 && t < 4);
      const isOverdue = !isDone && i < 8 && t === 5;
      const st: EventTask['status'] = isDone ? 'Completed' : t % 5 === 0 ? 'In Progress' : t % 7 === 0 ? 'Blocked' : 'To Do';
      eventTasks.push({
        id: `tsk-${i * 10 + t + 1}`,
        refNumber: `TSK-${String(i * 10 + t + 1).padStart(4, '0')}`,
        eventId: evt.id,
        title: tTitle,
        phase: PLANNING_PHASES[Math.min(9, t)],
        category: ['Stage', 'Guests', 'Audio', 'Content', 'Video', 'Power', 'Catering', 'VIP', 'Branding', 'Ops'][t],
        description: `Operational checklist activity for ${evt.name}.`,
        assignedToId: demoUsers[(i + t) % demoUsers.length].id,
        supportingIds: [],
        startDate: addDaysISO(new Date(evt.startDate), -(18 - t)),
        dueDate: isOverdue ? addDaysISO(NOW, -2) : addDaysISO(new Date(evt.startDate), -(12 - t)),
        estimatedHours: 2 + (t % 4),
        priority: t === 2 || t === 4 ? 'Urgent' : t % 2 === 0 ? 'High' : 'Medium',
        progress: isDone ? 100 : st === 'In Progress' ? 55 : 0,
        dependencyIds: [],
        subtasks: [
          { id: `sub-${i}-${t}-1`, title: 'Prepare checklist', completed: isDone || st === 'In Progress' },
          { id: `sub-${i}-${t}-2`, title: 'Supervisor verification', completed: isDone },
        ],
        completedAt: isDone ? TS : undefined,
        ...baseMeta(evt.branchId, st),
        status: st,
      });
    });
  }

  // 12. Run of Show Segments (100)
  const rosTitles = [
    ['Guest Registration Opens', 'Lobby', 45],
    ['Welcome Ambient Music', 'Main Hall', 15],
    ['Opening Announcement & Lamp Lighting', 'Main Stage', 20],
    ['Keynote Address', 'Main Stage', 40],
    ['Product Demonstration', 'Main Stage', 30],
    ['Panel Discussion', 'Main Stage', 45],
    ['Networking Tea Break', 'Pre-Function Area', 30],
    ['Entertainment Performance', 'Main Stage', 30],
    ['Award Distribution', 'Main Stage', 35],
    ['Closing Remarks & Group Photo', 'Main Stage', 20],
  ] as const;

  const eventSegments: RunOfShowSegment[] = [];
  for (let i = 0; i < 10; i++) {
    const evt = events[i];
    let curMin = 9 * 60;
    rosTitles.forEach(([title, stage, dur], s) => {
      const sh = Math.floor(curMin / 60);
      const sm = curMin % 60;
      const eh = Math.floor((curMin + dur) / 60);
      const em = (curMin + dur) % 60;
      curMin += dur;
      const isLiveEvt = evt.status === 'Live';
      const st: RunOfShowSegment['status'] =
        isLiveEvt && s < 2 ? 'Completed' : isLiveEvt && s === 2 ? 'In Progress' : isLiveEvt && s === 3 ? 'Standby' : 'Scheduled';
      eventSegments.push({
        id: `seg-${i + 1}-${s + 1}`,
        eventId: evt.id,
        sequence: s + 1,
        title,
        stage,
        scheduledStart: `${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')}`,
        scheduledEnd: `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`,
        plannedDurationMin: dur,
        actualStart: st === 'Completed' || st === 'In Progress' ? `${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')}` : undefined,
        actualEnd: st === 'Completed' ? `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}` : undefined,
        speakerOrPerformer: s === 3 ? 'Guest Keynote Speaker' : s === 7 ? 'Live Ensemble' : undefined,
        coordinatorId: evt.coordinatorId,
        audioCue: 'BGM fade to 0dB on MC cue',
        lightingCue: s === 7 ? 'Stage wash + moving heads preset B' : 'Warm keynote wash',
        videoCue: `Slide deck cue #${s + 1}`,
        ...baseMeta(evt.branchId, st),
        status: st,
      });
    });
  }

  // 13. Incidents, Change Requests, Risks
  const eventIncidents: EventIncident[] = [
    { id: 'inc-01', refNumber: 'INC-0001', eventId: 'evt-01', title: 'Wireless mic #3 battery drop', category: 'Equipment', severity: 'Medium', location: 'Main Stage', reportedAt: addDaysISO(NOW, 0, 9, 45), assignedToId: 'usr-11', description: 'Backup handheld mic switched in; spare charged.', resolutionNotes: 'Replaced battery pack.', resolvedAt: addDaysISO(NOW, 0, 9, 55), ...baseMeta('br-cbe', 'Resolved'), status: 'Resolved' },
    { id: 'inc-02', refNumber: 'INC-0002', eventId: 'evt-01', title: 'Registration queue buildup at Gate A', category: 'Guest Operations', severity: 'High', location: 'Lobby', reportedAt: addDaysISO(NOW, 0, 10, 15), assignedToId: 'usr-09', description: 'Added 2 walk-in check-in tablets to clear rush.', ...baseMeta('br-cbe', 'In Progress'), status: 'In Progress' },
    { id: 'inc-03', refNumber: 'INC-0003', eventId: 'evt-02', title: 'Late backdrop vinyl delivery', category: 'Vendor', severity: 'High', location: 'Loading Bay', reportedAt: addDaysISO(NOW, -1, 16, 0), assignedToId: 'usr-06', description: 'Vendor dispatched alternate vehicle, ETA +2h.', ...baseMeta('br-chn', 'Assigned'), status: 'Assigned' },
  ];

  const eventChangeRequests: EventChangeRequest[] = [
    { id: 'cr-01', refNumber: 'CR-2026-0001', eventId: 'evt-02', source: 'Client', requestedBy: 'Southern Enterprise Forum', requestDate: dateOnlyISO(NOW, -4), category: 'LED wall size upgrade', existingScope: '16×10 ft P3 LED wall', proposedChange: '24×12 ft P3 LED wall', costImpactPaise: toPaise(140000), revenueImpactPaise: toPaise(210000), scheduleImpact: '+2 hrs setup time', reason: 'Keynote demo needs higher stage visibility.', approvedBy: 'Aravind Krishnan', approvedAt: TS, ...baseMeta('br-chn', 'Approved'), status: 'Approved' },
    { id: 'cr-02', refNumber: 'CR-2026-0002', eventId: 'evt-03', source: 'Client', requestedBy: 'Aarohan Business Solutions', requestDate: dateOnlyISO(NOW, -2), category: 'Guest count change', existingScope: '500 guests', proposedChange: '650 guests', costImpactPaise: toPaise(95000), revenueImpactPaise: toPaise(165000), reason: 'Higher corporate RSVP response.', ...baseMeta('br-cbe', 'Under Review'), status: 'Under Review' },
  ];

  const eventRisks: EventRisk[] = [
    { id: 'rsk-01', refNumber: 'RSK-0001', eventId: 'evt-09', title: 'Unseasonal rain during outdoor concert', description: 'Open-air ground lacks permanent canopy.', category: 'Weather', probability: 3, impact: 5, score: 15, ownerId: 'usr-03', mitigationNotes: 'Reserve waterproof truss covers and backup tent.', reviewDate: dateOnlyISO(NOW, 7), ...baseMeta('br-cbe', 'Mitigation Planned'), status: 'Mitigation Planned' },
    { id: 'rsk-02', refNumber: 'RSK-0002', eventId: 'evt-02', title: 'Generator capacity margin', description: 'Extra LED panels may push load above 180 kVA.', category: 'Equipment Failure', probability: 2, impact: 4, score: 8, ownerId: 'usr-06', mitigationNotes: 'Deploy redundant 125 kVA DG unit on standby.', reviewDate: dateOnlyISO(NOW, 2), ...baseMeta('br-chn', 'Monitoring'), status: 'Monitoring' },
    { id: 'rsk-03', refNumber: 'RSK-0003', eventId: 'evt-04', title: 'Overlapping sound rig reservation', description: 'Two events share peak week.', category: 'Resource Availability', probability: 4, impact: 4, score: 16, ownerId: 'usr-07', mitigationNotes: 'Quote external rental vendor as fallback.', reviewDate: dateOnlyISO(NOW, 1), ...baseMeta('br-erd', 'Identified'), status: 'Identified' },
  ];

  // 14. Venue Reservations (15)
  const venueReservations: VenueReservation[] = events.slice(0, 15).map((evt, i) => ({
    id: `vr-${String(i + 1).padStart(2, '0')}`,
    refNumber: `VRS-2026-${String(i + 1).padStart(4, '0')}`,
    venueId: evt.venueId || 'ven-01',
    spaceName: venues.find((v) => v.id === evt.venueId)?.spaces[0] || 'Main Hall',
    eventId: evt.id,
    reservationType: 'Multi-Day',
    setupStart: evt.setupStart,
    eventStart: evt.startDate,
    eventEnd: evt.endDate,
    dismantleEnd: evt.dismantleEnd,
    rentalAmountPaise: venues.find((v) => v.id === evt.venueId)?.baseRentalRatePaise || toPaise(250000),
    depositRequiredPaise: toPaise(75000),
    depositRecordedPaise: i < 10 ? toPaise(75000) : 0,
    coordinatorId: evt.coordinatorId || 'usr-09',
    confirmationRef: i < 10 ? `VH-CONF-${100 + i}` : undefined,
    ...baseMeta(evt.branchId, i < 10 ? 'Confirmed Internally' : 'Tentative Hold'),
    status: i < 10 ? 'Confirmed Internally' : 'Tentative Hold',
  }));

  // 15. Floor Plan (2)
  const floorPlans: FloorPlan[] = [
    {
      id: 'fp-01',
      name: 'Kongu Summit — Main Hall Layout',
      venueId: 'ven-01',
      eventId: 'evt-01',
      canvasWidth: 900,
      canvasHeight: 560,
      objects: [
        { id: 'fpo-1', type: 'Stage', label: 'Main Stage (40×20)', x: 260, y: 30, width: 380, height: 90, rotation: 0 },
        { id: 'fpo-2', type: 'LED Screen', label: 'P3 LED Wall', x: 310, y: 12, width: 280, height: 18, rotation: 0 },
        { id: 'fpo-3', type: 'Guest Table', label: 'VIP Row A', x: 180, y: 170, width: 120, height: 60, rotation: 0, seatCount: 10 },
        { id: 'fpo-4', type: 'Guest Table', label: 'VIP Row B', x: 390, y: 170, width: 120, height: 60, rotation: 0, seatCount: 10 },
        { id: 'fpo-5', type: 'Guest Table', label: 'VIP Row C', x: 600, y: 170, width: 120, height: 60, rotation: 0, seatCount: 10 },
        { id: 'fpo-6', type: 'Seating Row', label: 'Delegate Block Left', x: 120, y: 270, width: 280, height: 150, rotation: 0, seatCount: 180 },
        { id: 'fpo-7', type: 'Seating Row', label: 'Delegate Block Right', x: 500, y: 270, width: 280, height: 150, rotation: 0, seatCount: 180 },
        { id: 'fpo-8', type: 'Audio Console', label: 'FOH Audio', x: 370, y: 440, width: 80, height: 45, rotation: 0 },
        { id: 'fpo-9', type: 'Lighting Console', label: 'Lighting Desk', x: 465, y: 440, width: 80, height: 45, rotation: 0 },
        { id: 'fpo-10', type: 'Registration Desk', label: 'Check-In Desk', x: 100, y: 495, width: 200, height: 40, rotation: 0 },
        { id: 'fpo-11', type: 'Entry', label: 'Main Entry', x: 390, y: 520, width: 120, height: 28, rotation: 0 },
        { id: 'fpo-12', type: 'Buffet Counter', label: 'Refreshments', x: 640, y: 485, width: 180, height: 48, rotation: 0 },
      ],
      notes: 'Conceptual demonstration layout — not an architectural or certified occupancy plan.',
      ...baseMeta('br-cbe', 'Approved'),
      status: 'Approved',
    },
  ];

  // 16. Guests (250)
  const firstNames = ['Aarav', 'Diya', 'Karthik', 'Meera', 'Vikram', 'Nandini', 'Rohan', 'Ananya', 'Siddharth', 'Shruti', 'Pranav', 'Keerthana', 'Suresh', 'Bhavana', 'Gautam'];
  const lastNames = ['Nair', 'Iyer', 'Krishnan', 'Subramanian', 'Menon', 'Reddy', 'Rao', 'Sundaram', 'Pillai', 'Verma'];
  const guestCats: Guest['category'][] = ['General Attendee', 'General Attendee', 'VIP', 'Speaker', 'Sponsor', 'Exhibitor', 'Media', 'Organizer'];
  const guests: Guest[] = Array.from({ length: 250 }, (_, i) => {
    const evt = events[i % 5]; // concentrated on active/upcoming top 5 events
    const cat = guestCats[i % guestCats.length];
    const checkedIn = evt.id === 'evt-01' ? i < 32 : false;
    return {
      id: `gst-${String(i + 1).padStart(3, '0')}`,
      refNumber: `GST-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      name: `${firstNames[i % firstNames.length]} ${lastNames[Math.floor(i / firstNames.length) % lastNames.length]}`,
      organization: clients[i % clients.length].companyName,
      designation: cat === 'VIP' ? 'Executive Director' : cat === 'Speaker' ? 'Industry Specialist' : 'Delegate',
      phone: `+91 98410-XX${String(i % 100).padStart(2, '0')}`,
      email: `guest${i + 1}@example.com`,
      category: cat,
      invitationRef: `PASS-${evt.refNumber.slice(-4)}-${String(i + 1).padStart(3, '0')}`,
      invitationStatus: i % 5 === 0 ? 'Not Sent' : 'Sent Manually',
      rsvpStatus: (['Accepted', 'Accepted', 'Accepted', 'Pending', 'Maybe', 'Declined'] as const)[i % 6],
      registrationStatus: 'Registered',
      accompanyingGuests: i % 7 === 0 ? 1 : 0,
      mealPreference: (['Vegetarian', 'Vegetarian', 'Non-Vegetarian', 'Jain', 'Vegan'] as const)[i % 5],
      seatingZone: cat === 'VIP' || cat === 'Speaker' ? 'VIP Zone' : 'Main Delegates',
      tableOrRow: cat === 'VIP' ? `VIP-R${(i % 3) + 1}` : `ROW-${String.fromCharCode(65 + (i % 8))}`,
      seatNumber: `${(i % 20) + 1}`,
      checkedIn,
      checkedInAt: checkedIn ? addDaysISO(NOW, 0, 9, i % 50) : undefined,
      ...baseMeta(evt.branchId, 'Active'),
      status: 'Active',
    };
  });

  // Seating Zones & Assignments
  const seatingZones: SeatingZone[] = [
    { id: 'sz-01', eventId: 'evt-01', name: 'VIP Zone', configuration: 'VIP Rows', rowsOrTables: 3, seatsPerRowOrTable: 10, totalSeats: 30 },
    { id: 'sz-02', eventId: 'evt-01', name: 'Main Delegates', configuration: 'Theatre Seating', rowsOrTables: 8, seatsPerRowOrTable: 20, totalSeats: 160 },
  ];
  const seatAssignments: SeatAssignment[] = [];
  guests.filter((g) => g.eventId === 'evt-01').slice(0, 30).forEach((g, idx) => {
    seatAssignments.push({
      id: `sa-${idx + 1}`,
      eventId: 'evt-01',
      zoneId: g.category === 'VIP' || g.category === 'Speaker' ? 'sz-01' : 'sz-02',
      tableOrRow: g.tableOrRow || 'ROW-A',
      seatNumber: `S-${String(idx + 1).padStart(2, '0')}`,
      guestId: g.id,
      reservedForVip: g.category === 'VIP',
      status: 'Assigned',
    });
  });

  // 17. Equipment Inventory (80 items)
  const equipDefs: [string, string, Equipment['trackingType'], number, number, string][] = [
    ['Line Array Speaker Top Box', 'Audio Systems', 'Quantity', 24, 3500, 'Unit'],
    ['Dual 18" Subwoofer Cabinet', 'Audio Systems', 'Quantity', 16, 4200, 'Unit'],
    ['Digital Audio Mixer 32ch', 'Audio Systems', 'Serialized', 4, 12000, 'Unit'],
    ['Wireless Handheld Microphone', 'Audio Systems', 'Quantity', 32, 950, 'Unit'],
    ['Stage Floor Monitor 15"', 'Audio Systems', 'Quantity', 16, 1800, 'Unit'],
    ['Beam Moving Head Light 280W', 'Lighting Systems', 'Quantity', 36, 2200, 'Unit'],
    ['RGBW PAR LED Wash Light', 'Lighting Systems', 'Quantity', 60, 650, 'Unit'],
    ['Follow Spot 1200W', 'Lighting Systems', 'Serialized', 6, 4500, 'Unit'],
    ['DMX Lighting Console Grand', 'Lighting Systems', 'Serialized', 4, 9500, 'Unit'],
    ['Aluminium Box Truss 3m', 'Lighting Systems', 'Quantity', 40, 1100, 'Length'],
    ['P3 Indoor LED Panel 500×500', 'LED Video Walls', 'Quantity', 240, 850, 'Panel'],
    ['LED Video Processor 4K', 'LED Video Walls', 'Serialized', 6, 8000, 'Unit'],
    ['Laser Projector 10000 Lumens', 'Projectors and Screens', 'Serialized', 8, 11000, 'Unit'],
    ['Fast-Fold Projection Screen 16×9', 'Projectors and Screens', 'Quantity', 10, 3200, 'Unit'],
    ['4K Broadcast Camera Kit', 'Cameras', 'Serialized', 6, 9000, 'Kit'],
    ['Modular Stage Platform 8×4ft', 'Stage Equipment', 'Quantity', 50, 900, 'Deck'],
    ['Acrylic Keynote Podium', 'Stage Equipment', 'Quantity', 8, 2500, 'Unit'],
    ['Silent Generator 125 kVA', 'Generators', 'Serialized', 3, 22000, 'Unit'],
    ['Power Distribution Box 63A', 'Electrical Equipment', 'Quantity', 12, 2400, 'Unit'],
    ['Banquet Round Table 6ft', 'Furniture', 'Quantity', 80, 450, 'Unit'],
    ['Tiffany Banquet Chair', 'Furniture', 'Quantity', 600, 120, 'Unit'],
    ['Queue Manager Stanchion Post', 'Registration Equipment', 'Quantity', 80, 180, 'Unit'],
    ['Two-Way Walkie Talkie Radio', 'Communication Equipment', 'Quantity', 45, 300, 'Unit'],
    ['Backdrop MS Frame 12×8ft', 'Decoration Materials', 'Quantity', 20, 1500, 'Frame'],
  ];

  const equipment: Equipment[] = Array.from({ length: 80 }, (_, i) => {
    const base = equipDefs[i % equipDefs.length];
    const variant = i >= equipDefs.length ? ` MK-${Math.floor(i / equipDefs.length) + 1}` : '';
    const total = base[3] + (i % 4) * 2;
    const maint = i % 11 === 0 ? 2 : 0;
    const dmg = i % 17 === 0 ? 1 : 0;
    const serviceable = Math.max(0, total - maint - dmg);
    return {
      id: `eqp-${String(i + 1).padStart(2, '0')}`,
      refNumber: `EQP-${String(i + 1).padStart(4, '0')}`,
      name: `${base[0]}${variant}`,
      category: base[1],
      trackingType: base[2],
      brand: ['L-Acoustics', 'Shure', 'Chauvet', 'Barco', 'Sony', 'Yamaha', 'Kirloskar', 'Generic Pro'][i % 8],
      model: `PRO-${200 + i}`,
      assetTag: base[2] === 'Serialized' ? `POEAGE-AST-${1000 + i}` : undefined,
      serialNumbers: base[2] === 'Serialized' ? Array.from({ length: total }, (_, k) => `SN-${1000 + i}-${k + 1}`) : undefined,
      totalQuantity: total,
      serviceableQuantity: serviceable,
      maintenanceQuantity: maint,
      damagedQuantity: dmg,
      unit: base[5],
      purchaseDate: dateOnlyISO(NOW, -400 + i * 3),
      purchaseCostPaise: toPaise(base[4] * 18),
      internalRatePaise: toPaise(Math.round(base[4] * 0.6)),
      externalRentalRatePaise: toPaise(base[4]),
      warehouseId: warehouses[i % warehouses.length].id,
      storageLocation: `Rack ${String.fromCharCode(65 + (i % 6))}-${(i % 10) + 1}`,
      condition: maint > 0 ? 'Fair' : 'Good',
      minStockThreshold: 2,
      maintenanceIntervalDays: 90,
      ...baseMeta('br-cbe', maint > 0 ? 'Under Maintenance' : 'Available'),
      status: maint > 0 ? 'Under Maintenance' : 'Available',
    };
  });

  // 18. Resource Reservations (60) — include intentional conflict warnings on pending requests
  const resourceReservations: ResourceReservation[] = Array.from({ length: 60 }, (_, i) => {
    const evt = events[i % 12];
    const eqp = equipment[i % 24];
    const qty = Math.min(eqp.serviceableQuantity, Math.max(1, Math.floor(eqp.serviceableQuantity * 0.35)));
    const isConflict = i === 12 || i === 27 || i === 41;
    const status: ResourceReservation['status'] =
      evt.status === 'Live' ? 'Dispatched' : isConflict ? 'Requested' : i % 4 === 0 ? 'Confirmed' : 'Tentative';
    return {
      id: `res-${String(i + 1).padStart(2, '0')}`,
      refNumber: `RES-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      equipmentId: eqp.id,
      requestedQty: isConflict ? eqp.serviceableQuantity + 4 : qty,
      allocatedQty: isConflict ? 0 : status === 'Confirmed' || status === 'Dispatched' ? qty : 0,
      startDate: evt.setupStart,
      endDate: evt.dismantleEnd,
      setupBufferHours: 6,
      returnBufferHours: 6,
      warehouseId: eqp.warehouseId,
      coordinatorId: 'usr-07',
      purpose: `${evt.name} production`,
      hasConflict: isConflict,
      conflictNote: isConflict ? 'Requested quantity exceeds serviceable stock in this window.' : undefined,
      ...baseMeta(evt.branchId, status),
      status,
    };
  });

  // 19. Dispatches (12) & Returns (8)
  const dispatches: EquipmentDispatch[] = Array.from({ length: 12 }, (_, i) => {
    const evt = events[i % 6];
    const eqp = equipment[i % 12];
    const qty = Math.max(2, Math.min(6, eqp.serviceableQuantity));
    const retState: EquipmentDispatch['status'] = i < 4 ? 'Dispatched' : i < 7 ? 'Partially Returned' : 'Returned';
    return {
      id: `dsp-${String(i + 1).padStart(2, '0')}`,
      refNumber: `DSP-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      warehouseId: eqp.warehouseId,
      dispatchDate: addDaysISO(NOW, -2 + (i % 4), 7, 0),
      expectedReturnDate: addDaysISO(NOW, 1 + (i % 5), 14, 0),
      driverName: `Driver ${['Murugan', 'Ramesh', 'Siva', 'Bala'][i % 4]}`,
      responsibleCrewId: 'usr-07',
      items: [
        {
          equipmentId: eqp.id,
          equipmentName: eqp.name,
          reservedQty: qty,
          dispatchedQty: qty,
          returnedGoodQty: retState === 'Returned' ? qty : retState === 'Partially Returned' ? Math.floor(qty / 2) : 0,
          returnedDamagedQty: 0,
          missingQty: 0,
          conditionAtDispatch: 'Good',
        },
      ],
      ...baseMeta(evt.branchId, retState),
      status: retState,
    };
  });

  const equipmentReturns: EquipmentReturn[] = dispatches.slice(4, 12).map((d, i) => ({
    id: `rtn-${String(i + 1).padStart(2, '0')}`,
    refNumber: `RTN-2026-${String(i + 1).padStart(4, '0')}`,
    dispatchId: d.id,
    eventId: d.eventId,
    returnDate: addDaysISO(NOW, -(i % 3), 15, 0),
    receivedById: 'usr-07',
    items: d.items.map((it) => ({
      equipmentId: it.equipmentId,
      equipmentName: it.equipmentName,
      returnedQty: it.returnedGoodQty,
      goodQty: it.returnedGoodQty,
      damagedQty: 0,
      missingQty: 0,
      inspectionNotes: 'Checked in good condition.',
    })),
    ...baseMeta(d.branchId, 'Completed'),
    status: 'Completed',
  }));

  // 20. Maintenance (10)
  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 10 }, (_, i) => ({
    id: `mnt-${String(i + 1).padStart(2, '0')}`,
    refNumber: `MNT-2026-${String(i + 1).padStart(4, '0')}`,
    equipmentId: equipment[i * 3].id,
    quantityAffected: 1,
    maintenanceType: (['Preventive', 'Corrective', 'Calibration', 'Inspection'] as const)[i % 4],
    problemDescription: i % 2 === 0 ? 'Scheduled 90-day preventive calibration' : 'Power connector replacement required',
    reportedById: 'usr-07',
    reportedDate: dateOnlyISO(NOW, -10 + i),
    scheduledStart: addDaysISO(NOW, -2 + i),
    expectedCompletion: addDaysISO(NOW, 3 + i),
    priority: (['Low', 'Medium', 'High', 'Urgent'] as const)[i % 4],
    technicianName: 'R. Selvakumar',
    estimatedCostPaise: toPaise(4500 + i * 800),
    actualCostPaise: i < 4 ? toPaise(4800 + i * 700) : 0,
    ...baseMeta('br-cbe', i < 4 ? 'Completed' : i < 7 ? 'In Progress' : 'Scheduled'),
    status: i < 4 ? 'Completed' : i < 7 ? 'In Progress' : 'Scheduled',
  }));

  // 21. Vehicles (10) & Trips (15)
  const vehicles: Vehicle[] = Array.from({ length: 10 }, (_, i) => ({
    id: `veh-${String(i + 1).padStart(2, '0')}`,
    refNumber: `VEH-${String(i + 1).padStart(4, '0')}`,
    name: `Poeage Fleet ${i + 1}`,
    vehicleType: (['Mini Truck', 'Cargo Van', 'Medium Goods Vehicle', 'Pickup Vehicle', 'Staff Car', 'Tempo Traveller'] as const)[i % 6],
    registrationRef: `TN-38-XX-${1000 + i}`,
    capacity: i % 2 === 0 ? '3.5 Ton' : '1.5 Ton',
    assignedDriver: ['Murugan K', 'Ramesh P', 'Siva S', 'Bala M', 'Saravanan R'][i % 5],
    ownershipType: i < 6 ? 'Owned' : 'Vendor',
    ...baseMeta('br-cbe', i < 3 ? 'In Transit' : 'Available'),
    status: i < 3 ? 'In Transit' : 'Available',
  }));

  const transportTrips: TransportTrip[] = Array.from({ length: 15 }, (_, i) => ({
    id: `trp-${String(i + 1).padStart(2, '0')}`,
    refNumber: `TRP-2026-${String(i + 1).padStart(4, '0')}`,
    eventId: events[i % 10].id,
    purpose: i % 2 === 0 ? 'Audio & LED Load-In' : 'Crew Shuttle',
    vehicleId: vehicles[i % vehicles.length].id,
    driverName: vehicles[i % vehicles.length].assignedDriver,
    pickupLocation: 'Coimbatore Central Depot',
    deliveryLocation: venues.find((v) => v.id === events[i % 10].venueId)?.name || 'Event Venue',
    scheduledDeparture: addDaysISO(NOW, -1 + (i % 6), 6, 0),
    scheduledArrival: addDaysISO(NOW, -1 + (i % 6), 8, 30),
    loadDescription: 'Flight cases, cables, stage decks & rigs',
    estimatedCostPaise: toPaise(6500 + (i % 5) * 1500),
    actualCostPaise: i < 6 ? toPaise(6800 + (i % 5) * 1400) : 0,
    ...baseMeta('br-cbe', i < 6 ? 'Completed' : i < 9 ? 'In Transit' : 'Planned'),
    status: i < 6 ? 'Completed' : i < 9 ? 'In Transit' : 'Planned',
  }));

  // 22. Vendors (35)
  const vCatList = ['Catering', 'Audio Production', 'Lighting Production', 'LED Display Rental', 'Stage Fabrication', 'Decoration', 'Photography', 'Entertainment', 'Security Staffing', 'Transportation', 'Printing and Branding', 'Power and Generator Rental'];
  const vendors: Vendor[] = Array.from({ length: 35 }, (_, i) => ({
    id: `vdr-${String(i + 1).padStart(2, '0')}`,
    refNumber: `VDR-${String(i + 1).padStart(4, '0')}`,
    name: `${['Kovai', 'Southern', 'Classic', 'Apex', 'Royal', 'Metro', 'Shree'][i % 7]} ${vCatList[i % vCatList.length]}`,
    businessName: `${['Kovai', 'Southern', 'Classic', 'Apex', 'Royal', 'Metro', 'Shree'][i % 7]} ${vCatList[i % vCatList.length]} Pvt Ltd`,
    categories: [vCatList[i % vCatList.length]],
    contactPerson: `Vendor Lead ${i + 1}`,
    phone: `+91 94430-XX${String(10 + i).padStart(2, '0')}`,
    email: `vendor${i + 1}@example.com`,
    address: `${30 + i} Industrial Road, Coimbatore`,
    city: ['Coimbatore', 'Chennai', 'Erode', 'Salem', 'Madurai'][i % 5],
    gstin: `33AABCV${2000 + i}F1Z1`,
    paymentTerms: 'Net 15 Days',
    serviceDescription: `Outsourced ${vCatList[i % vCatList.length].toLowerCase()} services for events.`,
    internalRating: Number((3.8 + (i % 12) * 0.1).toFixed(1)),
    ...baseMeta('br-cbe', i % 5 === 0 ? 'Preferred' : 'Active'),
    status: i % 5 === 0 ? 'Preferred' : 'Active',
  }));

  // 23. Vendor Quotes (20), Bookings (20), Purchase Orders (20), Receipts (15)
  const vendorQuotes: VendorQuote[] = Array.from({ length: 20 }, (_, i) => {
    const base = 60000 + (i % 8) * 25000;
    const tax = Math.round(base * 0.18);
    return {
      id: `vq-${String(i + 1).padStart(2, '0')}`,
      refNumber: `VQ-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: events[i % 10].id,
      vendorId: vendors[i % vendors.length].id,
      requirementRef: `REQ-${100 + Math.floor(i / 2)}`,
      serviceTitle: vendors[i % vendors.length].categories[0],
      quantity: 1,
      basePricePaise: toPaise(base),
      additionalChargesPaise: toPaise(5000),
      taxPaise: toPaise(tax),
      grandTotalPaise: toPaise(base + 5000 + tax),
      quoteDate: dateOnlyISO(NOW, -15 + i),
      validUntil: dateOnlyISO(NOW, 15 + i),
      availabilityStatus: 'Available',
      paymentTerms: '30% Advance, 70% Net 15',
      deliveryTerms: 'Load-in 1 day prior',
      selected: i % 3 === 0,
      selectionReason: i % 3 === 0 ? 'Best value and strong internal rating' : undefined,
      ...baseMeta('br-cbe', i % 3 === 0 ? 'Selected' : 'Under Comparison'),
      status: i % 3 === 0 ? 'Selected' : 'Under Comparison',
    };
  });

  const vendorBookings: VendorBooking[] = Array.from({ length: 20 }, (_, i) => {
    const evt = events[i % 12];
    const vdr = vendors[i % vendors.length];
    const amt = 80000 + (i % 7) * 30000;
    const st: VendorBooking['status'] = evt.status === 'Completed' ? 'Service Delivered' : i % 4 === 0 ? 'Pending Confirmation' : 'Confirmation Recorded';
    return {
      id: `vb-${String(i + 1).padStart(2, '0')}`,
      refNumber: `VBK-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      vendorId: vdr.id,
      serviceTitle: vdr.categories[0],
      serviceDescription: `${vdr.categories[0]} package for ${evt.name}`,
      quantity: 1,
      serviceStart: evt.setupStart,
      serviceEnd: evt.endDate,
      coordinatorId: evt.eventManagerId,
      agreedAmountPaise: toPaise(amt),
      advanceRequiredPaise: toPaise(Math.round(amt * 0.3)),
      arrivedAt: evt.status === 'Live' ? addDaysISO(NOW, 0, 7, 30) : undefined,
      ...baseMeta(evt.branchId, st),
      status: st,
    };
  });

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 20 }, (_, i) => {
    const evt = events[i % 14];
    const vdr = vendors[(i + 3) % vendors.length];
    const items = [makeLineItem(`poi-${i}`, vdr.categories[0], `${vdr.categories[0]} supply for ${evt.name}`, 1, 'Lot', 75000 + i * 9000)];
    const totals = calculateDocumentTotals(items);
    const st: PurchaseOrder['status'] = i < 6 ? 'Received' : i < 12 ? 'Ordered Manually' : i < 16 ? 'Approved' : 'Pending Approval';
    return {
      id: `po-${String(i + 1).padStart(2, '0')}`,
      refNumber: `PO-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      vendorId: vdr.id,
      warehouseId: 'wh-cbe',
      purchaseType: (['Equipment Rental', 'Vendor Services', 'Consumable Materials', 'Event Branding Materials'] as const)[i % 4],
      issueDate: dateOnlyISO(NOW, -20 + i),
      expectedDelivery: dateOnlyISO(NOW, -5 + i),
      items,
      ...totals,
      deliveryChargesPaise: 0,
      totalAmountPaise: totals.grandTotalPaise,
      receivedAmountPaise: st === 'Received' ? totals.grandTotalPaise : 0,
      paymentTerms: 'Net 15 Days',
      ...baseMeta(evt.branchId, st),
      status: st,
    };
  });

  const goodsReceipts: GoodsReceipt[] = purchaseOrders.slice(0, 15).map((po, i) => ({
    id: `grn-${String(i + 1).padStart(2, '0')}`,
    refNumber: `GRN-2026-${String(i + 1).padStart(4, '0')}`,
    receiptType: i % 2 === 0 ? 'Goods' : 'Service',
    purchaseOrderId: po.id,
    vendorId: po.vendorId,
    eventId: po.eventId,
    warehouseId: 'wh-cbe',
    receiptDate: dateOnlyISO(NOW, -10 + i),
    itemDescription: po.items[0]?.description || 'Event supplies',
    orderedQty: 1,
    receivedQty: 1,
    acceptedQty: 1,
    rejectedQty: 0,
    receivedById: 'usr-07',
    inspectionNotes: 'Accepted per PO specification.',
    ...baseMeta(po.branchId, 'Accepted'),
    status: 'Accepted',
  }));

  // 24. Employees (30) & Freelancers (25)
  const designations = ['Event Manager', 'Production Manager', 'Event Coordinator', 'Sound Engineer', 'Lighting Technician', 'LED Technician', 'Stage Supervisor', 'Logistics Coordinator', 'Registration Executive', 'General Crew Member'];
  const employees: Employee[] = Array.from({ length: 30 }, (_, i) => ({
    id: `emp-${String(i + 1).padStart(2, '0')}`,
    refNumber: `EMP-${String(i + 1).padStart(4, '0')}`,
    name: `${firstNames[i % firstNames.length]} ${lastNames[(i * 3) % lastNames.length]}`,
    department: i % 3 === 0 ? 'Event Operations' : i % 3 === 1 ? 'Technical Production' : 'Logistics & Support',
    designation: designations[i % designations.length],
    employmentType: 'Full-Time',
    phone: `+91 97890-XX${String(10 + i).padStart(2, '0')}`,
    email: `emp${i + 1}@example.com`,
    joiningDate: dateOnlyISO(NOW, -700 + i * 20),
    skills: [designations[i % designations.length], 'Event Day Ops'],
    dailyCostRatePaise: toPaise(1800 + (i % 6) * 450),
    hourlyCostRatePaise: toPaise(250 + (i % 6) * 60),
    workingSchedule: '09:30 – 18:30',
    availability: i < 10 ? 'Assigned' : i === 25 ? 'On Leave' : 'Available',
    ...baseMeta(branches[i % branches.length].id, 'Active'),
    status: 'Active',
  }));

  const flrCats = ['Emcee', 'Photographer', 'Videographer', 'Sound Technician', 'Lighting Technician', 'Stagehand', 'Host / Hostess', 'Registration Staff', 'DJ', 'Production Assistant'];
  const freelancers: Freelancer[] = Array.from({ length: 25 }, (_, i) => ({
    id: `flr-${String(i + 1).padStart(2, '0')}`,
    refNumber: `FLR-${String(i + 1).padStart(4, '0')}`,
    name: `${firstNames[(i + 5) % firstNames.length]} ${lastNames[(i + 2) % lastNames.length]}`,
    category: flrCats[i % flrCats.length],
    skills: [flrCats[i % flrCats.length]],
    city: ['Coimbatore', 'Chennai', 'Erode', 'Salem', 'Madurai'][i % 5],
    phone: `+91 99400-XX${String(10 + i).padStart(2, '0')}`,
    email: `freelancer${i + 1}@example.com`,
    hourlyRatePaise: toPaise(450 + (i % 5) * 150),
    dailyRatePaise: toPaise(3000 + (i % 6) * 1200),
    paymentTerms: 'Net 7 Days post-event',
    internalRating: Number((4.0 + (i % 10) * 0.1).toFixed(1)),
    availability: i < 6 ? 'Booked' : 'Available',
    ...baseMeta('br-cbe', 'Active'),
    status: 'Active',
  }));

  // 25. Crew Assignments (50), Attendance (40), Timesheets (30), Staff Payments (15)
  const crewAssignments: CrewAssignment[] = Array.from({ length: 50 }, (_, i) => {
    const evt = events[i % 10];
    const isEmp = i % 2 === 0;
    const person = isEmp ? employees[i % employees.length] : freelancers[i % freelancers.length];
    const role = isEmp ? (person as Employee).designation : (person as Freelancer).category;
    const rate = isEmp ? (person as Employee).dailyCostRatePaise : (person as Freelancer).dailyRatePaise;
    const st: CrewAssignment['status'] = evt.status === 'Live' ? 'On Duty' : evt.status === 'Completed' ? 'Completed' : 'Confirmed Internally';
    return {
      id: `ca-${String(i + 1).padStart(2, '0')}`,
      refNumber: `CRW-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      personType: isEmp ? 'Employee' : 'Freelancer',
      personId: person.id,
      personName: person.name,
      roleTitle: role,
      phase: 'Event Execution',
      shiftStart: evt.startDate,
      shiftEnd: evt.endDate,
      reportingLocation: venues.find((v) => v.id === evt.venueId)?.name || 'Main Venue',
      rateSnapshotPaise: rate,
      rateType: 'Daily',
      breakMinutes: 60,
      hasConflict: i === 48,
      conflictNote: i === 48 ? 'Potential overlapping shift window detected.' : undefined,
      ...baseMeta(evt.branchId, st),
      status: st,
    };
  });

  const attendance: AttendanceRecord[] = crewAssignments.slice(0, 40).map((ca, i) => ({
    id: `att-${String(i + 1).padStart(2, '0')}`,
    date: dateOnlyISO(NOW, -(i % 7)),
    personType: ca.personType,
    personId: ca.personId,
    personName: ca.personName,
    eventId: ca.eventId,
    assignmentId: ca.id,
    scheduledCheckIn: '08:30',
    actualCheckIn: i % 10 === 0 ? '08:50' : '08:25',
    actualCheckOut: '18:30',
    breakMinutes: 60,
    ...baseMeta(ca.branchId, i % 10 === 0 ? 'Late' : 'Present'),
    status: i % 10 === 0 ? 'Late' : 'Present',
  }));

  const timesheets: TimesheetRecord[] = crewAssignments.slice(0, 30).map((ca, i) => ({
    id: `ts-${String(i + 1).padStart(2, '0')}`,
    refNumber: `TS-2026-${String(i + 1).padStart(4, '0')}`,
    personType: ca.personType,
    personId: ca.personId,
    personName: ca.personName,
    eventId: ca.eventId,
    assignmentId: ca.id,
    workDate: dateOnlyISO(NOW, -(i % 10)),
    actualHours: 9,
    approvedHours: 8,
    additionalHours: 1,
    rateType: 'Daily',
    rateSnapshotPaise: ca.rateSnapshotPaise,
    approvedAmountPaise: ca.rateSnapshotPaise,
    ...baseMeta(ca.branchId, i < 15 ? 'Approved' : 'Submitted'),
    status: i < 15 ? 'Approved' : 'Submitted',
  }));

  const staffPayments: StaffPayment[] = timesheets.slice(0, 15).map((ts, i) => ({
    id: `sp-${String(i + 1).padStart(2, '0')}`,
    refNumber: `SPY-2026-${String(i + 1).padStart(4, '0')}`,
    personType: ts.personType,
    personId: ts.personId,
    personName: ts.personName,
    eventId: ts.eventId,
    workPeriod: `${ts.workDate}`,
    timesheetIds: [ts.id],
    approvedAmountPaise: ts.approvedAmountPaise,
    adjustmentsPaise: 0,
    paidPaise: i < 10 ? ts.approvedAmountPaise : 0,
    paymentMethod: 'Bank Transfer Recorded',
    paymentDate: i < 10 ? dateOnlyISO(NOW, -2) : undefined,
    transactionRef: i < 10 ? `DEMO-SP-${5000 + i}` : undefined,
    ...baseMeta(ts.branchId, i < 10 ? 'Paid Recorded' : 'Approved'),
    status: i < 10 ? 'Paid Recorded' : 'Approved',
  }));

  // 26. Event Budgets (20)
  const eventBudgets: EventBudget[] = events.slice(0, 20).map((evt, i) => {
    const total = evt.approvedBudgetPaise;
    const isDone = evt.status === 'Completed';
    const items = [
      { id: `bi-${i}-1`, category: 'Venue', description: 'Venue rental & power', plannedQty: 1, plannedUnitRatePaise: Math.round(total * 0.25), originalBudgetPaise: Math.round(total * 0.25), revisedBudgetPaise: Math.round(total * 0.25), committedPaise: Math.round(total * 0.25), actualRecognizedPaise: isDone ? Math.round(total * 0.24) : Math.round(total * 0.12), estimatedUncommittedPaise: 0 },
      { id: `bi-${i}-2`, category: 'Production', description: 'Stage, truss & fabrication', plannedQty: 1, plannedUnitRatePaise: Math.round(total * 0.25), originalBudgetPaise: Math.round(total * 0.25), revisedBudgetPaise: Math.round(total * 0.27), committedPaise: Math.round(total * 0.22), actualRecognizedPaise: isDone ? Math.round(total * 0.26) : Math.round(total * 0.10), estimatedUncommittedPaise: isDone ? 0 : Math.round(total * 0.04) },
      { id: `bi-${i}-3`, category: 'Audio Equipment', description: 'Sound & mics', plannedQty: 1, plannedUnitRatePaise: Math.round(total * 0.18), originalBudgetPaise: Math.round(total * 0.18), revisedBudgetPaise: Math.round(total * 0.18), committedPaise: Math.round(total * 0.15), actualRecognizedPaise: isDone ? Math.round(total * 0.17) : Math.round(total * 0.08), estimatedUncommittedPaise: 0 },
      { id: `bi-${i}-4`, category: 'Crew', description: 'Staff & freelancers', plannedQty: 1, plannedUnitRatePaise: Math.round(total * 0.17), originalBudgetPaise: Math.round(total * 0.17), revisedBudgetPaise: Math.round(total * 0.17), committedPaise: Math.round(total * 0.15), actualRecognizedPaise: isDone ? Math.round(total * 0.16) : Math.round(total * 0.06), estimatedUncommittedPaise: 0 },
      { id: `bi-${i}-5`, category: 'Contingency', description: 'Buffer allowance', plannedQty: 1, plannedUnitRatePaise: Math.round(total * 0.15), originalBudgetPaise: Math.round(total * 0.15), revisedBudgetPaise: Math.round(total * 0.13), committedPaise: 0, actualRecognizedPaise: isDone ? Math.round(total * 0.05) : 0, estimatedUncommittedPaise: 0 },
    ];
    return {
      id: `bud-${String(i + 1).padStart(2, '0')}`,
      refNumber: `BUD-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      version: 1,
      items,
      totalOriginalPaise: items.reduce((s, x) => s + x.originalBudgetPaise, 0),
      totalRevisedPaise: items.reduce((s, x) => s + x.revisedBudgetPaise, 0),
      approvedAt: i < 16 ? TS : undefined,
      ...baseMeta(evt.branchId, i < 16 ? 'Approved' : 'Submitted'),
      status: i < 16 ? 'Approved' : 'Submitted',
    };
  });

  // 27. Invoices (40) & Client Payments (35)
  const invoices: Invoice[] = Array.from({ length: 40 }, (_, i) => {
    const evt = events[i % 25];
    const cli = clients.find((c) => c.id === evt.clientId) || clients[0];
    const portion = i % 2 === 0 ? 0.5 : 0.45;
    const baseAmount = Math.round((evt.contractValuePaise / 100) * portion);
    const items = [makeLineItem(`ii-${i}`, 'Event planning', `${evt.name} — ${i % 2 === 0 ? 'Advance / Milestone 1' : 'Execution Milestone 2'}`, 1, 'Milestone', baseAmount)];
    const totals = calculateDocumentTotals(items);
    const isCompleted = evt.status === 'Completed';
    const isOverdue = !isCompleted && i % 7 === 3;
    const status: Invoice['status'] =
      isCompleted ? 'Paid' : isOverdue ? 'Overdue' : i % 5 === 0 ? 'Partially Paid' : i % 6 === 0 ? 'Draft' : 'Issued';
    return {
      id: `inv-${String(i + 1).padStart(2, '0')}`,
      refNumber: `INV-2026-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      eventId: evt.id,
      invoiceType: i % 2 === 0 ? 'Advance Invoice' : 'Milestone Invoice',
      billingAddressSnapshot: `${cli.billingAddress}, ${cli.city}, ${cli.state} ${cli.postalCode}`,
      issueDate: dateOnlyISO(NOW, -45 + i),
      dueDate: isOverdue ? dateOnlyISO(NOW, -8) : dateOnlyISO(NOW, 12 + (i % 15)),
      paymentMilestone: i % 2 === 0 ? 'Milestone 1 (50%)' : 'Milestone 2 (45%)',
      items,
      ...totals,
      additionalChargesPaise: 0,
      terms: 'Illustrative demo invoice — not a statutory tax invoice.',
      ...baseMeta(evt.branchId, status),
      status,
    };
  });

  const clientPayments: ClientPayment[] = [];
  invoices.forEach((inv, i) => {
    if (inv.status === 'Paid') {
      clientPayments.push({
        id: `cp-${String(clientPayments.length + 1).padStart(2, '0')}`,
        refNumber: `PAY-2026-${String(clientPayments.length + 1).padStart(4, '0')}`,
        clientId: inv.clientId,
        eventId: inv.eventId,
        recordedDate: dateOnlyISO(NOW, -15 + (i % 12)),
        amountPaise: inv.grandTotalPaise,
        paymentMethod: (['Bank Transfer Recorded', 'UPI Recorded', 'Cheque Recorded'] as const)[i % 3],
        transactionRef: `DEMO-UTR-${80000 + i}`,
        receivedById: 'usr-08',
        allocations: [{ targetId: inv.id, amountPaise: inv.grandTotalPaise }],
        remarks: 'Demo recorded receipt — no real transaction occurred.',
        ...baseMeta(inv.branchId, 'Recorded'),
        status: 'Recorded',
      });
    } else if (inv.status === 'Partially Paid') {
      const part = Math.round(inv.grandTotalPaise * 0.45);
      clientPayments.push({
        id: `cp-${String(clientPayments.length + 1).padStart(2, '0')}`,
        refNumber: `PAY-2026-${String(clientPayments.length + 1).padStart(4, '0')}`,
        clientId: inv.clientId,
        eventId: inv.eventId,
        recordedDate: dateOnlyISO(NOW, -5),
        amountPaise: part,
        paymentMethod: 'Bank Transfer Recorded',
        transactionRef: `DEMO-UTR-${90000 + i}`,
        receivedById: 'usr-08',
        allocations: [{ targetId: inv.id, amountPaise: part }],
        remarks: 'Partial milestone receipt recorded.',
        ...baseMeta(inv.branchId, 'Recorded'),
        status: 'Recorded',
      });
    }
  });

  // 28. Expenses (80)
  const expCats = ['Venue', 'Equipment Rental', 'Catering', 'Fuel', 'Transportation', 'Employee Allowance', 'Freelancer Cost', 'Printing', 'Decoration', 'Consumables', 'Food for Crew', 'Production Supplies'];
  const expenses: Expense[] = Array.from({ length: 80 }, (_, i) => {
    const evt = events[i % 25];
    const amt = 8000 + (i % 12) * 7500;
    const appSt: Expense['approvalStatus'] = i % 9 === 0 ? 'Submitted' : 'Approved';
    return {
      id: `exp-${String(i + 1).padStart(2, '0')}`,
      refNumber: `EXP-2026-${String(i + 1).padStart(4, '0')}`,
      eventId: evt.id,
      category: expCats[i % expCats.length],
      description: `${expCats[i % expCats.length]} operational expense — ${evt.name}`,
      vendorOrPerson: vendors[i % vendors.length].name,
      amountPaise: toPaise(amt),
      expenseDate: dateOnlyISO(NOW, -60 + (i % 55)),
      paymentMethod: (['UPI Recorded', 'Bank Transfer Recorded', 'Cash Recorded'] as const)[i % 3],
      receiptRef: `RCPT-${2000 + i}`,
      submittedById: demoUsers[i % demoUsers.length].id,
      approvalStatus: appSt,
      paymentStatus: appSt === 'Approved' ? 'Paid Recorded' : 'Unpaid',
      ...baseMeta(evt.branchId, appSt),
    };
  });

  // 29. Vendor Bills (30) & Vendor Payments (20)
  const vendorBills: VendorBill[] = Array.from({ length: 30 }, (_, i) => {
    const evt = events[i % 25];
    const vdr = vendors[i % vendors.length];
    const sub = toPaise(45000 + (i % 10) * 18000);
    const tax = Math.round(sub * 0.18);
    const st: VendorBill['status'] = i < 14 ? 'Paid' : i < 20 ? 'Partially Paid' : i < 26 ? 'Approved' : 'Under Review';
    return {
      id: `vb-${String(i + 1).padStart(2, '0')}`,
      refNumber: `BILL-2026-${String(i + 1).padStart(4, '0')}`,
      vendorId: vdr.id,
      eventId: evt.id,
      purchaseOrderId: purchaseOrders[i]?.id,
      billDate: dateOnlyISO(NOW, -35 + i),
      dueDate: dateOnlyISO(NOW, -5 + i),
      description: `${vdr.categories[0]} bill for ${evt.name}`,
      subtotalPaise: sub,
      taxPaise: tax,
      totalAmountPaise: sub + tax,
      ...baseMeta(evt.branchId, st),
      status: st,
    };
  });

  const vendorPayments: VendorPayment[] = [];
  vendorBills.slice(0, 20).forEach((b, i) => {
    const amt = b.status === 'Paid' ? b.totalAmountPaise : Math.round(b.totalAmountPaise * 0.5);
    vendorPayments.push({
      id: `vp-${String(i + 1).padStart(2, '0')}`,
      refNumber: `VPAY-2026-${String(i + 1).padStart(4, '0')}`,
      vendorId: b.vendorId,
      eventId: b.eventId,
      recordedDate: dateOnlyISO(NOW, -10 + (i % 8)),
      amountPaise: amt,
      paymentMethod: 'Bank Transfer Recorded',
      transactionRef: `DEMO-VP-${7000 + i}`,
      recordedById: 'usr-08',
      allocations: [{ targetId: b.id, amountPaise: amt }],
      ...baseMeta(b.branchId, 'Recorded'),
      status: 'Recorded',
    });
  });

  // 30. Post-Event Reviews (10)
  const eventReviews: EventReview[] = events.filter((e) => e.status === 'Completed').slice(0, 10).map((evt, i) => ({
    id: `rev-${String(i + 1).padStart(2, '0')}`,
    eventId: evt.id,
    actualAttendees: Math.round(evt.expectedGuests * 0.94),
    clientFeedbackSummary: 'Highly appreciative of stage production, timely run of show, and courteous crew.',
    overallScore: 4 + (i % 2),
    scheduleScore: 5,
    resourceScore: 4,
    vendorScore: 4,
    teamScore: 5,
    majorIssues: 'Minor registration queue peak during opening 15 minutes.',
    lessonsLearned: 'Deploy one extra check-in tablet for events exceeding 450 delegates.',
    recommendations: 'Standardize pre-event QR badge preview communication.',
    completionDate: dateOnlyISO(NOW, -5 - i * 4),
    reviewedById: 'usr-03',
    closureChecklist: [
      { label: 'Event program completed', completed: true },
      { label: 'Equipment returned & inspected', completed: true },
      { label: 'Vendor bills reviewed', completed: true },
      { label: 'Final invoice issued', completed: true },
    ],
    ...baseMeta(evt.branchId, 'Completed'),
    status: 'Completed',
  }));

  // 31. Documents (12)
  const documents: DocumentRecord[] = events.slice(0, 12).map((evt, i) => ({
    id: `doc-${String(i + 1).padStart(2, '0')}`,
    refNumber: `DOC-${String(i + 1).padStart(4, '0')}`,
    title: `${evt.name} — ${['Event Brief', 'Run Sheet', 'Production Plan', 'Venue Contract'][i % 4]}`,
    category: ['Client Briefs', 'Run Sheets', 'Production Plans', 'Contracts'][i % 4],
    eventId: evt.id,
    clientId: evt.clientId,
    fileName: `${evt.refNumber.toLowerCase()}-doc.pdf`,
    fileType: 'application/pdf',
    fileSizeBytes: 245000 + i * 18500,
    version: 1,
    uploadedBy: 'Aravind Krishnan',
    description: 'Demonstration metadata document record.',
    ...baseMeta(evt.branchId, 'Active'),
    status: 'Active',
  }));

  // 32. Notifications (18)
  const notifications: NotificationItem[] = [
    { id: 'ntf-1', dedupeKey: 'live-evt-01', title: 'Event Live Today: Kongu Business Leadership Summit', message: 'CODISSIA Trade Fair Complex — 1,200 expected guests. Live Event Control is active.', category: 'Event Reminder', priority: 'Urgent', linkPath: '/live-event', isRead: false, createdAt: addDaysISO(NOW, 0, 8, 0) },
    { id: 'ntf-2', dedupeKey: 'conflict-res-13', title: 'Equipment Conflict Detected', message: 'RES-2026-0013 requests quantity exceeding serviceable stock.', category: 'Equipment Conflict', priority: 'High', linkPath: '/resources/planner', isRead: false, createdAt: addDaysISO(NOW, 0, 9, 10) },
    { id: 'ntf-3', dedupeKey: 'inc-02', title: 'Open Incident: Registration queue buildup', message: 'High severity incident logged at Lobby Gate A.', category: 'Operational Incident', priority: 'High', linkPath: '/live-event', isRead: false, createdAt: addDaysISO(NOW, 0, 10, 15) },
    { id: 'ntf-4', dedupeKey: 'overdue-inv-4', title: 'Overdue Client Invoice Alert', message: 'INV-2026-0004 is past due date. Follow up with accounts.', category: 'Overdue Invoice', priority: 'High', linkPath: '/finance/invoices', isRead: false, createdAt: addDaysISO(NOW, -1, 14, 0) },
    { id: 'ntf-5', dedupeKey: 'task-overdue', title: 'Overdue Planning Tasks', message: 'Multiple tasks for upcoming events are past due date.', category: 'Task Deadline', priority: 'Medium', linkPath: '/tasks', isRead: false, createdAt: addDaysISO(NOW, -1, 11, 0) },
    { id: 'ntf-6', dedupeKey: 'maint-05', title: 'Equipment Maintenance In Progress', message: '3 assets currently undergoing servicing/calibration.', category: 'Maintenance Reminder', priority: 'Medium', linkPath: '/maintenance', isRead: true, createdAt: addDaysISO(NOW, -2, 10, 0) },
    { id: 'ntf-7', dedupeKey: 'vdr-pending', title: 'Pending Vendor Confirmations', message: '5 vendor bookings awaiting manual confirmation.', category: 'Vendor Confirmation', priority: 'Medium', linkPath: '/vendor-bookings', isRead: true, createdAt: addDaysISO(NOW, -2, 16, 0) },
    { id: 'ntf-8', dedupeKey: 'dsp-pending', title: 'Pending Equipment Returns', message: '4 dispatched equipment lots awaiting return check-in.', category: 'Outstanding Equipment Return', priority: 'Medium', linkPath: '/dispatch', isRead: false, createdAt: addDaysISO(NOW, -1, 17, 0) },
    { id: 'ntf-9', dedupeKey: 'bud-pending', title: 'Budgets Awaiting Approval', message: '4 event budgets are submitted and pending approval.', category: 'Pending Approval', priority: 'Medium', linkPath: '/finance/budgets', isRead: true, createdAt: addDaysISO(NOW, -3, 12, 0) },
    { id: 'ntf-10', dedupeKey: 'crw-conflict', title: 'Crew Shift Overlap Warning', message: '1 crew assignment has a potential overlapping shift.', category: 'Crew Conflict', priority: 'High', linkPath: '/crew/schedule', isRead: false, createdAt: addDaysISO(NOW, -1, 15, 30) },
  ];

  // 33. Activity Logs
  const activityLogs: ActivityLog[] = [
    { id: 'act-1', timestamp: addDaysISO(NOW, 0, 8, 5), userId: 'usr-01', userName: USER, module: 'System', recordRef: 'DB-SEED', actionType: 'Initialize', summary: 'Initialized Poeage Event ERP local demonstration database.' },
    { id: 'act-2', timestamp: addDaysISO(NOW, 0, 9, 0), userId: 'usr-03', userName: 'Priya Dharshini', module: 'Live Event', recordRef: 'EVT-2026-0001', actionType: 'Status Change', summary: 'Switched Kongu Business Leadership Summit to Live status.' },
    { id: 'act-3', timestamp: addDaysISO(NOW, 0, 9, 55), userId: 'usr-11', userName: 'Surya Prakash', module: 'Incidents', recordRef: 'INC-0001', actionType: 'Resolved', summary: 'Resolved wireless mic #3 battery drop on Main Stage.' },
    { id: 'act-4', timestamp: addDaysISO(NOW, -1, 15, 10), userId: 'usr-08', userName: 'Anitha Venkat', module: 'Client Payments', recordRef: 'PAY-2026-0001', actionType: 'Recorded', summary: 'Recorded demonstration milestone payment.' },
  ];

  // 34. Settings
  const settings: AppSettings = {
    id: 'default',
    companyName: 'Poeage Event Planning & Resource Management ERP',
    address: '42 Avinashi Road, Peelamedu, Coimbatore 641004, Tamil Nadu',
    phone: '+91 422-XXXX-101',
    email: 'hello@example.com',
    website: 'https://poeagetechnology.com',
    gstin: '33AABCD0000F1Z5 (Demo)',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd/MM/yyyy',
    defaultTaxRate: 18,
    defaultPaymentTerms: '40% Advance, 40% Pre-Event, 20% Post-Event',
    budgetWarningThresholdPercent: 90,
    expenseApprovalLimitPaise: toPaise(25000),
    setupBufferHours: 6,
    returnBufferHours: 6,
    invoicePrefix: 'INV',
    quotationPrefix: 'QTN',
    pdfFooterNote: 'Demonstration document — fictional data stored locally in this browser.',
    tableDensity: 'comfortable',
    stageProbabilities: {
      New: 10,
      'Requirement Discussion': 25,
      'Proposal Preparation': 40,
      'Quotation Sent': 55,
      Negotiation: 75,
      Approved: 90,
      Won: 100,
    },
  };

  // Seed sequence counters
  const year = NOW.getFullYear();
  const counters = [
    { prefix: `EVT-${year}`, year, current: events.length },
    { prefix: `ENQ-${year}`, year, current: leads.length },
    { prefix: 'CLI', year, current: clients.length },
    { prefix: `QTN-${year}`, year, current: quotations.length },
    { prefix: `CTR-${year}`, year, current: contracts.length },
    { prefix: 'VEN', year, current: venues.length },
    { prefix: 'EQP', year, current: equipment.length },
    { prefix: `RES-${year}`, year, current: resourceReservations.length },
    { prefix: `DSP-${year}`, year, current: dispatches.length },
    { prefix: `RTN-${year}`, year, current: equipmentReturns.length },
    { prefix: 'VDR', year, current: vendors.length },
    { prefix: `PO-${year}`, year, current: purchaseOrders.length },
    { prefix: `GRN-${year}`, year, current: goodsReceipts.length },
    { prefix: 'EMP', year, current: employees.length },
    { prefix: 'FLR', year, current: freelancers.length },
    { prefix: `INV-${year}`, year, current: invoices.length },
    { prefix: `PAY-${year}`, year, current: clientPayments.length },
    { prefix: `EXP-${year}`, year, current: expenses.length },
    { prefix: `BILL-${year}`, year, current: vendorBills.length },
    { prefix: `VPAY-${year}`, year, current: vendorPayments.length },
    { prefix: 'TSK', year, current: eventTasks.length },
    { prefix: 'GST', year, current: guests.length },
    { prefix: 'DOC', year, current: documents.length },
  ];

  // Atomic bulk insert
  await db.transaction(
    'rw',
    [
      db.branches, db.demoUsers, db.clients, db.warehouses, db.venues,
      db.eventTemplates, db.events, db.leads, db.quotations, db.contracts,
      db.eventMilestones, db.eventTasks, db.eventSegments, db.eventIncidents,
      db.eventChangeRequests, db.eventRisks, db.venueReservations, db.floorPlans,
      db.guests, db.seatingZones, db.seatAssignments, db.equipment,
      db.resourceReservations, db.dispatches, db.equipmentReturns,
      db.maintenanceRecords, db.vehicles, db.transportTrips, db.vendors,
      db.vendorQuotes, db.vendorBookings, db.purchaseOrders, db.goodsReceipts,
      db.employees, db.freelancers, db.crewAssignments, db.attendance,
      db.timesheets, db.staffPayments, db.eventBudgets, db.invoices,
      db.clientPayments, db.expenses, db.vendorBills, db.vendorPayments,
      db.eventReviews, db.documents, db.notifications, db.activityLogs,
      db.settings, db.sequenceCounters,
    ],
    async () => {
      await db.branches.bulkPut(branches);
      await db.demoUsers.bulkPut(demoUsers);
      await db.clients.bulkPut(clients);
      await db.warehouses.bulkPut(warehouses);
      await db.venues.bulkPut(venues);
      await db.eventTemplates.bulkPut(eventTemplates);
      await db.events.bulkPut(events);
      await db.leads.bulkPut(leads);
      await db.quotations.bulkPut(quotations);
      await db.contracts.bulkPut(contracts);
      await db.eventMilestones.bulkPut(eventMilestones);
      await db.eventTasks.bulkPut(eventTasks);
      await db.eventSegments.bulkPut(eventSegments);
      await db.eventIncidents.bulkPut(eventIncidents);
      await db.eventChangeRequests.bulkPut(eventChangeRequests);
      await db.eventRisks.bulkPut(eventRisks);
      await db.venueReservations.bulkPut(venueReservations);
      await db.floorPlans.bulkPut(floorPlans);
      await db.guests.bulkPut(guests);
      await db.seatingZones.bulkPut(seatingZones);
      await db.seatAssignments.bulkPut(seatAssignments);
      await db.equipment.bulkPut(equipment);
      await db.resourceReservations.bulkPut(resourceReservations);
      await db.dispatches.bulkPut(dispatches);
      await db.equipmentReturns.bulkPut(equipmentReturns);
      await db.maintenanceRecords.bulkPut(maintenanceRecords);
      await db.vehicles.bulkPut(vehicles);
      await db.transportTrips.bulkPut(transportTrips);
      await db.vendors.bulkPut(vendors);
      await db.vendorQuotes.bulkPut(vendorQuotes);
      await db.vendorBookings.bulkPut(vendorBookings);
      await db.purchaseOrders.bulkPut(purchaseOrders);
      await db.goodsReceipts.bulkPut(goodsReceipts);
      await db.employees.bulkPut(employees);
      await db.freelancers.bulkPut(freelancers);
      await db.crewAssignments.bulkPut(crewAssignments);
      await db.attendance.bulkPut(attendance);
      await db.timesheets.bulkPut(timesheets);
      await db.staffPayments.bulkPut(staffPayments);
      await db.eventBudgets.bulkPut(eventBudgets);
      await db.invoices.bulkPut(invoices);
      await db.clientPayments.bulkPut(clientPayments);
      await db.expenses.bulkPut(expenses);
      await db.vendorBills.bulkPut(vendorBills);
      await db.vendorPayments.bulkPut(vendorPayments);
      await db.eventReviews.bulkPut(eventReviews);
      await db.documents.bulkPut(documents);
      await db.notifications.bulkPut(notifications);
      await db.activityLogs.bulkPut(activityLogs);
      await db.settings.put(settings);
      await db.sequenceCounters.bulkPut(counters);
    },
  );
}

export async function ensureDatabaseSeeded(): Promise<void> {
  const count = await db.events.count();
  if (count === 0) {
    await seedDatabase();
  }
}

export async function resetDemoDatabase(): Promise<void> {
  await db.delete();
  await db.open();
  await seedDatabase();
}
