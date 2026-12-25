import Dexie, { type Table } from 'dexie';
import type {
  ProductionCompanyProfile,
  Branch,
  ReferenceCounter,
  AppSettings,
  FilmProject,
  ProductionMilestone,
  Script,
  ScriptVersion,
  Scene,
  Character,
  Artist,
  CastingCall,
  CastingApplication,
  Audition,
  ArtistEngagement,
  CrewMember,
  CrewAssignment,
  ProductionTask,
  ShootDay,
  CallSheet,
  DailyProductionReport,
  Shot,
  StoryboardPanel,
  ContinuityRecord,
  LocationItem,
  LocationReservation,
  SetRecord,
  PropItem,
  CostumeItem,
  EquipmentItem,
  EquipmentReservation,
  LogisticsRecord,
  MediaAsset,
  MediaBlob,
  PostTask,
  BudgetItem,
  ArtistFee,
  CrewPayment,
  Vendor,
  PurchaseOrder,
  Expense,
  PettyCashEntry,
  Invoice,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  NotificationItem,
  ActivityLog,
} from './schema';

export class PoeageFilmDatabase extends Dexie {
  companyProfile!: Table<ProductionCompanyProfile, string>;
  branches!: Table<Branch, string>;
  counters!: Table<ReferenceCounter, string>;
  settings!: Table<AppSettings, string>;
  projects!: Table<FilmProject, string>;
  milestones!: Table<ProductionMilestone, string>;
  scripts!: Table<Script, string>;
  scriptVersions!: Table<ScriptVersion, string>;
  scenes!: Table<Scene, string>;
  characters!: Table<Character, string>;
  artists!: Table<Artist, string>;
  castingCalls!: Table<CastingCall, string>;
  applications!: Table<CastingApplication, string>;
  auditions!: Table<Audition, string>;
  engagements!: Table<ArtistEngagement, string>;
  crew!: Table<CrewMember, string>;
  crewAssignments!: Table<CrewAssignment, string>;
  tasks!: Table<ProductionTask, string>;
  shootDays!: Table<ShootDay, string>;
  callSheets!: Table<CallSheet, string>;
  dailyReports!: Table<DailyProductionReport, string>;
  shots!: Table<Shot, string>;
  storyboards!: Table<StoryboardPanel, string>;
  continuity!: Table<ContinuityRecord, string>;
  locations!: Table<LocationItem, string>;
  locationReservations!: Table<LocationReservation, string>;
  sets!: Table<SetRecord, string>;
  props!: Table<PropItem, string>;
  costumes!: Table<CostumeItem, string>;
  equipment!: Table<EquipmentItem, string>;
  equipmentReservations!: Table<EquipmentReservation, string>;
  logistics!: Table<LogisticsRecord, string>;
  mediaAssets!: Table<MediaAsset, string>;
  mediaBlobs!: Table<MediaBlob, string>;
  postTasks!: Table<PostTask, string>;
  budgetItems!: Table<BudgetItem, string>;
  artistFees!: Table<ArtistFee, string>;
  crewPayments!: Table<CrewPayment, string>;
  vendors!: Table<Vendor, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  expenses!: Table<Expense, string>;
  pettyCash!: Table<PettyCashEntry, string>;
  invoices!: Table<Invoice, string>;
  employees!: Table<Employee, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payroll!: Table<PayrollRecord, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor() {
    super('poeage-film-erp-db');
    this.version(1).stores({
      companyProfile: 'id',
      branches: 'id, code',
      counters: 'key',
      settings: 'id',
      projects: 'id, ref, status, branchId, type',
      milestones: 'id, projectId, status',
      scripts: 'id, ref, projectId, status',
      scriptVersions: 'id, scriptId, projectId, versionNumber',
      scenes: 'id, projectId, sceneNumber, status',
      characters: 'id, ref, projectId, category, assignedArtistId',
      artists: 'id, ref, category, availability, city',
      castingCalls: 'id, ref, projectId, characterId, status',
      applications: 'id, ref, castingCallId, projectId, characterId, artistId, stage',
      auditions: 'id, ref, projectId, characterId, applicationId, artistId, date, status',
      engagements: 'id, ref, projectId, characterId, artistId, status',
      crew: 'id, ref, department, availability, branchId',
      crewAssignments: 'id, projectId, shootDayId, crewMemberId, startDate',
      tasks: 'id, projectId, department, status, dueDate',
      shootDays: 'id, ref, projectId, dayNumber, date, status, locationId',
      callSheets: 'id, ref, projectId, shootDayId, status',
      dailyReports: 'id, ref, projectId, shootDayId, date',
      shots: 'id, projectId, sceneId, status',
      storyboards: 'id, projectId, sceneId, order',
      continuity: 'id, projectId, sceneId, shootDayId',
      locations: 'id, code, category, city, availability',
      locationReservations: 'id, projectId, shootDayId, locationId, date, status',
      sets: 'id, projectId, status',
      props: 'id, code, category',
      costumes: 'id, code, projectId, characterId, artistId, status',
      equipment: 'id, ref, category, branchId, status',
      equipmentReservations: 'id, projectId, shootDayId, equipmentId, startDate, status',
      logistics: 'id, type, projectId, shootDayId, date',
      mediaAssets: 'id, ref, projectId, category, reviewStatus',
      mediaBlobs: 'id',
      postTasks: 'id, projectId, discipline, stage, status',
      budgetItems: 'id, projectId, department, category',
      artistFees: 'id, ref, projectId, artistId, engagementId, status',
      crewPayments: 'id, ref, projectId, crewMemberId, status',
      vendors: 'id, code, category, status',
      purchaseOrders: 'id, ref, projectId, vendorId, status',
      expenses: 'id, ref, projectId, shootDayId, category, status, date',
      pettyCash: 'id, projectId, date, type',
      invoices: 'id, ref, projectId, status',
      employees: 'id, ref, department, branchId, active',
      attendance: 'id, employeeId, date, status',
      leaveRequests: 'id, employeeId, status',
      payroll: 'id, employeeId, month, status',
      notifications: 'id, category, read, dismissed, createdAt',
      activityLogs: 'id, module, timestamp',
    });
  }
}

export const db = new PoeageFilmDatabase();

export async function logActivity(
  module: string,
  action: string,
  recordRef: string,
  description: string,
  userRole = 'Super Administrator'
) {
  try {
    await db.activityLogs.put({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      module,
      action,
      recordRef,
      description,
      userRole,
      timestamp: new Date().toISOString(),
    });
  } catch {
    // Non-fatal logging failure
  }
}
