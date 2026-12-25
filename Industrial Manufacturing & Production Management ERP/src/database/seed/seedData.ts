import { db } from '@/database/db';
import { addDaysISO, nowISO, rupeesToPaise, todayISO } from '@/utils/format';
import { createId, formatSequenceCode } from '@/utils/ids';
import type {
  ManufacturingPlant,
  Department,
  Warehouse,
  ShiftTemplate,
  Employee,
  AttendanceRecord,
  Customer,
  Lead,
  Quotation,
  SalesOrder,
  Product,
  Material,
  BOMHeader,
  RoutingHeader,
  EngineeringDocument,
  EngineeringChangeRequest,
  WorkCentre,
  Machine,
  ProductionPlan,
  ProductionOrder,
  ShopFloorJobCard,
  InventoryBalance,
  StockMovement,
  MaterialReservation,
  MaterialRequest,
  MaterialIssue,
  BatchRecord,
  QualityInspection,
  NonConformanceReport,
  CorrectiveAction,
  ReworkOrder,
  ScrapRecord,
  FinishedGoodsReceipt,
  Supplier,
  PurchaseRequest,
  PurchaseOrder,
  GoodsReceipt,
  SupplierPayment,
  JobWorkOrder,
  MaintenancePlan,
  BreakdownRecord,
  MaintenanceWorkOrder,
  ToolAsset,
  CalibrationRecord,
  DispatchSchedule,
  DeliveryChallan,
  Invoice,
  CustomerPayment,
  Expense,
  LabourAllocation,
  AppDocument,
  AppNotification,
  ActivityLog,
  NumberSequence,
  ApplicationSettings,
} from '@/types/entities';

let seedingPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  const count = await db.plants.count();
  if (count > 0) return;
  if (!seedingPromise) {
    seedingPromise = seedDatabase().finally(() => {
      seedingPromise = null;
    });
  }
  await seedingPromise;
}

export async function seedDatabase(): Promise<void> {
  const ts = nowISO();
  const today = todayISO();

  // Deterministic pseudo-random helper so seeds stay coherent
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

  // 1. Plants
  const plants: ManufacturingPlant[] = [
    { id: createId(), code: 'PLT-CBE', name: 'Coimbatore Precision Plant', city: 'Coimbatore', state: 'Tamil Nadu', managerName: 'Senthil Murugan', operatingHoursPerDay: 16, active: true, createdAt: ts, updatedAt: ts },
    { id: createId(), code: 'PLT-ERD', name: 'Erode Fabrication Unit', city: 'Erode', state: 'Tamil Nadu', managerName: 'Ramesh Babu', operatingHoursPerDay: 16, active: true, createdAt: ts, updatedAt: ts },
    { id: createId(), code: 'PLT-HSR', name: 'Hosur Assembly Works', city: 'Hosur', state: 'Tamil Nadu', managerName: 'Vijayakumar S', operatingHoursPerDay: 8, active: true, createdAt: ts, updatedAt: ts },
  ];

  // 2. Departments
  const deptDefs = [
    ['DEP-PRD', 'Production Operations', plants[0].id, 'Senthil Murugan', 'Core machining, fabrication, and assembly'],
    ['DEP-ENG', 'Engineering & Design', plants[0].id, 'Divya Krishnan', 'BOM, routing, and engineering documentation'],
    ['DEP-QLT', 'Quality Assurance', plants[0].id, 'Anitha Balakrishnan', 'Incoming, in-process, and final inspections'],
    ['DEP-INV', 'Stores & Inventory', plants[1].id, 'Saravanan P', 'Material receipt, storage, and issuance'],
    ['DEP-PRC', 'Procurement', plants[0].id, 'Vigneshwaran S', 'Supplier sourcing and purchasing'],
    ['DEP-MNT', 'Maintenance & Tooling', plants[1].id, 'Aravind Selvam', 'Equipment upkeep and calibration tracking'],
    ['DEP-SLS', 'Sales & Dispatch', plants[2].id, 'Meenakshi Sundaram', 'Order management and dispatch coordination'],
    ['DEP-FIN', 'Finance & Accounts', plants[0].id, 'Lakshmi Narayanan', 'Costing, billing, payables, and receivables'],
  ] as const;
  const departments: Department[] = deptDefs.map(([code, name, plantId, headName, description]) => ({
    id: createId(), code, name, plantId, headName, description, createdAt: ts, updatedAt: ts,
  }));

  // 3. Warehouses
  const whDefs: [string, string, string, Warehouse['type'], string][] = [
    ['WH-RM-ERD', 'Erode Raw Material Store', plants[1].id, 'raw_material', 'Bay A1–A6'],
    ['WH-CP-CBE', 'Coimbatore Components Warehouse', plants[0].id, 'components', 'Rack C1–C12'],
    ['WH-WIP', 'Production WIP Location', plants[0].id, 'wip', 'Shop Floor Buffer'],
    ['WH-QH', 'Quality Hold Area', plants[0].id, 'quality_hold', 'Quarantine Cage Q1'],
    ['WH-FG-CBE', 'Finished Goods Warehouse', plants[0].id, 'finished_goods', 'Dispatch Bay F1–F4'],
    ['WH-TOOL', 'Tool Store', plants[1].id, 'tool_store', 'Crib T1'],
    ['WH-SUB', 'Subcontractor-Held Stock', plants[1].id, 'subcontractor', 'External Job Work Ledger'],
  ];
  const warehouses: Warehouse[] = whDefs.map(([code, name, plantId, type, locationLabel]) => ({
    id: createId(), code, name, plantId, type, locationLabel, active: true, createdAt: ts, updatedAt: ts,
  }));
  const whRM = warehouses[0];
  const whCP = warehouses[1];
  const whQH = warehouses[3];
  const whFG = warehouses[4];

  // 4. Shifts (including overnight)
  const shifts: ShiftTemplate[] = [];
  for (const plant of plants) {
    shifts.push(
      { id: createId(), code: `${plant.code}-A`, name: 'Shift A (Morning)', plantId: plant.id, startTime: '06:00', endTime: '14:00', breakMinutes: 30, availableMinutes: 450, isOvernight: false, workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], createdAt: ts, updatedAt: ts },
      { id: createId(), code: `${plant.code}-B`, name: 'Shift B (Evening)', plantId: plant.id, startTime: '14:00', endTime: '22:00', breakMinutes: 30, availableMinutes: 450, isOvernight: false, workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], createdAt: ts, updatedAt: ts },
      { id: createId(), code: `${plant.code}-C`, name: 'Shift C (Night)', plantId: plant.id, startTime: '22:00', endTime: '06:00', breakMinutes: 30, availableMinutes: 450, isOvernight: true, workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], createdAt: ts, updatedAt: ts }
    );
  }

  // 5. Work Centres
  const wcDefs: [string, string, string, string, number, number, string][] = [
    ['WC-MAT', 'Material Preparation', plants[1].id, departments[3].id, 16, 420, 'Saravanan P'],
    ['WC-CUT', 'Cutting Department', plants[1].id, departments[0].id, 16, 650, 'Murugesan K'],
    ['WC-CNC1', 'CNC Turning Cell', plants[0].id, departments[0].id, 24, 1200, 'Manikandan R'],
    ['WC-CNC2', 'CNC Milling Cell', plants[0].id, departments[0].id, 24, 1450, 'Suresh Babu'],
    ['WC-FAB', 'Fabrication Bay', plants[1].id, departments[0].id, 16, 850, 'Palaniappan T'],
    ['WC-WELD', 'Welding & Joining', plants[1].id, departments[0].id, 16, 920, 'Selvaraj V'],
    ['WC-ASM1', 'Mechanical Assembly', plants[0].id, departments[0].id, 16, 750, 'Prakash M'],
    ['WC-ASM2', 'Equipment Assembly Line', plants[2].id, departments[0].id, 16, 980, 'Vijayakumar S'],
    ['WC-SRF', 'Surface Finishing', plants[1].id, departments[0].id, 12, 700, 'Dinesh Kumar'],
    ['WC-QA', 'Quality Inspection Bay', plants[0].id, departments[2].id, 16, 550, 'Anitha Balakrishnan'],
    ['WC-PKG', 'Packaging & Dispatch Prep', plants[2].id, departments[6].id, 16, 400, 'Gopinath K'],
  ];
  const workCentres: WorkCentre[] = wcDefs.map(([code, name, plantId, departmentId, cap, rate, supervisorName]) => ({
    id: createId(), code, name, plantId, departmentId, shiftHoursPerDay: 8, plannedCapacityHoursPerDay: cap, labourCapacity: randInt(3, 8), hourlyCostPaise: rupeesToPaise(rate), supervisorName, status: 'Active', createdAt: ts, updatedAt: ts,
  }));

  // 6. Machines (22 machines)
  const machineNames: [string, string, number, Machine['status']][] = [
    ['Band Saw MC-01', 'Cutting', 1, 'Recorded In Production'],
    ['Plasma Cutter PC-02', 'Cutting', 1, 'Available'],
    ['Laser Profiler LP-03', 'Cutting', 1, 'Available'],
    ['CNC Turning Centre CT-01', 'CNC Turning', 2, 'Recorded In Production'],
    ['CNC Turning Centre CT-02', 'CNC Turning', 2, 'Allocated'],
    ['CNC Lathe CL-03', 'CNC Turning', 2, 'Available'],
    ['VMC Milling Centre VM-01', 'CNC Milling', 3, 'Recorded In Production'],
    ['VMC Milling Centre VM-02', 'CNC Milling', 3, 'Planned Maintenance'],
    ['Horizontal Machining HM-03', 'CNC Milling', 3, 'Available'],
    ['Press Brake PB-01', 'Fabrication', 4, 'Recorded In Production'],
    ['Plate Rolling PR-02', 'Fabrication', 4, 'Available'],
    ['Shearing Machine SM-03', 'Fabrication', 4, 'Breakdown Reported'],
    ['MIG Welding Station MW-01', 'Welding', 5, 'Recorded In Production'],
    ['TIG Welding Station TW-02', 'Welding', 5, 'Available'],
    ['Robotic Weld Demo RW-03', 'Welding', 5, 'Under Review'],
    ['Assembly Bench AB-01', 'Assembly', 6, 'Recorded In Production'],
    ['Hydraulic Press HP-02', 'Assembly', 6, 'Available'],
    ['Equipment Line EL-01', 'Assembly', 7, 'Recorded In Production'],
    ['Shot Blast Unit SB-01', 'Finishing', 8, 'Available'],
    ['Powder Coat Booth PC-01', 'Finishing', 8, 'Available'],
    ['CMM Inspection Station QA-01', 'Inspection', 9, 'Recorded In Production'],
    ['Packaging Line PK-01', 'Packaging', 10, 'Available'],
  ];
  const machines: Machine[] = machineNames.map(([name, category, wcIdx, status], i) => {
    const wc = workCentres[wcIdx];
    return {
      id: createId(),
      machineCode: formatSequenceCode('MCH', i + 1, 3),
      name,
      category,
      brandPlaceholder: pick(['DemoTech Ind.', 'ApexMach', 'ForgeLine', 'PrecisionWorks']),
      model: `FW-${200 + i * 15}`,
      serialNumber: `SN-DEMO-${1000 + i * 37}`,
      plantId: wc.plantId,
      departmentId: wc.departmentId,
      workCentreId: wc.id,
      commissioningDate: addDaysISO(today, -randInt(200, 1400)),
      shiftAvailabilityHours: 16,
      hourlyCostPaise: wc.hourlyCostPaise,
      docRef: `DOC-MCH-${formatSequenceCode('REF', i + 1, 3)}`,
      maintenanceIntervalDays: pick([30, 60, 90]),
      recordedCondition: status === 'Breakdown Reported' ? 'Needs Review' : status === 'Planned Maintenance' ? 'Watch' : 'Good',
      status,
      statusSource: status === 'Allocated' ? 'schedule' : 'manual',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 7. Employees (24)
  const empNames = [
    ['Karthik Subramanian', 'Administrator', 7],
    ['Rajeshwari Natarajan', 'Managing Director', 0],
    ['Senthil Murugan', 'Plant Manager', 0],
    ['Pradeep Kumar', 'Production Planner', 0],
    ['Manikandan R', 'Production Supervisor', 0],
    ['Divya Krishnan', 'Engineering Coordinator', 1],
    ['Anitha Balakrishnan', 'Quality Inspector', 2],
    ['Saravanan P', 'Inventory Manager', 3],
    ['Vigneshwaran S', 'Purchase Manager', 4],
    ['Aravind Selvam', 'Maintenance Manager', 5],
    ['Meenakshi Sundaram', 'Sales Executive', 6],
    ['Gopinath K', 'Dispatch Coordinator', 6],
    ['Lakshmi Narayanan', 'Accountant', 7],
    ['Suresh Babu', 'Machine Operator', 0],
    ['Murugesan K', 'Machine Operator', 0],
    ['Palaniappan T', 'Fabrication Lead', 0],
    ['Selvaraj V', 'Welding Technician', 0],
    ['Prakash M', 'Assembly Technician', 0],
    ['Dinesh Kumar', 'Surface Finish Operator', 0],
    ['Kavitha S', 'Quality Inspector', 2],
    ['Balaji R', 'Maintenance Technician', 5],
    ['Nandhini P', 'Storekeeper', 3],
    ['Sathish Kumar', 'Machine Operator', 0],
    ['Harish V', 'Assembly Technician', 0],
  ];
  const employees: Employee[] = empNames.map(([name, designation, deptIdx], i) => {
    const dept = departments[deptIdx as number];
    const plantShifts = shifts.filter((s) => s.plantId === dept.plantId);
    return {
      id: createId(),
      empCode: formatSequenceCode('POEAGE-EMP', i + 1, 3),
      name: name as string,
      departmentId: dept.id,
      designation: designation as string,
      plantId: dept.plantId,
      contactPlaceholder: `+91 98XXX XX${String(10 + i).padStart(2, '0')}`,
      email: `${(name as string).toLowerCase().replace(/[^a-z]/g, '.').slice(0, 14)}.demo@example.com`,
      joiningDate: addDaysISO(today, -randInt(180, 1600)),
      shiftId: (plantShifts[i % plantShifts.length] ?? shifts[0]).id,
      skills: [designation as string, 'ERP Demo Operations'],
      experienceYears: randInt(2, 16),
      hourlyCostPaise: rupeesToPaise(randInt(180, 620)),
      managerName: dept.headName,
      status: i === 22 ? 'On Leave' : 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 8. Suppliers (15 including 4 subcontractors)
  const supplierDefs: [string, Supplier['category'], string, string, boolean][] = [
    ['Kovai Steel & Alloys', 'Raw Material Supplier', 'Coimbatore', 'Tamil Nadu', true],
    ['Erode Metal Sheets Pvt Ltd', 'Raw Material Supplier', 'Erode', 'Tamil Nadu', true],
    ['Salem Precision Bars', 'Raw Material Supplier', 'Salem', 'Tamil Nadu', true],
    ['Southern Bearings Corp', 'Industrial Component Supplier', 'Chennai', 'Tamil Nadu', true],
    ['Apex Fasteners India', 'Industrial Component Supplier', 'Hosur', 'Tamil Nadu', false],
    ['VoltLine Electricals', 'Industrial Component Supplier', 'Coimbatore', 'Tamil Nadu', true],
    ['ProPack Industrial Cartons', 'Packaging Supplier', 'Tiruppur', 'Tamil Nadu', false],
    ['ToolCraft Solutions', 'Tool Supplier', 'Coimbatore', 'Tamil Nadu', true],
    ['Metro Consumables Mart', 'Consumables Supplier', 'Erode', 'Tamil Nadu', false],
    ['Delta Pipe & Tubes', 'Raw Material Supplier', 'Karur', 'Tamil Nadu', false],
    ['EquipSource Machineries', 'Equipment Supplier', 'Chennai', 'Tamil Nadu', false],
    ['FineCoat Surface Finishers', 'Subcontractor', 'Coimbatore', 'Tamil Nadu', true],
    ['PrecisionHeat Services', 'Subcontractor', 'Erode', 'Tamil Nadu', true],
    ['RapidFab Job Works', 'Subcontractor', 'Hosur', 'Tamil Nadu', false],
    ['Kongu External Machining', 'Subcontractor', 'Coimbatore', 'Tamil Nadu', true],
  ];
  const suppliers: Supplier[] = supplierDefs.map(([name, category, city, state, preferred], i) => ({
    id: createId(),
    supplierCode: formatSequenceCode('POEAGE-SUP', i + 1, 3),
    name,
    category,
    contactPerson: pick(['Ramanathan K', 'Senthil K', 'Venkatesh R', 'Priya M', 'Ashok Kumar', 'Natarajan S']),
    phonePlaceholder: `+91 97XXX XX${String(20 + i).padStart(2, '0')}`,
    email: `supplier${i + 1}@example.com`,
    address: `${10 + i * 3} Industrial Estate Road`,
    city,
    state,
    sampleTaxRef: `DEMO-GST-SUP-${100 + i}`,
    paymentTermsDays: pick([15, 30, 45]),
    leadTimeDays: randInt(4, 14),
    preferred,
    rating: Number((3.8 + rand() * 1.1).toFixed(1)),
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 9. Materials (30 raw materials & components)
  const matDefs: [string, Material['category'], string, number, number, number, number][] = [
    ['MS Sheet 3mm (Demo Spec)', 'Metal Sheets', 'kg', 92, 500, 200, 6],
    ['MS Sheet 5mm (Demo Spec)', 'Metal Sheets', 'kg', 96, 400, 150, 7],
    ['SS 304 Sheet 2mm (Demo Spec)', 'Metal Sheets', 'kg', 265, 250, 100, 9],
    ['MS Plate 10mm (Demo Spec)', 'Steel Plates', 'kg', 98, 600, 250, 8],
    ['MS Plate 16mm (Demo Spec)', 'Steel Plates', 'kg', 102, 400, 150, 8],
    ['EN8 Round Bar 40mm (Demo)', 'Metal Bars', 'kg', 124, 300, 120, 7],
    ['EN24 Round Bar 60mm (Demo)', 'Metal Bars', 'kg', 195, 200, 80, 10],
    ['MS Square Tube 50x50 (Demo)', 'Tubes and Pipes', 'm', 240, 180, 60, 6],
    ['Seamless Pipe 65mm (Demo)', 'Tubes and Pipes', 'm', 420, 120, 40, 9],
    ['Deep Groove Bearing 6205', 'Bearings', 'Nos', 340, 80, 30, 5],
    ['Taper Roller Bearing 30208', 'Bearings', 'Nos', 690, 60, 20, 7],
    ['Pillow Block Bearing UCP206', 'Bearings', 'Nos', 1150, 40, 15, 6],
    ['Hex Bolt M10x40 (Pack)', 'Fasteners', 'Nos', 14, 1000, 400, 3],
    ['Hex Bolt M16x60 (Pack)', 'Fasteners', 'Nos', 28, 600, 250, 3],
    ['Spring Washer M10', 'Fasteners', 'Nos', 4, 1500, 500, 3],
    ['Lock Nut M16', 'Fasteners', 'Nos', 12, 800, 300, 3],
    ['Terminal Block Set 12-Way', 'Electrical Components', 'Set', 480, 40, 15, 7],
    ['Control Switch Assembly', 'Electrical Components', 'Nos', 920, 30, 10, 8],
    ['Enclosure Gasket Strip', 'Electrical Components', 'm', 115, 100, 40, 5],
    ['Rubber Mount Pad 60x60', 'Purchased Components', 'Nos', 180, 120, 40, 5],
    ['Flexible Coupling Element', 'Purchased Components', 'Nos', 620, 50, 20, 6],
    ['Oil Seal 45x65x8', 'Purchased Components', 'Nos', 165, 90, 30, 5],
    ['Industrial Flange Casting', 'Purchased Components', 'Nos', 580, 60, 20, 10],
    ['Pump Impeller Casting (Demo)', 'Purchased Components', 'Nos', 1850, 30, 10, 12],
    ['Powder Coat Paint (Demo Grey)', 'Workshop Consumables', 'kg', 310, 80, 25, 4],
    ['Welding Wire MIG 1.2mm', 'Workshop Consumables', 'kg', 190, 100, 30, 4],
    ['Cutting Coolant Concentrate', 'Workshop Consumables', 'L', 280, 60, 20, 5],
    ['Corrugated Export Crate', 'Packaging Materials', 'Nos', 640, 50, 15, 4],
    ['Wooden Pallet 1200x800', 'Packaging Materials', 'Nos', 950, 30, 10, 5],
    ['Industrial Primer Coat', 'Workshop Consumables', 'L', 240, 50, 20, 4],
  ];
  const materials: Material[] = matDefs.map(([name, category, uom, cost, reorder, safety, lead], i) => ({
    id: createId(),
    materialCode: formatSequenceCode('POEAGE-MAT', i + 1, 4),
    name,
    category,
    specificationRef: `SPEC-DEMO-${100 + i}`,
    uom,
    procurementUom: uom,
    conversionFactor: 1,
    unitCostPaise: rupeesToPaise(cost),
    reorderLevel: reorder,
    safetyStock: safety,
    leadTimeDays: lead,
    preferredSupplierId: suppliers[i % 11].id,
    lotTrackingRequired: true,
    incomingInspectionRequired: ['Steel Plates', 'Metal Bars', 'Bearings', 'Purchased Components'].includes(category),
    storageLocation: i % 2 === 0 ? whRM.name : whCP.name,
    active: true,
    createdAt: ts,
    updatedAt: ts,
  }));

  // 10. Products (15 — all 11 required products + 4 subassemblies)
  const prodDefs: [string, string, Product['category'], number, number, boolean][] = [
    ['FG-IMB-001', 'Industrial Mounting Bracket', 'Mounting Brackets', 850, 480, false],
    ['FG-MSA-002', 'Machined Shaft Assembly', 'Shafts', 2450, 1480, true],
    ['FG-MBH-003', 'Mechanical Bearing Housing', 'Housings', 3250, 1950, true],
    ['FG-IBF-004', 'Industrial Base Frame', 'Industrial Frames', 18500, 11400, false],
    ['FG-EEE-005', 'Electrical Equipment Enclosure', 'Electrical Enclosures', 6800, 4100, false],
    ['FG-PHA-006', 'Pump Housing Assembly', 'Pump Components', 9500, 5900, false],
    ['FG-FSS-007', 'Fabricated Support Structure', 'Fabricated Assemblies', 12800, 7900, false],
    ['FG-ICA-008', 'Industrial Coupling Assembly', 'Mechanical Subassemblies', 4250, 2600, false],
    ['FG-MFC-009', 'Machined Flange Component', 'Flanges', 1650, 960, false],
    ['FG-MSB-010', 'Mechanical Subassembly', 'Mechanical Subassemblies', 7950, 4800, false],
    ['FG-ICS-011', 'Industrial Conveyor Subassembly', 'Industrial Equipment', 28500, 17800, false],
    ['SA-PLT-012', 'Reinforced Gusset Plate Set', 'Fabricated Assemblies', 1200, 680, true],
    ['SA-BKT-013', 'Sensor Bracket Subassembly', 'Mounting Brackets', 650, 380, true],
    ['FG-MGH-014', 'Motor Gearbox Housing', 'Housings', 11200, 6850, false],
    ['FG-VPA-015', 'Valve Actuator Bracket Kit', 'Industrial Accessories', 2150, 1280, false],
  ];
  const products: Product[] = prodDefs.map(([code, name, category, price, cost, isSub], i) => ({
    id: createId(),
    productCode: code,
    name,
    category,
    description: `Fictional demonstration ${name.toLowerCase()} configured for discrete manufacturing workflow showcase.`,
    revision: 'Rev A',
    drawingRef: `DWG-DEMO-${code}`,
    uom: 'Nos',
    makePolicy: i % 3 === 0 ? 'make_to_stock' : 'make_to_order',
    leadTimeDays: randInt(5, 16),
    trackingType: i % 4 === 0 ? 'serial' : 'lot',
    standardCostPaise: rupeesToPaise(cost),
    sellingPricePaise: rupeesToPaise(price),
    qualityDocRequired: true,
    isSubassembly: isSub,
    active: true,
    createdAt: ts,
    updatedAt: ts,
  }));

  // 11. Multi-level BOMs
  const boms: BOMHeader[] = [];
  const makeMatLine = (matIdx: number, qty: number, allow = 2) => {
    const m = materials[matIdx];
    return {
      id: createId(),
      componentType: 'material' as const,
      componentId: m.id,
      componentCode: m.materialCode,
      componentName: m.name,
      quantity: qty,
      uom: m.uom,
      allowancePercent: allow,
      issueMethod: 'manual' as const,
      unitCostPaise: m.unitCostPaise,
    };
  };
  const makeSubLine = (prodIdx: number, qty: number) => {
    const p = products[prodIdx];
    return {
      id: createId(),
      componentType: 'product' as const,
      componentId: p.id,
      componentCode: p.productCode,
      componentName: p.name,
      quantity: qty,
      uom: p.uom,
      allowancePercent: 0,
      issueMethod: 'manual' as const,
      unitCostPaise: p.standardCostPaise,
    };
  };

  const bomBlueprints: [number, BOMHeader['lines']][] = [
    [0, [makeMatLine(0, 2.5, 3), makeMatLine(12, 4, 2), makeMatLine(24, 0.2, 5)]],
    [1, [makeMatLine(5, 4.2, 4), makeMatLine(9, 2, 0), makeMatLine(21, 2, 0), makeMatLine(13, 2, 0)]],
    [2, [makeMatLine(3, 6.5, 3), makeMatLine(10, 1, 0), makeMatLine(13, 4, 2), makeMatLine(21, 1, 0)]],
    [3, [makeMatLine(4, 38, 4), makeMatLine(7, 14, 3), makeSubLine(11, 2), makeMatLine(25, 2.5, 5), makeMatLine(24, 1.5, 5)]],
    [4, [makeMatLine(2, 8, 3), makeMatLine(16, 1, 0), makeMatLine(17, 1, 0), makeMatLine(18, 3.5, 2)]],
    [5, [makeMatLine(23, 1, 0), makeMatLine(22, 2, 0), makeSubLine(2, 1), makeMatLine(13, 8, 2), makeMatLine(21, 2, 0)]],
    [6, [makeMatLine(4, 26, 4), makeMatLine(7, 12, 3), makeMatLine(25, 2, 5), makeMatLine(19, 4, 0)]],
    [7, [makeSubLine(1, 1), makeMatLine(20, 1, 0), makeMatLine(12, 6, 2), makeMatLine(15, 6, 2)]],
    [8, [makeMatLine(3, 5.2, 5), makeMatLine(13, 6, 2), makeMatLine(26, 0.5, 5)]],
    [9, [makeSubLine(1, 1), makeSubLine(2, 1), makeSubLine(12, 2), makeMatLine(12, 8, 2)]],
    [10, [makeSubLine(3, 1), makeSubLine(1, 2), makeMatLine(11, 2, 0), makeMatLine(17, 1, 0), makeMatLine(28, 1, 0)]],
    [11, [makeMatLine(3, 3.5, 4), makeMatLine(25, 0.5, 5)]],
    [12, [makeMatLine(0, 1.4, 3), makeMatLine(12, 4, 2)]],
    [13, [makeMatLine(4, 22, 3), makeMatLine(10, 2, 0), makeMatLine(21, 2, 0), makeMatLine(24, 1, 4)]],
    [14, [makeMatLine(1, 4.5, 3), makeMatLine(12, 6, 2), makeMatLine(14, 6, 2)]],
  ];

  bomBlueprints.forEach(([prodIdx, lines], i) => {
    const p = products[prodIdx];
    const matCost = lines.reduce((s, l) => s + Math.round(l.quantity * (1 + l.allowancePercent / 100) * l.unitCostPaise), 0);
    const bom: BOMHeader = {
      id: createId(),
      bomNumber: formatSequenceCode('POEAGE-BOM', i + 1, 4),
      productId: p.id,
      productRevision: p.revision,
      revision: 'Rev 1.0',
      baseQuantity: 1,
      effectiveFrom: addDaysISO(today, -120),
      preparedBy: 'Divya Krishnan',
      reviewedBy: 'Senthil Murugan',
      approvalStatus: 'Effective',
      lines,
      materialCostPaise: matCost,
      notes: 'Approved demonstration BOM revision.',
      createdAt: ts,
      updatedAt: ts,
    };
    boms.push(bom);
    p.defaultBomId = bom.id;
  });

  // Add one extra Draft revision for BOM-0001 to demonstrate revision control
  boms.push({
    ...boms[0],
    id: createId(),
    bomNumber: formatSequenceCode('POEAGE-BOM', 16, 4),
    revision: 'Rev 1.1',
    approvalStatus: 'Draft',
    revisionReason: 'Allowance update proposal (does not alter released orders).',
    createdAt: ts,
    updatedAt: ts,
  });

  // 12. Routings
  const routings: RoutingHeader[] = products.map((p, i) => {
    const r: RoutingHeader = {
      id: createId(),
      routingNumber: formatSequenceCode('POEAGE-RT', i + 1, 4),
      productId: p.id,
      productRevision: p.revision,
      revision: 'Rev 1.0',
      effectiveFrom: addDaysISO(today, -120),
      approvalStatus: 'Effective',
      operations: [
        { id: createId(), sequence: 10, name: 'Material Prep & Cut', category: 'Cutting', workCentreId: workCentres[1].id, machineCategory: 'Cutting', plannedSetupMinutes: 20, plannedProcessMinutesPerUnit: 12, labourCount: 1, inspectionCheckpoint: false, costRatePerHourPaise: workCentres[1].hourlyCostPaise },
        { id: createId(), sequence: 20, name: i % 2 === 0 ? 'CNC Machining' : 'Fabrication & Weld', category: i % 2 === 0 ? 'Machining' : 'Fabrication', workCentreId: i % 2 === 0 ? workCentres[2].id : workCentres[4].id, machineCategory: i % 2 === 0 ? 'CNC Turning' : 'Fabrication', plannedSetupMinutes: 35, plannedProcessMinutesPerUnit: 25, labourCount: 1, inspectionCheckpoint: true, dependsOnSeq: 10, costRatePerHourPaise: i % 2 === 0 ? workCentres[2].hourlyCostPaise : workCentres[4].hourlyCostPaise },
        { id: createId(), sequence: 30, name: 'Subassembly & Fitment', category: 'Assembly', workCentreId: workCentres[6].id, machineCategory: 'Assembly', plannedSetupMinutes: 15, plannedProcessMinutesPerUnit: 18, labourCount: 2, inspectionCheckpoint: false, dependsOnSeq: 20, costRatePerHourPaise: workCentres[6].hourlyCostPaise },
        { id: createId(), sequence: 40, name: 'Final Inspection & Pack', category: 'Quality Inspection', workCentreId: workCentres[9].id, machineCategory: 'Inspection', plannedSetupMinutes: 10, plannedProcessMinutesPerUnit: 8, labourCount: 1, inspectionCheckpoint: true, dependsOnSeq: 30, costRatePerHourPaise: workCentres[9].hourlyCostPaise },
      ],
      createdAt: ts,
      updatedAt: ts,
    };
    p.defaultRoutingId = r.id;
    return r;
  });

  // 13. Engineering Documents & Change Requests
  const engineeringDocs: EngineeringDocument[] = products.slice(0, 12).map((p, i) => ({
    id: createId(),
    docNumber: formatSequenceCode('POEAGE-DOC', i + 1, 4),
    title: `${p.name} — Drawing Reference`,
    productId: p.id,
    productRevision: p.revision,
    category: i % 3 === 0 ? 'Product Drawing Reference' : i % 3 === 1 ? 'Quality Inspection Plan' : 'Assembly Document',
    revision: 'Rev A',
    preparedBy: 'Divya Krishnan',
    reviewedBy: 'Senthil Murugan',
    effectiveDate: addDaysISO(today, -90 + i * 3),
    status: i < 9 ? 'Approved Record' : 'Review Required',
    fileName: `${p.productCode}_demo_ref.pdf`,
    fileSize: 120000 + i * 18500,
    comments: 'Fictional engineering reference document.',
    createdAt: ts,
    updatedAt: ts,
  }));

  const engineeringChanges: EngineeringChangeRequest[] = [0, 2, 4, 6, 8].map((pIdx, i) => ({
    id: createId(),
    ecrNumber: formatSequenceCode('POEAGE-EC', i + 1, 4),
    productId: products[pIdx].id,
    currentRevision: 'Rev A',
    proposedRevision: 'Rev B',
    relatedBomId: boms[pIdx].id,
    relatedRoutingId: routings[pIdx].id,
    changeReason: ['Fastener standardization update', 'Allowance adjustment for cutting', 'Optional bracket revision', 'Packaging specification refresh', 'Inspection checkpoint enhancement'][i],
    affectedOrderIds: [],
    materialImpactNotes: 'Applies only to new orders released after approval.',
    customerDocRef: `CR-DEMO-${200 + i}`,
    requestedBy: 'Divya Krishnan',
    reviewer: 'Senthil Murugan',
    status: (['Approved', 'Impact Review', 'Submitted', 'Approval Pending', 'Implemented'] as const)[i],
    effectiveDate: addDaysISO(today, 7 + i * 5),
    createdAt: ts,
    updatedAt: ts,
  }));

  // 14. Customers (20 fictional industrial businesses)
  const customerDefs: [string, Customer['industryCategory'], string][] = [
    ['Kongu Engineering Industries', 'Industrial Equipment Company', 'Coimbatore'],
    ['Precision Motion Components', 'Automotive Component Company', 'Hosur'],
    ['Western Valley Industrial Systems', 'Original Equipment Manufacturer', 'Erode'],
    ['Crescent Mechanical Works', 'Engineering Contractor', 'Salem'],
    ['Horizon Industrial Equipment', 'Industrial Equipment Company', 'Chennai'],
    ['Emerald Fabrication Systems', 'Engineering Contractor', 'Coimbatore'],
    ['Sunrise Pump Components', 'Original Equipment Manufacturer', 'Coimbatore'],
    ['Metroline Engineering Solutions', 'Manufacturing Distributor', 'Tiruppur'],
    ['Sterling Industrial Assemblies', 'Commercial Equipment Manufacturer', 'Hosur'],
    ['Greenfield Automation Industries', 'Electrical Equipment Company', 'Chennai'],
    ['Royal Mechanical Components', 'Automotive Component Company', 'Namakkal'],
    ['Apex Industrial Supply Works', 'Manufacturing Distributor', 'Karur'],
    ['Kaveri Process Systems', 'Industrial Equipment Company', 'Tiruchirappalli'],
    ['BluePeak Machinery Corp', 'Construction Equipment Company', 'Madurai'],
    ['Nila Electrical Panels', 'Electrical Equipment Company', 'Gobichettipalayam'],
    ['Vanguard Flow Controls', 'Original Equipment Manufacturer', 'Coimbatore'],
    ['Titan Structurals & Frames', 'Construction Equipment Company', 'Erode'],
    ['OmniDrive Transmission Works', 'Automotive Component Company', 'Salem'],
    ['Shakti Agro Equipment', 'Commercial Equipment Manufacturer', 'Karur'],
    ['PrimeArc Engineering', 'General Industrial Customer', 'Chennai'],
  ];
  const customers: Customer[] = customerDefs.map(([companyName, industryCategory, city], i) => ({
    id: createId(),
    customerCode: formatSequenceCode('POEAGE-CUS', i + 1, 4),
    companyName,
    contactPerson: pick(['Arun Prakash', 'Deepak Raj', 'Suresh Nathan', 'Rekha Devi', 'Srinivasan K', 'Kavitha R', 'Mahesh Babu']),
    phonePlaceholder: `+91 98XXX XX${String(40 + i).padStart(2, '0')}`,
    email: `contact${i + 1}@example.com`,
    billingAddress: `${25 + i * 4} Industrial Park, ${city}`,
    deliveryAddress: `Gate ${1 + (i % 3)}, ${city} Works`,
    city,
    state: 'Tamil Nadu',
    sampleTaxRef: `DEMO-GST-CUS-${300 + i}`,
    industryCategory,
    paymentTermsDays: pick([15, 30, 45]),
    creditLimitPaise: rupeesToPaise(pick([500000, 1000000, 1500000, 2500000])),
    assignedExecutive: 'Meenakshi Sundaram',
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 15. Leads (20)
  const leadStatuses: Lead['status'][] = ['New', 'Requirements Recorded', 'Under Commercial Review', 'Quotation Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'];
  const leads: Lead[] = Array.from({ length: 20 }, (_, i) => {
    const cust = customers[i % customers.length];
    const prod = products[i % products.length];
    const qty = randInt(10, 120);
    return {
      id: createId(),
      leadNumber: formatSequenceCode('POEAGE-LD', i + 1, 4),
      customerId: cust.id,
      companyName: cust.companyName,
      contactPerson: cust.contactPerson,
      contactPlaceholder: cust.phonePlaceholder,
      industryCategory: cust.industryCategory,
      requiredProductName: prod.name,
      productId: prod.id,
      estimatedQuantity: qty,
      requestedDeliveryDate: addDaysISO(today, randInt(10, 60)),
      drawingRef: prod.drawingRef,
      estimatedValuePaise: qty * prod.sellingPricePaise,
      assignedExecutive: 'Meenakshi Sundaram',
      followUpDate: addDaysISO(today, randInt(-3, 14)),
      status: leadStatuses[i % leadStatuses.length],
      notes: 'Simulated customer enquiry.',
      createdAt: addDaysISO(today, -randInt(5, 45)) + 'T09:00:00.000Z',
      updatedAt: ts,
    };
  });

  // 16. Quotations (16)
  const quotations: Quotation[] = Array.from({ length: 16 }, (_, i) => {
    const cust = customers[i % customers.length];
    const prod = products[i % products.length];
    const qty = randInt(8, 80);
    const subtotal = qty * prod.sellingPricePaise;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;
    return {
      id: createId(),
      quotationNumber: formatSequenceCode('POEAGE-QTN', i + 1, 4),
      customerId: cust.id,
      leadId: leads[i]?.id,
      revision: 1,
      quotationDate: addDaysISO(today, -randInt(2, 40)),
      validUntil: addDaysISO(today, randInt(-2, 28)),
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
      totalPaise: total,
      estimatedDeliveryDays: prod.leadTimeDays + 5,
      commercialTerms: '30 Days Net (Demo Terms)',
      status: (['Issued', 'Approved', 'Converted', 'Negotiation', 'Draft', 'Expired'] as const)[i % 6],
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 17. Sales Orders (20)
  const soStatuses: SalesOrder['status'][] = [
    'Confirmed', 'Planning Pending', 'Production Planned', 'In Production', 'In Production',
    'Partially Fulfilled', 'Ready for Dispatch', 'Dispatched', 'Completed', 'Confirmed',
  ];
  const salesOrders: SalesOrder[] = Array.from({ length: 20 }, (_, i) => {
    const cust = customers[i % customers.length];
    const prod = products[i % 11];
    const qty = randInt(10, 60);
    const status = soStatuses[i % soStatuses.length];
    const subtotal = qty * prod.sellingPricePaise;
    const tax = Math.round(subtotal * 0.18);
    const promisedDate = addDaysISO(today, i < 4 ? randInt(-4, 5) : randInt(6, 42));
    return {
      id: createId(),
      orderNumber: formatSequenceCode('POEAGE-SO', i + 1, 4),
      customerId: cust.id,
      customerPoRef: `PO-CUST-${500 + i}`,
      quotationId: quotations[i % quotations.length]?.id,
      orderDate: addDaysISO(today, -randInt(5, 50)),
      promisedDeliveryDate: promisedDate,
      plantId: plants[i % plants.length].id,
      priority: i % 5 === 0 ? 'Urgent' : i % 3 === 0 ? 'High' : 'Normal',
      items: [{
        id: createId(),
        productId: prod.id,
        productName: prod.name,
        productRevision: prod.revision,
        quantity: qty,
        allocatedFgQty: status === 'Ready for Dispatch' ? qty : status === 'Partially Fulfilled' ? Math.floor(qty / 2) : 0,
        producedQty: ['Ready for Dispatch', 'Dispatched', 'Completed'].includes(status) ? qty : status === 'In Production' ? Math.floor(qty * 0.45) : 0,
        dispatchedQty: ['Dispatched', 'Completed'].includes(status) ? qty : status === 'Partially Fulfilled' ? Math.floor(qty * 0.4) : 0,
        unitPricePaise: prod.sellingPricePaise,
        taxPercent: 18,
        promisedDate,
      }],
      subtotalPaise: subtotal,
      taxPaise: tax,
      totalPaise: subtotal + tax,
      commercialTerms: `${cust.paymentTermsDays} Days Net (Demo)`,
      status,
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 18. Production Plans
  const productionPlans: ProductionPlan[] = salesOrders.slice(0, 12).map((so, i) => {
    const item = so.items[0];
    const prod = products.find((p) => p.id === item.productId) ?? products[0];
    return {
      id: createId(),
      planNumber: formatSequenceCode('POEAGE-PLN', i + 1, 4),
      productId: prod.id,
      demandSourceType: 'sales_order',
      demandSourceRef: so.orderNumber,
      salesOrderId: so.id,
      requiredQty: item.quantity,
      availableFgStock: randInt(0, 8),
      reservedFgStock: 0,
      netRequirementQty: item.quantity,
      requiredDate: item.promisedDate,
      proposedStartDate: addDaysISO(item.promisedDate, -prod.leadTimeDays),
      leadTimeDays: prod.leadTimeDays,
      plantId: so.plantId,
      status: i < 8 ? 'Converted' : 'Approved',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 19. Production Orders (28)
  const poStatuses: ProductionOrder['status'][] = [
    'In Progress', 'In Progress', 'Released', 'Material Pending', 'Quality Hold',
    'Completed', 'Planned', 'Partially Completed', 'Scheduled', 'Completed',
  ];
  const productionOrders: ProductionOrder[] = Array.from({ length: 28 }, (_, i) => {
    const prod = products[i % 15];
    const bom = boms[i % 15];
    const rt = routings[i % 15];
    const so = salesOrders[i % salesOrders.length];
    const plannedQty = randInt(10, 50);
    const status = poStatuses[i % poStatuses.length];
    const completedQty =
      status === 'Completed' ? plannedQty :
      status === 'Partially Completed' ? Math.floor(plannedQty * 0.6) :
      status === 'In Progress' ? Math.floor(plannedQty * 0.4) :
      status === 'Quality Hold' ? Math.floor(plannedQty * 0.5) : 0;
    const rejectedQty = status === 'Completed' ? randInt(0, 2) : status === 'Quality Hold' ? randInt(1, 3) : 0;
    const acceptedQty = Math.max(0, completedQty - rejectedQty);
    const plannedCost = plannedQty * prod.standardCostPaise;
    const progressRatio = plannedQty > 0 ? completedQty / plannedQty : 0;
    return {
      id: createId(),
      orderNumber: formatSequenceCode('POEAGE-PRO', i + 1, 4),
      productId: prod.id,
      productRevision: prod.revision,
      bomId: bom.id,
      bomRevisionSnapshot: bom.revision,
      bomLinesSnapshot: bom.lines.map((l) => ({ ...l })),
      routingId: rt.id,
      routingRevisionSnapshot: rt.revision,
      routingOpsSnapshot: rt.operations.map((o) => ({ ...o })),
      salesOrderId: so.id,
      demandSourceRef: so.orderNumber,
      plannedQty,
      releasedQty: ['Draft', 'Planned'].includes(status) ? 0 : plannedQty,
      completedQty,
      acceptedQty,
      reworkQty: status === 'Quality Hold' ? 2 : 0,
      rejectedQty,
      holdQty: status === 'Quality Hold' ? 3 : 0,
      fgrReceivedQty: status === 'Completed' ? acceptedQty : 0,
      plantId: so.plantId,
      supervisorName: pick(['Manikandan R', 'Suresh Babu', 'Palaniappan T']),
      plannedStartDate: addDaysISO(today, -randInt(1, 20)),
      targetCompletionDate: status === 'Completed' ? addDaysISO(today, -randInt(1, 10)) : addDaysISO(today, randInt(-2, 18)),
      actualCompletionDate: status === 'Completed' ? addDaysISO(today, -randInt(1, 8)) : undefined,
      priority: i % 6 === 0 ? 'Urgent' : i % 3 === 0 ? 'High' : 'Normal',
      batchNumber: formatSequenceCode('POEAGE-BAT', i + 1, 4),
      status,
      plannedCostPaise: plannedCost,
      actualMaterialCostPaise: Math.round(plannedCost * 0.62 * (progressRatio || 0.2)),
      actualLabourCostPaise: Math.round(plannedCost * 0.16 * (progressRatio || 0.1)),
      actualMachineCostPaise: Math.round(plannedCost * 0.14 * (progressRatio || 0.1)),
      actualSubcontractCostPaise: i % 5 === 0 ? rupeesToPaise(randInt(2500, 9000)) : 0,
      actualOverheadCostPaise: Math.round(plannedCost * 0.08 * (progressRatio || 0.1)),
      actualReworkCostPaise: status === 'Quality Hold' ? rupeesToPaise(1850) : 0,
      actualScrapCostPaise: rejectedQty * Math.round(prod.standardCostPaise * 0.45),
      notes: 'Simulated manufacturing work order with locked BOM & routing snapshot.',
      createdAt: addDaysISO(today, -randInt(3, 35)) + 'T08:00:00.000Z',
      updatedAt: ts,
    };
  });

  // 20. Shop Floor Job Cards (2 per active/completed PO = ~56 job cards)
  const jobCards: ShopFloorJobCard[] = [];
  let jcCounter = 1;
  productionOrders.slice(0, 24).forEach((po) => {
    const ops = po.routingOpsSnapshot.slice(0, 3);
    ops.forEach((op, oi) => {
      const m = machines.find((mc) => mc.workCentreId === op.workCentreId) ?? machines[0];
      const emp = employees[13 + ((jcCounter) % 8)];
      const status: ShopFloorJobCard['status'] =
        po.status === 'Completed' ? 'Completed' :
        po.status === 'Quality Hold' && oi === 1 ? 'Quality Hold' :
        po.status === 'In Progress' && oi === 0 ? 'Completed' :
        po.status === 'In Progress' && oi === 1 ? 'In Progress' :
        po.status === 'Material Pending' ? 'Awaiting Material' : 'Scheduled';
      const plannedHours = Math.round(((op.plannedSetupMinutes + op.plannedProcessMinutesPerUnit * po.plannedQty) / 60) * 10) / 10;
      const startDay = addDaysISO(today, oi - 1);
      jobCards.push({
        id: createId(),
        jobCardNumber: formatSequenceCode('POEAGE-JC', jcCounter++, 4),
        productionOrderId: po.id,
        operationSeq: op.sequence,
        operationName: op.name,
        productId: po.productId,
        workCentreId: op.workCentreId,
        machineId: m.id,
        assignedEmployeeId: emp.id,
        shiftId: shifts[oi % 3].id,
        plannedQty: po.plannedQty,
        inputQty: status === 'Completed' || status === 'In Progress' ? po.plannedQty : 0,
        acceptedQty: status === 'Completed' ? po.plannedQty - (po.rejectedQty && oi === 1 ? 1 : 0) : status === 'In Progress' ? Math.floor(po.plannedQty * 0.45) : 0,
        reworkQty: status === 'Quality Hold' ? 2 : 0,
        rejectedQty: status === 'Quality Hold' ? 1 : 0,
        holdQty: status === 'Quality Hold' ? 2 : 0,
        plannedStart: `${startDay}T08:00:00.000Z`,
        plannedFinish: `${startDay}T${String(Math.min(20, 8 + Math.max(2, Math.ceil(plannedHours)))).padStart(2, '0')}:00:00.000Z`,
        recordedStart: status !== 'Scheduled' && status !== 'Awaiting Material' ? `${startDay}T08:15:00.000Z` : undefined,
        recordedFinish: status === 'Completed' ? `${startDay}T14:30:00.000Z` : undefined,
        plannedHours,
        recordedHours: status === 'Completed' ? plannedHours : status === 'In Progress' ? Math.round(plannedHours * 0.45 * 10) / 10 : 0,
        status,
        createdAt: ts,
        updatedAt: ts,
      });
    });
  });

  // 21. Inventory Balances (all materials + all finished products)
  const inventoryBalances: InventoryBalance[] = [];
  materials.forEach((m, i) => {
    const isShort = i % 5 === 0; // intentional shortages so MRP highlights them!
    const onHand = isShort ? Math.max(5, Math.floor(m.safetyStock * 0.4)) : m.reorderLevel + randInt(40, 220);
    const reserved = Math.min(Math.floor(onHand * 0.2), randInt(5, 45));
    const qHold = i % 7 === 0 ? randInt(4, 14) : 0;
    inventoryBalances.push({
      id: createId(),
      itemType: 'material',
      itemId: m.id,
      itemCode: m.materialCode,
      itemName: m.name,
      category: m.category,
      uom: m.uom,
      warehouseId: i % 2 === 0 ? whRM.id : whCP.id,
      lotOrBatch: formatSequenceCode('LOT-RM', i + 1, 4),
      onHandQty: onHand,
      reservedQty: reserved,
      qualityHoldQty: qHold,
      inTransitQty: i % 6 === 0 ? randInt(20, 80) : 0,
      avgUnitCostPaise: m.unitCostPaise,
      reorderLevel: m.reorderLevel,
      createdAt: ts,
      updatedAt: ts,
    });
  });
  products.forEach((p, i) => {
    const onHand = randInt(8, 45);
    inventoryBalances.push({
      id: createId(),
      itemType: 'product',
      itemId: p.id,
      itemCode: p.productCode,
      itemName: p.name,
      category: p.category,
      uom: p.uom,
      warehouseId: whFG.id,
      lotOrBatch: formatSequenceCode('POEAGE-BAT', i + 1, 4),
      onHandQty: onHand,
      reservedQty: randInt(0, Math.min(8, onHand)),
      qualityHoldQty: i % 6 === 0 ? 2 : 0,
      inTransitQty: 0,
      avgUnitCostPaise: p.standardCostPaise,
      reorderLevel: 10,
      createdAt: ts,
      updatedAt: ts,
    });
  });

  // 22. Stock Movements, Reservations, Requests, Issues
  const stockMovements: StockMovement[] = materials.slice(0, 18).map((m, i) => ({
    id: createId(),
    movementNumber: formatSequenceCode('MOV', i + 1, 5),
    movementType: i % 3 === 0 ? 'material_issue' : 'grn',
    itemType: 'material',
    itemId: m.id,
    itemCode: m.materialCode,
    itemName: m.name,
    warehouseId: i % 2 === 0 ? whRM.id : whCP.id,
    lotOrBatch: formatSequenceCode('LOT-RM', i + 1, 4),
    qtyDelta: i % 3 === 0 ? -randInt(10, 40) : randInt(40, 160),
    unitCostPaise: m.unitCostPaise,
    referenceType: i % 3 === 0 ? 'production_order' : 'grn',
    referenceId: productionOrders[i % productionOrders.length].id,
    referenceNumber: i % 3 === 0 ? productionOrders[i % productionOrders.length].orderNumber : formatSequenceCode('POEAGE-GRN', i + 1, 4),
    performedBy: 'Saravanan P',
    createdAt: addDaysISO(today, -randInt(1, 25)) + 'T10:00:00.000Z',
    updatedAt: ts,
  }));

  const materialReservations: MaterialReservation[] = productionOrders.slice(0, 10).map((po, i) => {
    const line = po.bomLinesSnapshot[0];
    return {
      id: createId(),
      reservationNumber: formatSequenceCode('RES', i + 1, 4),
      sourceType: 'production_order',
      sourceId: po.id,
      sourceNumber: po.orderNumber,
      itemType: 'material',
      itemId: line.componentId,
      itemName: line.componentName,
      warehouseId: whRM.id,
      lotOrBatch: formatSequenceCode('LOT-RM', i + 1, 4),
      requiredQty: Math.ceil(line.quantity * po.plannedQty),
      reservedQty: Math.ceil(line.quantity * po.plannedQty),
      consumedQty: po.status === 'Completed' ? Math.ceil(line.quantity * po.plannedQty) : 0,
      priority: po.priority,
      status: po.status === 'Completed' ? 'Consumed' : 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const materialRequests: MaterialRequest[] = productionOrders.slice(0, 10).map((po, i) => {
    const line = po.bomLinesSnapshot[0];
    return {
      id: createId(),
      requestNumber: formatSequenceCode('POEAGE-MR', i + 1, 4),
      productionOrderId: po.id,
      warehouseId: whRM.id,
      materialId: line.componentId,
      materialName: line.componentName,
      requiredQty: Math.ceil(line.quantity * po.plannedQty),
      issuedQty: po.status === 'Completed' || po.status === 'In Progress' ? Math.ceil(line.quantity * po.plannedQty) : 0,
      requiredDate: po.plannedStartDate,
      requestedBy: po.supervisorName,
      status: po.status === 'Completed' || po.status === 'In Progress' ? 'Issued' : 'Approved',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const materialIssues: MaterialIssue[] = materialRequests.slice(0, 8).map((mr, i) => ({
    id: createId(),
    issueNumber: formatSequenceCode('POEAGE-MI', i + 1, 4),
    type: 'issue',
    requestId: mr.id,
    productionOrderId: mr.productionOrderId,
    warehouseId: mr.warehouseId,
    materialId: mr.materialId,
    materialName: mr.materialName,
    lotOrBatch: formatSequenceCode('LOT-RM', i + 1, 4),
    quantity: mr.requiredQty,
    unitCostPaise: materials[i % materials.length].unitCostPaise,
    issueDate: addDaysISO(today, -randInt(1, 15)),
    notes: 'Issued to production floor.',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 23. Batches (genealogy: RM lots -> Production Batches)
  const batches: BatchRecord[] = [
    ...materials.slice(0, 15).map((m, i) => ({
      id: createId(),
      batchNumber: formatSequenceCode('LOT-RM', i + 1, 4),
      batchType: 'raw_material' as const,
      itemType: 'material' as const,
      itemId: m.id,
      itemCode: m.materialCode,
      itemName: m.name,
      supplierLotRef: `SUP-LOT-${800 + i}`,
      sourceRefType: 'grn' as const,
      sourceRefId: formatSequenceCode('POEAGE-GRN', i + 1, 4),
      sourceRefNumber: formatSequenceCode('POEAGE-GRN', i + 1, 4),
      parentBatches: [],
      quantity: randInt(100, 500),
      qualityStatus: i === 6 ? 'Quality Hold' as const : 'Accepted' as const,
      manufacturedDate: addDaysISO(today, -randInt(15, 60)),
      createdAt: ts,
      updatedAt: ts,
    })),
    ...productionOrders.slice(0, 15).map((po, i) => {
      const prod = products.find((p) => p.id === po.productId) ?? products[0];
      return {
        id: createId(),
        batchNumber: po.batchNumber ?? formatSequenceCode('POEAGE-BAT', i + 1, 4),
        batchType: prod.isSubassembly ? 'subassembly' as const : 'finished_goods' as const,
        itemType: 'product' as const,
        itemId: prod.id,
        itemCode: prod.productCode,
        itemName: prod.name,
        sourceRefType: 'production_order' as const,
        sourceRefId: po.id,
        sourceRefNumber: po.orderNumber,
        parentBatches: [formatSequenceCode('LOT-RM', (i % 15) + 1, 4), formatSequenceCode('LOT-RM', ((i + 3) % 15) + 1, 4)],
        quantity: po.completedQty || po.plannedQty,
        qualityStatus: po.status === 'Quality Hold' ? 'Quality Hold' as const : 'Accepted' as const,
        serialNumbers: prod.trackingType === 'serial' ? [`SN-${prod.productCode}-${100 + i}`, `SN-${prod.productCode}-${101 + i}`] : undefined,
        manufacturedDate: po.plannedStartDate,
        createdAt: ts,
        updatedAt: ts,
      };
    }),
  ];

  // 24. Quality Inspections, NCRs, CAPAs, Rework, Scrap
  const qualityInspections: QualityInspection[] = Array.from({ length: 24 }, (_, i) => {
    const type: QualityInspection['type'] = i < 8 ? 'incoming' : i < 16 ? 'in_process' : 'final';
    const isHold = i === 4 || i === 11 || i === 19;
    const isRej = i === 7 || i === 14;
    const po = productionOrders[i % productionOrders.length];
    const mat = materials[i % materials.length];
    const prod = products.find((p) => p.id === po.productId) ?? products[0];
    const qty = type === 'incoming' ? randInt(40, 120) : po.plannedQty;
    const held = isHold ? 3 : 0;
    const rej = isRej ? 2 : 0;
    return {
      id: createId(),
      inspectionNumber: formatSequenceCode('POEAGE-QI', i + 1, 4),
      type,
      referenceType: type === 'incoming' ? 'grn' : 'production_order',
      referenceId: po.id,
      referenceNumber: type === 'incoming' ? formatSequenceCode('POEAGE-GRN', i + 1, 4) : po.orderNumber,
      itemType: type === 'incoming' ? 'material' : 'product',
      itemId: type === 'incoming' ? mat.id : prod.id,
      itemName: type === 'incoming' ? mat.name : prod.name,
      batchNumber: type === 'incoming' ? formatSequenceCode('LOT-RM', (i % 15) + 1, 4) : po.batchNumber ?? '',
      supplierOrOrderRef: type === 'incoming' ? suppliers[i % suppliers.length].name : po.orderNumber,
      receivedOrInputQty: qty,
      sampleQty: Math.min(qty, Math.max(5, Math.floor(qty * 0.2))),
      acceptedQty: Math.max(0, qty - held - rej),
      heldQty: held,
      reworkQty: isHold ? 1 : 0,
      rejectedQty: rej,
      inspectorName: i % 2 === 0 ? 'Anitha Balakrishnan' : 'Kavitha S',
      inspectionDate: addDaysISO(today, -randInt(0, 22)),
      characteristics: [
        { name: 'Visual Finish (Demo Check)', targetRef: 'Standard Ref', observed: isHold ? 'Minor surface mark' : 'Acceptable', pass: !isHold },
        { name: 'Dimensional Check (Demo Ref)', targetRef: 'DWG-REF', observed: isRej ? 'Out of ref range' : 'Within ref range', pass: !isRej },
      ],
      disposition: isRej ? 'Rejected' : isHold ? 'Quality Hold' : 'Accepted',
      notes: 'Demonstration inspection record only — not a certification.',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const ncrs: NonConformanceReport[] = [
    { id: createId(), ncrNumber: 'POEAGE-NCR-0001', inspectionId: qualityInspections[4].id, itemType: 'material', itemId: materials[4].id, itemName: materials[4].name, batchNumber: 'LOT-RM-0005', sourceRef: 'POEAGE-GRN-0005', recordedIssue: 'Surface blemish noted on incoming demo sample.', affectedQty: 3, severity: 'Major', tempDisposition: 'Quarantine', assignedReviewer: 'Anitha Balakrishnan', dueDate: addDaysISO(today, 4), status: 'Disposition Pending', createdAt: ts, updatedAt: ts },
    { id: createId(), ncrNumber: 'POEAGE-NCR-0002', inspectionId: qualityInspections[11].id, itemType: 'product', itemId: products[2].id, itemName: products[2].name, batchNumber: 'POEAGE-BAT-0012', sourceRef: 'POEAGE-PRO-0012', recordedIssue: 'Alignment variance recorded at in-process check.', affectedQty: 3, severity: 'Major', tempDisposition: 'Quarantine', finalDisposition: 'Rework Approved', assignedReviewer: 'Senthil Murugan', dueDate: addDaysISO(today, 2), status: 'Rework Approved', createdAt: ts, updatedAt: ts },
    { id: createId(), ncrNumber: 'POEAGE-NCR-0003', inspectionId: qualityInspections[14].id, itemType: 'product', itemId: products[4].id, itemName: products[4].name, batchNumber: 'POEAGE-BAT-0015', sourceRef: 'POEAGE-PRO-0015', recordedIssue: 'Coating peel observed in demo review.', affectedQty: 2, severity: 'Minor', tempDisposition: 'Quarantine', finalDisposition: 'Scrap Approved', assignedReviewer: 'Anitha Balakrishnan', dueDate: addDaysISO(today, -1), status: 'Resolved', createdAt: ts, updatedAt: ts },
    { id: createId(), ncrNumber: 'POEAGE-NCR-0004', inspectionId: qualityInspections[19].id, itemType: 'product', itemId: products[0].id, itemName: products[0].name, batchNumber: 'POEAGE-BAT-0020', sourceRef: 'POEAGE-PRO-0020', recordedIssue: 'Missing fastener kit noted at final demo check.', affectedQty: 3, severity: 'Minor', tempDisposition: 'Review', assignedReviewer: 'Kavitha S', dueDate: addDaysISO(today, 5), status: 'Open', createdAt: ts, updatedAt: ts },
  ];

  const correctiveActions: CorrectiveAction[] = [
    { id: createId(), capaNumber: 'CAPA-0001', ncrId: ncrs[0].id, ncrNumber: ncrs[0].ncrNumber, recordedIssue: ncrs[0].recordedIssue, recordedCause: 'Packaging wrap tear noted on transit record.', assignedOwner: 'Vigneshwaran S', proposedAction: 'Update supplier packaging reminder note.', dueDate: addDaysISO(today, 10), status: 'In Progress', createdAt: ts, updatedAt: ts },
    { id: createId(), capaNumber: 'CAPA-0002', ncrId: ncrs[1].id, ncrNumber: ncrs[1].ncrNumber, recordedIssue: ncrs[1].recordedIssue, recordedCause: 'Fixture check overdue in demo log.', assignedOwner: 'Aravind Selvam', proposedAction: 'Add periodic fixture review entry.', dueDate: addDaysISO(today, 7), status: 'Action Planned', createdAt: ts, updatedAt: ts },
  ];

  const reworkOrders: ReworkOrder[] = [
    { id: createId(), reworkNumber: 'POEAGE-RW-0001', productionOrderId: productionOrders[4].id, ncrId: ncrs[1].id, batchNumber: 'POEAGE-BAT-0012', reworkQty: 3, recoveredQty: 2, scrappedQty: 0, workCentreId: workCentres[2].id, plannedDate: addDaysISO(today, 1), estimatedCostPaise: rupeesToPaise(2400), actualCostPaise: rupeesToPaise(1850), status: 'In Progress', notes: 'Controlled rework tracking.', createdAt: ts, updatedAt: ts },
    { id: createId(), reworkNumber: 'POEAGE-RW-0002', productionOrderId: productionOrders[14].id, batchNumber: 'POEAGE-BAT-0015', reworkQty: 2, recoveredQty: 2, scrappedQty: 0, workCentreId: workCentres[8].id, plannedDate: addDaysISO(today, -3), estimatedCostPaise: rupeesToPaise(1500), actualCostPaise: rupeesToPaise(1420), status: 'Completed', createdAt: ts, updatedAt: ts },
  ];

  const scrapRecords: ScrapRecord[] = [
    { id: createId(), scrapNumber: 'SCR-0001', scrapCategory: 'WIP Rejection', productionOrderId: productionOrders[4].id, operationName: 'CNC Machining', itemType: 'product', itemId: products[4].id, itemName: products[4].name, batchNumber: 'POEAGE-BAT-0005', quantity: 2, uom: 'Nos', reason: 'Surface finish defect (demo record)', estimatedCostPaise: rupeesToPaise(3600), approvalStatus: 'Posted', createdAt: ts, updatedAt: ts },
    { id: createId(), scrapNumber: 'SCR-0002', scrapCategory: 'Raw Material Scrap', itemType: 'material', itemId: materials[0].id, itemName: materials[0].name, batchNumber: 'LOT-RM-0001', quantity: 14, uom: 'kg', reason: 'Offcut sheet trimmings', estimatedCostPaise: rupeesToPaise(1288), approvalStatus: 'Approved', createdAt: ts, updatedAt: ts },
    { id: createId(), scrapNumber: 'SCR-0003', scrapCategory: 'Recoverable Material', itemType: 'material', itemId: materials[5].id, itemName: materials[5].name, batchNumber: 'LOT-RM-0006', quantity: 8, uom: 'kg', reason: 'Short bar end recovery', estimatedCostPaise: rupeesToPaise(992), approvalStatus: 'Pending', createdAt: ts, updatedAt: ts },
  ];

  // 25. Finished Goods Receipts
  const finishedGoodsReceipts: FinishedGoodsReceipt[] = productionOrders
    .filter((po) => po.status === 'Completed')
    .map((po, i) => {
      const unitCost = po.acceptedQty > 0 ? Math.round(po.plannedCostPaise / po.plannedQty) : 0;
      return {
        id: createId(),
        fgrNumber: formatSequenceCode('POEAGE-FGR', i + 1, 4),
        productionOrderId: po.id,
        productId: po.productId,
        productRevision: po.productRevision,
        batchNumber: po.batchNumber ?? formatSequenceCode('POEAGE-BAT', i + 1, 4),
        serialNumbers: [],
        receivedQty: po.completedQty,
        acceptedQty: po.acceptedQty,
        holdQty: 0,
        rejectedQty: po.rejectedQty,
        warehouseId: whFG.id,
        receiptDate: po.actualCompletionDate ?? today,
        allocatedUnitCostPaise: unitCost,
        totalCostPaise: unitCost * po.acceptedQty,
        notes: 'Posted from completed demo production order.',
        createdAt: ts,
        updatedAt: ts,
      };
    });

  // 26. Purchase Requests, POs, GRNs, Supplier Payments
  const purchaseRequests: PurchaseRequest[] = materials.slice(0, 8).map((m, i) => ({
    id: createId(),
    prNumber: formatSequenceCode('POEAGE-PR', i + 1, 4),
    materialId: m.id,
    materialName: m.name,
    quantity: Math.max(50, m.reorderLevel),
    uom: m.uom,
    requiredDate: addDaysISO(today, 7 + i * 2),
    sourceDemand: i % 2 === 0 ? 'Low Stock Level' : 'Production Requirement',
    plantId: plants[0].id,
    preferredSupplierId: m.preferredSupplierId,
    estimatedUnitCostPaise: m.unitCostPaise,
    priority: i < 2 ? 'High' : 'Normal',
    requestedBy: 'Pradeep Kumar',
    status: i < 4 ? 'Ordered' : 'Approved',
    createdAt: ts,
    updatedAt: ts,
  }));

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 12 }, (_, i) => {
    const sup = suppliers[i % 10];
    const mat = materials[i % materials.length];
    const qty = randInt(60, 250);
    const sub = qty * mat.unitCostPaise;
    const tax = Math.round(sub * 0.18);
    const status: PurchaseOrder['status'] = i < 4 ? 'Fully Received' : i < 8 ? 'Ordered' : i < 10 ? 'Partially Received' : 'Approved';
    return {
      id: createId(),
      poNumber: formatSequenceCode('POEAGE-PO', i + 1, 4),
      supplierId: sup.id,
      warehouseId: whRM.id,
      purchaseRequestId: purchaseRequests[i]?.id,
      orderDate: addDaysISO(today, -randInt(2, 30)),
      expectedDeliveryDate: addDaysISO(today, i < 6 ? randInt(-3, 8) : randInt(6, 20)),
      items: [{
        id: createId(),
        materialId: mat.id,
        materialName: mat.name,
        uom: mat.uom,
        quantity: qty,
        receivedQty: status === 'Fully Received' ? qty : status === 'Partially Received' ? Math.floor(qty * 0.5) : 0,
        unitCostPaise: mat.unitCostPaise,
        discountPercent: 0,
        taxPercent: 18,
      }],
      transportChargesPaise: rupeesToPaise(1500),
      subtotalPaise: sub,
      taxPaise: tax,
      totalPaise: sub + tax + rupeesToPaise(1500),
      paymentTermsDays: sup.paymentTermsDays,
      status,
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const goodsReceipts: GoodsReceipt[] = purchaseOrders.slice(0, 6).map((po, i) => {
    const item = po.items[0];
    const recQty = item.receivedQty || item.quantity;
    return {
      id: createId(),
      grnNumber: formatSequenceCode('POEAGE-GRN', i + 1, 4),
      purchaseOrderId: po.id,
      supplierId: po.supplierId,
      warehouseId: po.warehouseId,
      receiptDate: addDaysISO(today, -randInt(1, 18)),
      materialId: item.materialId,
      materialName: item.materialName,
      orderedQty: item.quantity,
      previouslyReceivedQty: 0,
      receivedQty: recQty,
      acceptedQty: recQty,
      lotNumber: formatSequenceCode('LOT-RM', i + 1, 4),
      unitCostPaise: item.unitCostPaise,
      totalCostPaise: recQty * item.unitCostPaise,
      inspectionRequired: true,
      inspectionStatus: 'Accepted',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const supplierPayments: SupplierPayment[] = goodsReceipts.slice(0, 4).map((grn, i) => ({
    id: createId(),
    paymentNumber: formatSequenceCode('SUP-PAY', i + 1, 4),
    supplierId: grn.supplierId,
    paymentDate: addDaysISO(today, -randInt(1, 12)),
    amountPaise: grn.totalCostPaise,
    allocatedPoId: grn.purchaseOrderId,
    method: 'Bank Transfer (Demo)',
    refPlaceholder: `TXN-SUP-${9000 + i}`,
    status: 'Posted',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 27. Subcontracting Job Work Orders
  const jobWorkOrders: JobWorkOrder[] = [
    { id: createId(), jwNumber: 'POEAGE-JW-0001', subcontractorId: suppliers[11].id, productionOrderId: productionOrders[0].id, operationName: 'Powder Coating Service', category: 'Surface Finishing', materialSentName: 'Industrial Base Frame', sentQty: 15, returnedUnusedQty: 0, receivedOutputQty: 10, recordedLossQty: 0, lotNumber: 'JW-LOT-001', sentDate: addDaysISO(today, -6), expectedReturnDate: addDaysISO(today, 2), serviceCostPaise: rupeesToPaise(12500), status: 'Partially Received', createdAt: ts, updatedAt: ts },
    { id: createId(), jwNumber: 'POEAGE-JW-0002', subcontractorId: suppliers[12].id, productionOrderId: productionOrders[1].id, operationName: 'Heat Treatment Documentation', category: 'Heat Treatment Documentation', materialSentName: 'Machined Shaft Assembly', sentQty: 20, returnedUnusedQty: 0, receivedOutputQty: 0, recordedLossQty: 0, lotNumber: 'JW-LOT-002', sentDate: addDaysISO(today, -4), expectedReturnDate: addDaysISO(today, 3), serviceCostPaise: rupeesToPaise(18000), status: 'In Process', createdAt: ts, updatedAt: ts },
    { id: createId(), jwNumber: 'POEAGE-JW-0003', subcontractorId: suppliers[14].id, productionOrderId: productionOrders[5].id, operationName: 'External Boring Operation', category: 'External Machining', materialSentName: 'Pump Housing Casting', sentQty: 12, returnedUnusedQty: 0, receivedOutputQty: 12, recordedLossQty: 0, lotNumber: 'JW-LOT-003', sentDate: addDaysISO(today, -15), expectedReturnDate: addDaysISO(today, -5), serviceCostPaise: rupeesToPaise(16800), status: 'Received', createdAt: ts, updatedAt: ts },
    { id: createId(), jwNumber: 'POEAGE-JW-0004', subcontractorId: suppliers[13].id, operationName: 'Structural Welding Support', category: 'Fabrication Service', materialSentName: 'MS Plate 16mm', sentQty: 100, returnedUnusedQty: 10, receivedOutputQty: 85, recordedLossQty: 5, lotNumber: 'JW-LOT-004', sentDate: addDaysISO(today, -20), expectedReturnDate: addDaysISO(today, -8), serviceCostPaise: rupeesToPaise(24000), status: 'Closed', createdAt: ts, updatedAt: ts },
  ];

  // 28. Maintenance Plans, Breakdowns, MWOs, Tools, Calibration
  const maintenancePlans: MaintenancePlan[] = machines.slice(0, 10).map((m, i) => ({
    id: createId(),
    planCode: formatSequenceCode('MP', i + 1, 3),
    machineId: m.id,
    category: i % 3 === 0 ? 'Preventive Maintenance' : 'Professional Inspection Record',
    manufacturerRef: m.docRef,
    lastServiceDate: addDaysISO(today, -randInt(15, 55)),
    intervalDays: m.maintenanceIntervalDays,
    nextReviewDate: addDaysISO(today, i === 7 ? -2 : randInt(3, 40)),
    assignedTechnician: i % 2 === 0 ? 'Aravind Selvam' : 'Balaji R',
    plannedDowntimeHours: 4,
    checklist: ['Administrative visual log', 'Recorded status review', 'Spares inventory check'],
    notes: 'Demo maintenance reminder — not a safety certification.',
    createdAt: ts,
    updatedAt: ts,
  }));

  const breakdowns: BreakdownRecord[] = [
    { id: createId(), breakdownNumber: 'BRK-0001', machineId: machines[11].id, workCentreId: machines[11].workCentreId, reportedAt: `${today}T07:30:00.000Z`, concernSummary: 'Hydraulic pressure alert logged by supervisor (demo).', affectedOrderIds: [productionOrders[3].id], downtimeStart: `${today}T07:30:00.000Z`, downtimeHours: 6, assignedTechnician: 'Balaji R', priority: 'High', estimatedRestoreDate: addDaysISO(today, 1), status: 'Under Maintenance', observations: 'Simulated breakdown entry affecting scheduling availability.', createdAt: ts, updatedAt: ts },
    { id: createId(), breakdownNumber: 'BRK-0002', machineId: machines[14].id, workCentreId: machines[14].workCentreId, reportedAt: `${addDaysISO(today, -1)}T14:00:00.000Z`, concernSummary: 'Control panel inspection requested (demo).', affectedOrderIds: [], downtimeStart: `${addDaysISO(today, -1)}T14:00:00.000Z`, downtimeHours: 4, assignedTechnician: 'Aravind Selvam', priority: 'Normal', estimatedRestoreDate: addDaysISO(today, 2), status: 'Awaiting Parts', createdAt: ts, updatedAt: ts },
    { id: createId(), breakdownNumber: 'BRK-0003', machineId: machines[3].id, workCentreId: machines[3].workCentreId, reportedAt: `${addDaysISO(today, -12)}T09:00:00.000Z`, concernSummary: 'Coolant pump check completed (demo).', affectedOrderIds: [], downtimeStart: `${addDaysISO(today, -12)}T09:00:00.000Z`, downtimeHours: 3, assignedTechnician: 'Balaji R', priority: 'Normal', estimatedRestoreDate: addDaysISO(today, -11), status: 'Closed', createdAt: ts, updatedAt: ts },
  ];

  const maintenanceWorkOrders: MaintenanceWorkOrder[] = [
    { id: createId(), mwoNumber: 'POEAGE-MWO-0001', sourceType: 'breakdown', sourceId: breakdowns[0].id, machineId: machines[11].id, assignedTechnician: 'Balaji R', scheduledStart: today, scheduledFinish: addDaysISO(today, 1), actualStart: today, workScope: 'Review reported hydraulic alert and document status.', sparePartsUsed: 'Seal Kit (Demo)', maintenanceCostPaise: rupeesToPaise(4500), status: 'In Progress', createdAt: ts, updatedAt: ts },
    { id: createId(), mwoNumber: 'POEAGE-MWO-0002', sourceType: 'plan', sourceId: maintenancePlans[7].id, machineId: machines[7].id, assignedTechnician: 'Aravind Selvam', scheduledStart: today, scheduledFinish: today, workScope: 'Scheduled preventive maintenance documentation.', sparePartsUsed: 'Filter Element (Demo)', maintenanceCostPaise: rupeesToPaise(3200), status: 'Assigned', createdAt: ts, updatedAt: ts },
    { id: createId(), mwoNumber: 'POEAGE-MWO-0003', sourceType: 'breakdown', sourceId: breakdowns[2].id, machineId: machines[3].id, assignedTechnician: 'Balaji R', scheduledStart: addDaysISO(today, -12), scheduledFinish: addDaysISO(today, -11), actualStart: addDaysISO(today, -12), actualCompletion: addDaysISO(today, -11), workScope: 'Coolant line review documented.', sparePartsUsed: 'Hose Clamp', maintenanceCostPaise: rupeesToPaise(1800), status: 'Completed', createdAt: ts, updatedAt: ts },
  ];

  const tools: ToolAsset[] = Array.from({ length: 12 }, (_, i) => ({
    id: createId(),
    toolCode: formatSequenceCode('POEAGE-TL', i + 1, 3),
    name: ['Digital Vernier Caliper 300mm', 'Outside Micrometer 0–50mm', 'Welding Fixture WF-01', 'Drilling Jig DJ-02', 'Bore Gauge Set', 'Torque Wrench 100Nm', 'Height Gauge 600mm', 'Press Die PD-04', 'Assembly Fixture AF-03', 'Dial Indicator Set', 'Pneumatic Nutrunner', 'Thread Plug Gauge M16'][i],
    category: i < 2 || i === 4 || i === 6 || i === 9 || i === 11 ? 'Inspection Instruments' : i % 2 === 0 ? 'Fixtures' : 'Assembly Tools',
    serialRef: `TL-SN-${300 + i}`,
    workCentreId: workCentres[i % workCentres.length].id,
    storageLocation: 'Tool Store Crib T1',
    condition: i === 5 ? 'Fair' : 'Good',
    reviewDueDate: addDaysISO(today, i === 1 ? -5 : i === 4 ? 7 : randInt(25, 120)),
    calibrationRequired: i < 2 || i === 4 || i === 6 || i === 9 || i === 11,
    status: i % 4 === 0 ? 'Issued' : 'Available',
    assignedEmployee: i % 4 === 0 ? employees[13 + (i % 6)].name : undefined,
    createdAt: ts,
    updatedAt: ts,
  }));

  const calibrations: CalibrationRecord[] = tools
    .filter((t) => t.calibrationRequired)
    .map((t, i) => ({
      id: createId(),
      calNumber: formatSequenceCode('CAL', i + 1, 4),
      toolId: t.id,
      instrumentName: t.name,
      instrumentCategory: t.category,
      calibrationDate: addDaysISO(today, -randInt(90, 320)),
      nextReviewDate: t.reviewDueDate,
      externalProvider: 'Southern Metrology Labs (Fictional)',
      docRef: `CERT-DEMO-${700 + i}`,
      recordedResult: 'Simulated Pass Record',
      reviewer: 'Anitha Balakrishnan',
      status: i === 1 ? 'Overdue' : i === 2 ? 'Expiring Soon' : 'Current Record',
      notes: 'Fictional calibration record — not a valid calibration certificate.',
      createdAt: ts,
      updatedAt: ts,
    }));

  // 29. Dispatch Schedules, Delivery Challans, Invoices, Customer Payments
  const dispatchSchedules: DispatchSchedule[] = salesOrders.slice(0, 10).map((so, i) => {
    const item = so.items[0];
    return {
      id: createId(),
      dispatchNumber: formatSequenceCode('DSP', i + 1, 4),
      salesOrderId: so.id,
      customerId: so.customerId,
      productId: item.productId,
      requiredQty: item.quantity,
      allocatedQty: item.allocatedFgQty,
      batchNumber: formatSequenceCode('POEAGE-BAT', (i % 10) + 1, 4),
      scheduledDate: item.promisedDate,
      transportRef: `TRN-DEMO-${400 + i}`,
      coordinator: 'Gopinath K',
      status: so.status === 'Completed' || so.status === 'Dispatched' ? 'Dispatched' : so.status === 'Ready for Dispatch' ? 'Ready' : so.status === 'Partially Fulfilled' ? 'Partially Dispatched' : 'Awaiting Production',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const deliveryChallans: DeliveryChallan[] = salesOrders
    .filter((so) => ['Dispatched', 'Completed', 'Partially Fulfilled'].includes(so.status))
    .map((so, i) => {
      const item = so.items[0];
      const prod = products.find((p) => p.id === item.productId) ?? products[0];
      const qty = item.dispatchedQty || Math.floor(item.quantity / 2);
      const unitCogs = prod.standardCostPaise;
      return {
        id: createId(),
        challanNumber: formatSequenceCode('POEAGE-DC', i + 1, 4),
        salesOrderId: so.id,
        customerId: so.customerId,
        deliveryAddress: customers.find((c) => c.id === so.customerId)?.deliveryAddress ?? 'Customer Works',
        dispatchDate: addDaysISO(today, -randInt(1, 20)),
        items: [{ productId: prod.id, productName: prod.name, quantity: qty, batchNumber: formatSequenceCode('POEAGE-BAT', (i % 10) + 1, 4), unitCogsPaise: unitCogs }],
        totalCogsPaise: qty * unitCogs,
        packagingInfo: 'Wooden pallets / industrial crates (demo)',
        transportRef: `LR-DEMO-${600 + i}`,
        status: 'Posted',
        createdAt: ts,
        updatedAt: ts,
      };
    });

  const invoices: Invoice[] = Array.from({ length: 18 }, (_, i) => {
    const cust = customers[i % customers.length];
    const so = salesOrders[i % salesOrders.length];
    const prod = products[i % 11];
    const qty = randInt(6, 40);
    const sub = qty * prod.sellingPricePaise;
    const tax = Math.round(sub * 0.18);
    const total = Math.round((sub + tax) / 100) * 100;
    const invDate = addDaysISO(today, -randInt(2, 95));
    const dueDate = addDaysISO(invDate, cust.paymentTermsDays);
    const isPaid = i % 3 === 0;
    const isPartial = i % 3 === 1;
    const paidPaise = isPaid ? total : isPartial ? Math.round(total * 0.45) : 0;
    const status: Invoice['status'] = isPaid ? 'Paid' : isPartial ? 'Partially Paid' : dueDate < today ? 'Overdue' : 'Unpaid';
    return {
      id: createId(),
      invoiceNumber: formatSequenceCode('POEAGE-INV', i + 1, 4),
      customerId: cust.id,
      salesOrderId: so.id,
      invoiceType: i % 6 === 0 ? 'Job Work Service' : 'Product Sale',
      invoiceDate: invDate,
      dueDate,
      items: [{ id: createId(), description: prod.name, productId: prod.id, quantity: qty, unitPricePaise: prod.sellingPricePaise, discountPercent: 0, taxPercent: 18, cogsPaise: qty * prod.standardCostPaise }],
      subtotalPaise: sub,
      discountPaise: 0,
      taxPaise: tax,
      roundOffPaise: total - (sub + tax),
      totalPaise: total,
      paidPaise,
      creditPaise: 0,
      totalCogsPaise: qty * prod.standardCostPaise,
      status,
      paymentTermsDays: cust.paymentTermsDays,
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const customerPayments: CustomerPayment[] = invoices
    .filter((inv) => inv.paidPaise > 0)
    .map((inv, i) => ({
      id: createId(),
      paymentNumber: formatSequenceCode('POEAGE-PAY', i + 1, 4),
      customerId: inv.customerId,
      paymentDate: addDaysISO(inv.invoiceDate, randInt(3, 22)),
      amountPaise: inv.paidPaise,
      allocatedInvoiceId: inv.id,
      method: pick(['Bank Transfer (Demo)', 'NEFT/RTGS (Demo)', 'Cheque (Demo)']),
      refPlaceholder: `UTR-DEMO-${5000 + i}`,
      isAdvance: false,
      status: 'Posted',
      createdAt: ts,
      updatedAt: ts,
    }));

  // 30. Expenses (20)
  const expCategories: Expense['category'][] = ['Factory Utilities', 'Labour Expenses', 'Machine Maintenance', 'Transportation', 'Packaging', 'Workshop Expenses', 'Tooling Expenses', 'Administration', 'General Overheads'];
  const expenses: Expense[] = Array.from({ length: 20 }, (_, i) => {
    const category = expCategories[i % expCategories.length];
    return {
      id: createId(),
      expenseNumber: formatSequenceCode('POEAGE-EXP', i + 1, 4),
      date: addDaysISO(today, -randInt(1, 55)),
      category,
      isDirectProductionCost: ['Factory Utilities', 'Labour Expenses', 'Machine Maintenance', 'Workshop Expenses', 'Tooling Expenses'].includes(category),
      amountPaise: rupeesToPaise(randInt(4500, 65000)),
      plantId: plants[i % plants.length].id,
      departmentId: departments[i % departments.length].id,
      paymentMethod: 'Bank Transfer (Demo)',
      approvalStatus: i < 17 ? 'Posted' : 'Approved',
      notes: 'Simulated operating expense.',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 31. Attendance & Labour Allocations
  const attendance: AttendanceRecord[] = employees.slice(0, 18).map((emp, i) => ({
    id: createId(),
    employeeId: emp.id,
    date: today,
    shiftId: emp.shiftId,
    checkIn: emp.status === 'On Leave' ? undefined : '06:02',
    checkOut: emp.status === 'On Leave' ? undefined : '14:05',
    status: emp.status === 'On Leave' ? 'Leave' : i === 11 ? 'Half Day' : 'Present',
    workingHours: emp.status === 'On Leave' ? 0 : i === 11 ? 4 : 7.5,
    createdAt: ts,
    updatedAt: ts,
  }));

  const labourAllocations: LabourAllocation[] = jobCards.slice(0, 18).map((jc, i) => {
    const emp = employees[13 + (i % 8)];
    return {
      id: createId(),
      productionOrderId: jc.productionOrderId,
      jobCardId: jc.id,
      employeeId: emp.id,
      shiftId: jc.shiftId,
      plannedHours: jc.plannedHours,
      recordedHours: jc.recordedHours,
      hourlyCostRatePaise: emp.hourlyCostPaise,
      date: today,
      status: jc.status === 'Completed' ? 'Completed' : jc.status === 'In Progress' ? 'Active' : 'Assigned',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 32. Documents, Notifications, Activity Logs
  const documents: AppDocument[] = [
    ...salesOrders.slice(0, 5).map((so, i) => ({ id: createId(), docNumber: `DOC-SO-${i + 1}`, title: `Sales Order ${so.orderNumber}`, category: 'Sales Order', relatedRef: so.orderNumber, date: so.orderDate, format: 'PDF' as const, createdAt: ts, updatedAt: ts })),
    ...productionOrders.slice(0, 5).map((po, i) => ({ id: createId(), docNumber: `DOC-PRO-${i + 1}`, title: `Production Order ${po.orderNumber}`, category: 'Production Order', relatedRef: po.orderNumber, date: po.plannedStartDate, format: 'PDF' as const, createdAt: ts, updatedAt: ts })),
    ...invoices.slice(0, 5).map((inv, i) => ({ id: createId(), docNumber: `DOC-INV-${i + 1}`, title: `Invoice ${inv.invoiceNumber}`, category: 'Invoice', relatedRef: inv.invoiceNumber, date: inv.invoiceDate, format: 'PDF' as const, createdAt: ts, updatedAt: ts })),
  ];

  const notifications: AppNotification[] = [
    { id: createId(), type: 'critical', title: 'Machine Breakdown Reported', message: 'Shearing Machine SM-03 logged a demo breakdown affecting fabrication scheduling.', linkPath: '/breakdowns', dedupKey: 'seed-brk-001', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: createId(), type: 'quality', title: 'Open Quality Hold — NCR Pending', message: 'POEAGE-NCR-0001 (LOT-RM-0005) has 3 units in quarantine awaiting disposition.', linkPath: '/quality/ncr', dedupKey: 'seed-ncr-001', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: createId(), type: 'warning', title: 'Material Shortage Detected', message: '6 raw materials are below safety stock. Run the MRP Engine to review purchase suggestions.', linkPath: '/mrp', dedupKey: 'seed-mrp-001', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: createId(), type: 'maintenance', title: 'Calibration Review Overdue', message: 'Outside Micrometer 0–50mm review date has passed (demo reminder).', linkPath: '/calibration', dedupKey: 'seed-cal-001', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: createId(), type: 'finance', title: 'Overdue Customer Invoices', message: 'One or more invoices are past due. Review Outstanding Collections.', linkPath: '/collections', dedupKey: 'seed-inv-001', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
  ];

  const activityLogs: ActivityLog[] = [
    { id: createId(), actorName: 'System', actorRole: 'Administrator', actionType: 'create', module: 'System', recordRef: 'INIT', description: 'Initialized Poeage ForgeWorks demonstration database with interconnected manufacturing records.', createdAt: ts, updatedAt: ts },
    { id: createId(), actorName: 'Divya Krishnan', actorRole: 'Engineering Coordinator', actionType: 'approve', module: 'BOM', recordRef: 'POEAGE-BOM-0001', description: 'Approved multi-level BOM revisions for active product catalogue.', createdAt: ts, updatedAt: ts },
    { id: createId(), actorName: 'Anitha Balakrishnan', actorRole: 'Quality Inspector', actionType: 'inspect', module: 'Quality', recordRef: 'POEAGE-NCR-0001', description: 'Placed LOT-RM-0005 under Quality Hold pending review.', createdAt: ts, updatedAt: ts },
    { id: createId(), actorName: 'Aravind Selvam', actorRole: 'Maintenance Manager', actionType: 'update', module: 'Maintenance', recordRef: 'BRK-0001', description: 'Recorded breakdown alert for Shearing Machine SM-03.', createdAt: ts, updatedAt: ts },
  ];

  // 33. Number Sequences
  const sequences: NumberSequence[] = [
    { prefix: 'POEAGE-LD', label: 'Lead / Enquiry', nextValue: leads.length + 1, padLength: 4 },
    { prefix: 'POEAGE-CUS', label: 'Customer', nextValue: customers.length + 1, padLength: 4 },
    { prefix: 'POEAGE-QTN', label: 'Quotation', nextValue: quotations.length + 1, padLength: 4 },
    { prefix: 'POEAGE-SO', label: 'Sales Order', nextValue: salesOrders.length + 1, padLength: 4 },
    { prefix: 'POEAGE-PRD', label: 'Product', nextValue: products.length + 1, padLength: 4 },
    { prefix: 'POEAGE-MAT', label: 'Material', nextValue: materials.length + 1, padLength: 4 },
    { prefix: 'POEAGE-BOM', label: 'BOM', nextValue: boms.length + 1, padLength: 4 },
    { prefix: 'POEAGE-RT', label: 'Routing', nextValue: routings.length + 1, padLength: 4 },
    { prefix: 'POEAGE-DOC', label: 'Engineering Doc', nextValue: engineeringDocs.length + 1, padLength: 4 },
    { prefix: 'POEAGE-EC', label: 'Engineering Change', nextValue: engineeringChanges.length + 1, padLength: 4 },
    { prefix: 'POEAGE-PLN', label: 'Production Plan', nextValue: productionPlans.length + 1, padLength: 4 },
    { prefix: 'POEAGE-MRP', label: 'MRP Run', nextValue: 1, padLength: 4 },
    { prefix: 'POEAGE-PRO', label: 'Production Order', nextValue: productionOrders.length + 1, padLength: 4 },
    { prefix: 'POEAGE-JC', label: 'Job Card', nextValue: jcCounter, padLength: 4 },
    { prefix: 'POEAGE-MR', label: 'Material Request', nextValue: materialRequests.length + 1, padLength: 4 },
    { prefix: 'POEAGE-MI', label: 'Material Issue', nextValue: materialIssues.length + 1, padLength: 4 },
    { prefix: 'POEAGE-QI', label: 'Quality Inspection', nextValue: qualityInspections.length + 1, padLength: 4 },
    { prefix: 'POEAGE-NCR', label: 'NCR', nextValue: ncrs.length + 1, padLength: 4 },
    { prefix: 'POEAGE-RW', label: 'Rework Order', nextValue: reworkOrders.length + 1, padLength: 4 },
    { prefix: 'SCR', label: 'Scrap Record', nextValue: scrapRecords.length + 1, padLength: 4 },
    { prefix: 'POEAGE-BAT', label: 'Batch', nextValue: 35, padLength: 4 },
    { prefix: 'POEAGE-PR', label: 'Purchase Request', nextValue: purchaseRequests.length + 1, padLength: 4 },
    { prefix: 'POEAGE-PO', label: 'Purchase Order', nextValue: purchaseOrders.length + 1, padLength: 4 },
    { prefix: 'POEAGE-GRN', label: 'Goods Receipt', nextValue: goodsReceipts.length + 1, padLength: 4 },
    { prefix: 'POEAGE-JW', label: 'Job Work Order', nextValue: jobWorkOrders.length + 1, padLength: 4 },
    { prefix: 'POEAGE-MWO', label: 'Maintenance WO', nextValue: maintenanceWorkOrders.length + 1, padLength: 4 },
    { prefix: 'BRK', label: 'Breakdown', nextValue: breakdowns.length + 1, padLength: 4 },
    { prefix: 'POEAGE-FGR', label: 'Finished Goods Receipt', nextValue: finishedGoodsReceipts.length + 1, padLength: 4 },
    { prefix: 'POEAGE-DC', label: 'Delivery Challan', nextValue: deliveryChallans.length + 1, padLength: 4 },
    { prefix: 'POEAGE-INV', label: 'Invoice', nextValue: invoices.length + 1, padLength: 4 },
    { prefix: 'POEAGE-PAY', label: 'Customer Payment', nextValue: customerPayments.length + 1, padLength: 4 },
    { prefix: 'SUP-PAY', label: 'Supplier Payment', nextValue: supplierPayments.length + 1, padLength: 4 },
    { prefix: 'POEAGE-EXP', label: 'Expense', nextValue: expenses.length + 1, padLength: 4 },
    { prefix: 'MOV', label: 'Stock Movement', nextValue: stockMovements.length + 1, padLength: 5 },
    { prefix: 'RES', label: 'Reservation', nextValue: materialReservations.length + 1, padLength: 4 },
    { prefix: 'TRF', label: 'Stock Transfer', nextValue: 1, padLength: 4 },
    { prefix: 'ADJ', label: 'Stock Adjustment', nextValue: 1, padLength: 4 },
    { prefix: 'PRT', label: 'Purchase Return', nextValue: 1, padLength: 4 },
    { prefix: 'CAPA', label: 'Corrective Action', nextValue: correctiveActions.length + 1, padLength: 4 },
    { prefix: 'CAL', label: 'Calibration Record', nextValue: calibrations.length + 1, padLength: 4 },
    { prefix: 'DSP', label: 'Dispatch Schedule', nextValue: dispatchSchedules.length + 1, padLength: 4 },
  ];

  // 34. Settings
  const settings: ApplicationSettings = {
    id: 'default',
    businessName: 'Poeage ForgeWorks Demo Industries',
    address: 'Plot 14, Industrial Estate, Coimbatore, Tamil Nadu 641014 (Fictional)',
    phonePlaceholder: '+91 422 XXX XXXX',
    email: 'demo@example.com',
    sampleTaxRef: 'DEMO-GST-33XXXXX0000X1Z5',
    defaultCurrency: 'INR',
    defaultTaxPercent: 18,
    defaultOverheadPercent: 8,
    defaultPaymentTermsDays: 30,
    mrpHorizonDays: 60,
    dateFormat: 'dd MMM yyyy',
    timezone: 'Asia/Kolkata',
    updatedAt: ts,
  };

  // Write everything inside one transaction
  await db.transaction('rw', db.tables, async () => {
    await db.plants.bulkPut(plants);
    await db.departments.bulkPut(departments);
    await db.warehouses.bulkPut(warehouses);
    await db.shifts.bulkPut(shifts);
    await db.workCentres.bulkPut(workCentres);
    await db.machines.bulkPut(machines);
    await db.employees.bulkPut(employees);
    await db.suppliers.bulkPut(suppliers);
    await db.materials.bulkPut(materials);
    await db.products.bulkPut(products);
    await db.boms.bulkPut(boms);
    await db.routings.bulkPut(routings);
    await db.engineeringDocs.bulkPut(engineeringDocs);
    await db.engineeringChanges.bulkPut(engineeringChanges);
    await db.customers.bulkPut(customers);
    await db.leads.bulkPut(leads);
    await db.quotations.bulkPut(quotations);
    await db.salesOrders.bulkPut(salesOrders);
    await db.productionPlans.bulkPut(productionPlans);
    await db.productionOrders.bulkPut(productionOrders);
    await db.jobCards.bulkPut(jobCards);
    await db.inventoryBalances.bulkPut(inventoryBalances);
    await db.stockMovements.bulkPut(stockMovements);
    await db.materialReservations.bulkPut(materialReservations);
    await db.materialRequests.bulkPut(materialRequests);
    await db.materialIssues.bulkPut(materialIssues);
    await db.batches.bulkPut(batches);
    await db.qualityInspections.bulkPut(qualityInspections);
    await db.ncrs.bulkPut(ncrs);
    await db.correctiveActions.bulkPut(correctiveActions);
    await db.reworkOrders.bulkPut(reworkOrders);
    await db.scrapRecords.bulkPut(scrapRecords);
    await db.finishedGoodsReceipts.bulkPut(finishedGoodsReceipts);
    await db.purchaseRequests.bulkPut(purchaseRequests);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.goodsReceipts.bulkPut(goodsReceipts);
    await db.supplierPayments.bulkPut(supplierPayments);
    await db.jobWorkOrders.bulkPut(jobWorkOrders);
    await db.maintenancePlans.bulkPut(maintenancePlans);
    await db.breakdowns.bulkPut(breakdowns);
    await db.maintenanceWorkOrders.bulkPut(maintenanceWorkOrders);
    await db.tools.bulkPut(tools);
    await db.calibrations.bulkPut(calibrations);
    await db.dispatchSchedules.bulkPut(dispatchSchedules);
    await db.deliveryChallans.bulkPut(deliveryChallans);
    await db.invoices.bulkPut(invoices);
    await db.customerPayments.bulkPut(customerPayments);
    await db.expenses.bulkPut(expenses);
    await db.attendance.bulkPut(attendance);
    await db.labourAllocations.bulkPut(labourAllocations);
    await db.documents.bulkPut(documents);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
    await db.sequences.bulkPut(sequences);
    await db.settings.put(settings);
  });
}
