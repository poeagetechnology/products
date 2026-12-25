import type { RoleId } from '@/config/permissions';

export interface BaseEntity {
  id: string;
  referenceNumber?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  branchId?: string;
  projectId?: string;
  archivedAt?: string | null;
}

export interface PracticeProfile {
  id: string;
  practiceName: string;
  shortName: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  website: string;
  gstin: string;
  registrationNumber: string;
  authorizedRepresentative: string;
  currency: 'INR';
  defaultGstRate: number;
  financialYearStart: string;
  workingHoursPerWeek: number;
  workingDaysPerWeek: number;
  proposalValidityDays: number;
  defaultTargetMarginPct: number;
  minMarginWarningPct: number;
  drawingNumberFormat: string;
  revisionScheme: 'P' | 'R' | 'C';
  proposalFooter: string;
  invoiceFooter: string;
  updatedAt: string;
}

export interface Branch extends BaseEntity {
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  managerName: string;
  status: 'Active' | 'Inactive';
}

export interface Enquiry extends BaseEntity {
  enquiryNumber: string;
  clientName: string;
  companyName?: string;
  contactPerson: string;
  mobile: string;
  email: string;
  location: string;
  buildingType: string;
  projectCategory: string;
  plotArea: number;
  areaUnit: 'sq.ft' | 'sq.m';
  proposedBuiltUpArea: number;
  floors: number;
  estimatedConstructionBudget: number;
  estimatedProfessionalFee: number;
  leadSource: string;
  assignedArchitectId: string;
  assignedArchitectName: string;
  nextFollowUpDate: string;
  lastContactDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status:
    | 'New'
    | 'Contacted'
    | 'Qualified'
    | 'Consultation scheduled'
    | 'Site information pending'
    | 'Feasibility review'
    | 'Proposal requested'
    | 'Proposal submitted'
    | 'Negotiation'
    | 'Appointed'
    | 'Lost'
    | 'On hold';
  probability: number;
  daysInStage: number;
  initialRequirements: string;
  lostReason?: string;
  convertedClientId?: string;
  convertedProjectId?: string;
  notes?: string;
}

export interface Client extends BaseEntity {
  clientCode: string;
  name: string;
  organizationName?: string;
  clientType:
    | 'Individual'
    | 'Family'
    | 'Property developer'
    | 'Corporate organization'
    | 'Educational institution'
    | 'Healthcare organization'
    | 'Hospitality company'
    | 'Industrial organization'
    | 'Government or public organization'
    | 'Non-profit organization';
  primaryContact: string;
  designation?: string;
  mobile: string;
  alternateMobile?: string;
  email: string;
  billingAddress: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  gstin?: string;
  paymentTerms: string;
  preferredCommunication: 'Email' | 'Phone' | 'WhatsApp' | 'In-person';
  status: 'Active' | 'Inactive' | 'Prospect';
  notes?: string;
}

export interface ClientContact extends BaseEntity {
  clientId: string;
  clientName: string;
  name: string;
  designation: string;
  mobile: string;
  email: string;
  isPrimary: boolean;
  canApprove: boolean;
}

export interface Consultation extends BaseEntity {
  consultationNumber: string;
  clientId?: string;
  clientName: string;
  enquiryId?: string;
  consultationType: string;
  date: string;
  startTime: string;
  endTime: string;
  assignedArchitectId: string;
  assignedArchitectName: string;
  location: string;
  agenda: string;
  discussionNotes: string;
  consultationFee: number;
  followUpDate?: string;
  status:
    | 'Scheduled'
    | 'Confirmed locally'
    | 'In progress'
    | 'Completed'
    | 'Rescheduled'
    | 'Cancelled'
    | 'No show';
}

export interface FollowUp extends BaseEntity {
  clientName: string;
  clientId?: string;
  enquiryId?: string;
  followUpType: 'Call' | 'Email' | 'Meeting' | 'Site visit' | 'Proposal follow-up' | 'Approval reminder';
  assignedTo: string;
  dueDate: string;
  contactMethod: string;
  discussionNotes: string;
  outcome: string;
  nextAction: string;
  status: 'Pending' | 'Completed' | 'Overdue' | 'Cancelled';
}

export interface ClientRequirement extends BaseEntity {
  requirementNumber: string;
  clientId: string;
  clientName: string;
  buildingType: string;
  plotLocation: string;
  plotArea: number;
  proposedBuiltUpArea: number;
  budget: number;
  floors: number;
  targetOccupancy: number;
  preferredStyle: string;
  sustainabilityObjectives: string;
  accessibilityNotes: string;
  spaceChecklist: string[];
  revision: string;
  approvalStatus: 'Draft' | 'Submitted' | 'Revision requested' | 'Approved' | 'Superseded';
}

export interface ProjectBrief extends BaseEntity {
  briefNumber: string;
  clientId: string;
  clientName: string;
  projectName: string;
  buildingType: string;
  plotArea: number;
  proposedBuiltUpArea: number;
  estimatedBudget: number;
  vision: string;
  functionalRequirements: string;
  designConstraints: string;
  sustainabilityObjectives: string;
  consultantDisciplines: string[];
  expectedDeliverables: string[];
  revision: string;
  preparedBy: string;
  approvalStatus: 'Draft' | 'Internal review' | 'Client review' | 'Revision requested' | 'Approved' | 'Superseded';
}

export interface ArchitecturalService extends BaseEntity {
  serviceCode: string;
  name: string;
  category: string;
  description: string;
  pricingMethod:
    | 'Fixed professional fee'
    | 'Percentage of construction cost'
    | 'Per sq.ft'
    | 'Per sq.m'
    | 'Hourly rate'
    | 'Daily rate'
    | 'Per site visit'
    | 'Per deliverable'
    | 'Retainer'
    | 'Custom pricing';
  standardFee: number;
  standardHourlyRate: number;
  estimatedHours: number;
  includedRevisions: number;
  includedSiteVisits: number;
  includedDeliverables: string[];
  exclusions: string;
  status: 'Active' | 'Inactive';
}

export interface FeeRate extends BaseEntity {
  rateCode: string;
  designation: string;
  category: string;
  experienceCategory: string;
  pricingMethod: string;
  internalHourlyCost: number;
  overheadAllocation: number;
  billingRate: number;
  targetMarginPct: number;
  effectiveDate: string;
  status: 'Active' | 'Superseded';
}

export interface FeeEstimate extends BaseEntity {
  estimateNumber: string;
  clientName: string;
  projectName: string;
  buildingType: string;
  method: 'Fixed' | 'Percentage' | 'Area-based' | 'Time-based' | 'Hybrid';
  plotArea: number;
  builtUpArea: number;
  constructionBudget: number;
  feePercentage?: number;
  areaRate?: number;
  estimatedHours: number;
  internalDesignCost: number;
  consultantCost: number;
  travelAndOverhead: number;
  totalEstimatedCost: number;
  proposedFee: number;
  grossProfit: number;
  grossMarginPct: number;
  taxRate: number;
  finalFeeWithTax: number;
  status: 'Draft' | 'Reviewed' | 'Converted to Proposal';
}

export interface Proposal extends BaseEntity {
  proposalNumber: string;
  baseNumber: string;
  revision: string;
  clientId: string;
  clientName: string;
  enquiryId?: string;
  projectName: string;
  buildingType: string;
  location: string;
  template: 'Architectural Signature' | 'Technical Practice' | 'Residential Design' | 'Corporate & Institutional';
  pricingMethod: string;
  constructionBudget: number;
  baseFee: number;
  additionalServiceFees: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  professionalFee: number;
  internalEstimatedCost: number;
  expectedMarginPct: number;
  proposalDate: string;
  validityDate: string;
  preparedBy: string;
  scopeItems: string[];
  deliverables: string[];
  inclusions: string[];
  exclusions: string[];
  paymentSchedule: { stage: string; percentage: number; amount: number }[];
  includedRevisions: number;
  includedSiteVisits: number;
  acceptedDate?: string;
  acceptedBy?: string;
  revisionReason?: string;
  isCurrentVersion: boolean;
  isImmutable?: boolean;
  status:
    | 'Draft'
    | 'Internal review'
    | 'Approved internally'
    | 'Issued locally'
    | 'Revision requested'
    | 'Negotiation'
    | 'Accepted'
    | 'Rejected'
    | 'Expired'
    | 'Converted'
    | 'Superseded'
    | 'Cancelled';
}

export interface ClientAgreement extends BaseEntity {
  agreementNumber: string;
  clientId: string;
  clientName: string;
  projectName: string;
  proposalId?: string;
  proposalRef?: string;
  agreementType: string;
  appointmentDate: string;
  effectiveDate: string;
  agreementValue: number;
  principalArchitect: string;
  includedRevisions: number;
  includedSiteVisits: number;
  status:
    | 'Draft'
    | 'Under review'
    | 'Accepted locally'
    | 'Active'
    | 'Suspended'
    | 'Completed'
    | 'Terminated'
    | 'Superseded';
  termsNotes?: string;
}

export interface AdditionalService extends BaseEntity {
  authorizationNumber: string;
  projectName: string;
  clientId: string;
  clientName: string;
  agreementRef?: string;
  serviceCategory: string;
  description: string;
  reason: string;
  estimatedHours: number;
  additionalConsultantCost: number;
  additionalFee: number;
  taxRate: number;
  scheduleImpactDays: number;
  requestedDate: string;
  approvedDate?: string;
  status:
    | 'Draft'
    | 'Internal review'
    | 'Client approval pending'
    | 'Approved'
    | 'Rejected'
    | 'In progress'
    | 'Completed'
    | 'Cancelled';
}

export interface Project extends BaseEntity {
  projectCode: string;
  name: string;
  clientId: string;
  clientName: string;
  enquiryId?: string;
  proposalId?: string;
  agreementId?: string;
  buildingType: string;
  projectCategory: string;
  location: string;
  city: string;
  state: string;
  plotArea: number;
  proposedBuiltUpArea: number;
  areaUnit: 'sq.ft' | 'sq.m';
  floors: number;
  principalArchitectId: string;
  principalArchitectName: string;
  projectArchitectId: string;
  projectArchitectName: string;
  currentStage: string;
  constructionBudgetRef: number;
  contractedProfessionalFee: number;
  approvedAdditionalServices: number;
  internalFeeBudget: number;
  consultantFeeBudget: number;
  designProgress: number;
  startDate: string;
  targetCompletionDate: string;
  actualCompletionDate?: string;
  coverImage: string;
  isFavourite?: boolean;
  description: string;
  status:
    | 'Proposed'
    | 'Appointed'
    | 'Feasibility'
    | 'Concept design'
    | 'Schematic design'
    | 'Design development'
    | 'Statutory submission'
    | 'Construction documentation'
    | 'Tender assistance'
    | 'Construction administration'
    | 'Completion'
    | 'Completed'
    | 'On hold'
    | 'Cancelled'
    | 'Archived';
}

export interface ProjectBuilding extends BaseEntity {
  projectName: string;
  buildingCode: string;
  name: string;
  buildingType: string;
  levels: number;
  proposedFootprint: number;
  proposedGrossFloorArea: number;
  notes?: string;
}

export interface ProjectFloor extends BaseEntity {
  projectName: string;
  buildingId: string;
  buildingName: string;
  floorCode: string;
  name: string;
  levelNumber: number;
  floorToFloorHeightFt: number;
  proposedArea: number;
  purpose: string;
}

export interface ProjectSpace extends BaseEntity {
  projectName: string;
  buildingId: string;
  floorId: string;
  floorName: string;
  department: string;
  functionalZone: string;
  spaceCategory: string;
  spaceName: string;
  quantity: number;
  requiredAreaPerSpace: number;
  proposedAreaPerSpace: number;
  occupancy: number;
  adjacencyNotes?: string;
  status: 'Draft' | 'Reviewed' | 'Approved';
}

export interface DesignStage extends BaseEntity {
  projectName: string;
  stageCode: string;
  name: string;
  sequence: number;
  responsibleArchitect: string;
  plannedStart: string;
  plannedCompletion: string;
  actualCompletion?: string;
  weight: number;
  progress: number;
  deliverablesTotal: number;
  deliverablesCompleted: number;
  feeAllocationPct: number;
  feeAllocationAmount: number;
  status:
    | 'Not started'
    | 'Ready'
    | 'In progress'
    | 'Internal review'
    | 'Client review'
    | 'Revision required'
    | 'Approved'
    | 'Completed'
    | 'Blocked'
    | 'On hold';
}

export interface ProjectMilestone extends BaseEntity {
  projectName: string;
  milestoneCode: string;
  name: string;
  designStage: string;
  responsiblePerson: string;
  baselineDate: string;
  plannedDate: string;
  actualDate?: string;
  weight: number;
  isFeeMilestone: boolean;
  predecessorId?: string;
  status: 'Not started' | 'Ready' | 'In progress' | 'Blocked' | 'Delayed' | 'Completed' | 'Approved';
}

export interface ProjectDeliverable extends BaseEntity {
  deliverableNumber: string;
  projectName: string;
  designStage: string;
  discipline: string;
  deliverableType: string;
  title: string;
  assignedTo: string;
  plannedIssueDate: string;
  actualIssueDate?: string;
  revision: string;
  status:
    | 'Planned'
    | 'Assigned'
    | 'In progress'
    | 'Review pending'
    | 'Revision required'
    | 'Approved'
    | 'Issued'
    | 'Completed'
    | 'Overdue'
    | 'Cancelled';
}

export interface ProjectTask extends BaseEntity {
  taskNumber: string;
  projectName: string;
  designStage: string;
  category: string;
  title: string;
  description: string;
  assignedTo: string;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  actualHours: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'To do' | 'In progress' | 'Under review' | 'Blocked' | 'Completed' | 'Cancelled';
}

export interface ProjectSite extends BaseEntity {
  siteCode: string;
  projectName: string;
  address: string;
  surveyRef: string;
  plotArea: number;
  areaUnit: 'sq.ft' | 'sq.m';
  plotWidth: number;
  plotDepth: number;
  northDirection: string;
  roadWidthFt: number;
  existingStructures: string;
  utilitiesAvailable: string;
  latitude?: number;
  longitude?: number;
  status: 'Information pending' | 'Recorded' | 'Verified internally';
}

export interface SiteSurvey extends BaseEntity {
  surveyRef: string;
  projectName: string;
  surveyType: string;
  surveyDate: string;
  surveyor: string;
  drawingRef: string;
  recordedPlotArea: number;
  status: 'Requested' | 'Scheduled' | 'Received' | 'Under review' | 'Verified internally' | 'Superseded';
  notes?: string;
}

export interface SiteAnalysis extends BaseEntity {
  projectName: string;
  category: string;
  observation: string;
  designImplication: string;
  priority: 'Low' | 'Medium' | 'High';
  recordedBy: string;
  reviewStatus: 'Draft' | 'Reviewed' | 'Included in brief';
}

export interface FeasibilityStudy extends BaseEntity {
  studyRef: string;
  projectName: string;
  proposedDevelopmentType: string;
  plotArea: number;
  estimatedDevelopmentArea: number;
  estimatedConstructionCost: number;
  studyDate: string;
  permissibleFsi: number;
  proposedFsi: number;
  maxCoveragePct: number;
  proposedCoveragePct: number;
  frontSetback: number;
  rearSetback: number;
  leftSetback: number;
  rightSetback: number;
  plotWidth: number;
  plotDepth: number;
  ruleSourceRef: string;
  recommendation: string;
  status: 'Draft' | 'Under review' | 'Completed' | 'Client reviewed' | 'Superseded';
}

export interface AreaStatement extends BaseEntity {
  statementRef: string;
  projectName: string;
  buildingName: string;
  floorName: string;
  areaCategory: string;
  measurementMethod: 'Rectangular' | 'Irregular / manual';
  length: number;
  width: number;
  quantity: number;
  grossMeasuredArea: number;
  deductions: number;
  netArea: number;
  areaUnit: 'sq.ft' | 'sq.m';
  drawingRef: string;
  revision: string;
  verificationStatus: 'Draft' | 'Under review' | 'Verified internally' | 'Approved' | 'Superseded';
}

export interface DesignConcept extends BaseEntity {
  conceptRef: string;
  projectName: string;
  title: string;
  designDirection: string;
  narrative: string;
  siteResponse: string;
  materialDirection: string;
  estimatedArea: number;
  estimatedBudgetRef: number;
  assignedArchitect: string;
  revision: string;
  submissionDate: string;
  approvalStatus:
    | 'Draft'
    | 'Internal review'
    | 'Ready for presentation'
    | 'Presented'
    | 'Revision requested'
    | 'Approved'
    | 'Rejected'
    | 'Superseded';
}

export interface PresentationBoardObject {
  id: string;
  type: 'rect' | 'text' | 'swatch' | 'image-placeholder' | 'line' | 'label';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  fill?: string;
  stroke?: string;
  text?: string;
  fontSize?: number;
  fontWeight?: string;
  color?: string;
  imageUrl?: string;
  zIndex: number;
}

export interface PresentationBoard extends BaseEntity {
  boardRef: string;
  projectName: string;
  title: string;
  boardType:
    | 'Site analysis board'
    | 'Concept design board'
    | 'Schematic design board'
    | 'Architectural presentation'
    | 'Material presentation'
    | 'Landscape presentation'
    | 'Project completion board';
  preset: 'A4' | 'A3' | 'A2';
  orientation: 'Landscape' | 'Portrait';
  designStage: string;
  assignedArchitect: string;
  revision: string;
  backgroundColor: string;
  objects: PresentationBoardObject[];
  approvalStatus: 'Draft' | 'Internal review' | 'Client review' | 'Approved' | 'Superseded';
}

export interface DesignReview extends BaseEntity {
  reviewRef: string;
  projectName: string;
  designStage: string;
  title: string;
  reviewType: 'Internal architectural' | 'Principal review' | 'Consultant coordination' | 'Client review';
  reviewer: string;
  reviewDate: string;
  openComments: number;
  commentsSummary: string;
  status: 'Open' | 'Under review' | 'Action required' | 'Resolved' | 'Verified' | 'Closed';
}

export interface DesignDecision extends BaseEntity {
  decisionRef: string;
  projectName: string;
  topic: string;
  description: string;
  selectedOption: string;
  rationale: string;
  decisionMaker: string;
  decisionDate: string;
  relatedDrawingRev?: string;
  costImpact: 'None' | 'Low' | 'Moderate' | 'High';
  scheduleImpact: 'None' | 'Minor' | 'Moderate' | 'Major';
  status: 'Open' | 'Resolved' | 'Verified' | 'Closed' | 'Superseded';
}

export interface ApprovalRequest extends BaseEntity {
  approvalRef: string;
  projectName: string;
  designStage: string;
  approvalType: string;
  relatedDocument: string;
  revision: string;
  requestedDate: string;
  dueDate: string;
  approver: string;
  comments?: string;
  status:
    | 'Draft'
    | 'Requested'
    | 'Under review'
    | 'Approved'
    | 'Rejected'
    | 'Changes requested'
    | 'Withdrawn'
    | 'Superseded';
}

export interface MaterialSpecification extends BaseEntity {
  specCode: string;
  title: string;
  category: string;
  material: string;
  manufacturerRef: string;
  productRef: string;
  finish: string;
  applicationArea: string;
  revision: string;
  status: 'Active' | 'Draft' | 'Superseded';
}

export interface ArchitecturalDrawing extends BaseEntity {
  drawingNumber: string;
  title: string;
  projectName: string;
  buildingCode: string;
  floorCode: string;
  discipline: string;
  disciplineCode: string;
  drawingType: string;
  typeCode: string;
  sheetSize: 'A0' | 'A1' | 'A2' | 'A3' | 'A4';
  scaleRef: string;
  currentRevision: string;
  preparedBy: string;
  checkedBy: string;
  approvedBy?: string;
  issueDate?: string;
  issuePurpose: string;
  previewImage?: string;
  fileName?: string;
  fileFormat?: string;
  status:
    | 'Draft'
    | 'Work in progress'
    | 'Internal review'
    | 'Consultant review'
    | 'Client review'
    | 'Approved for defined purpose'
    | 'Issued'
    | 'Superseded'
    | 'Withdrawn'
    | 'Archived';
  notes?: string;
}

export interface DrawingRevision extends BaseEntity {
  drawingId: string;
  drawingNumber: string;
  projectName: string;
  previousRevision: string;
  revision: string;
  description: string;
  reason: string;
  preparedBy: string;
  checkedBy: string;
  revisionDate: string;
  isIssued: boolean;
  status: 'Draft' | 'Under review' | 'Approved' | 'Issued' | 'Superseded';
}

export interface DrawingMarkup extends BaseEntity {
  drawingId: string;
  drawingNumber: string;
  revision: string;
  shape: 'rect' | 'circle' | 'arrow' | 'marker' | 'text';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  color: string;
  comment: string;
  category: string;
  assignedTo: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In progress' | 'Resolved' | 'Closed';
}

export interface DrawingTransmittal extends BaseEntity {
  transmittalNumber: string;
  projectName: string;
  recipient: string;
  organization: string;
  issueDate: string;
  issuePurpose: string;
  items: { drawingId: string; drawingNumber: string; title: string; revision: string }[];
  preparedBy: string;
  authorizedBy: string;
  responseRequired: boolean;
  responseDueDate?: string;
  notes?: string;
  status:
    | 'Draft'
    | 'Approved'
    | 'Issued locally'
    | 'Acknowledgement recorded'
    | 'Response pending'
    | 'Closed'
    | 'Cancelled';
}

export interface ProjectDocument extends BaseEntity {
  documentNumber: string;
  title: string;
  projectName: string;
  category: string;
  discipline: string;
  revision: string;
  uploadedDate: string;
  uploadedBy: string;
  fileName: string;
  fileSizeKB: number;
  fileType: string;
  approvalStatus: 'Draft' | 'Under review' | 'Approved' | 'Superseded';
  issueStatus: 'Internal' | 'Issued locally' | 'Archived';
}

export interface BIMModel extends BaseEntity {
  modelRef: string;
  projectName: string;
  discipline: string;
  title: string;
  fileFormat: 'RVT' | 'IFC' | 'NWD' | 'SKP' | 'DWG';
  revision: string;
  authoringSoftware: string;
  submittedBy: string;
  submissionDate: string;
  reviewStatus: 'Submitted' | 'Under review' | 'Coordination approved' | 'Revision required';
}

export interface CoordinationIssue extends BaseEntity {
  issueNumber: string;
  projectName: string;
  building: string;
  floor: string;
  primaryDiscipline: string;
  secondaryDiscipline: string;
  category: string;
  description: string;
  assignedConsultant: string;
  responsibleArchitect: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  dueDate: string;
  relatedDrawingRef?: string;
  resolutionNotes?: string;
  status: 'Open' | 'Assigned' | 'In progress' | 'Proposed resolution' | 'Review pending' | 'Resolved' | 'Verified' | 'Closed';
}

export interface Consultant extends BaseEntity {
  consultantCode: string;
  name: string;
  organization: string;
  discipline: string;
  contactPerson: string;
  mobile: string;
  email: string;
  city: string;
  registrationRef?: string;
  standardFeeBasis: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive' | 'Preferred';
}

export interface ConsultantAppointment extends BaseEntity {
  appointmentNumber: string;
  projectName: string;
  consultantId: string;
  consultantName: string;
  discipline: string;
  arrangement:
    | 'Architect-appointed consultant'
    | 'Client-appointed consultant'
    | 'Contractor-appointed consultant'
    | 'Specialist advisory consultant';
  agreedFee: number;
  startDate: string;
  targetCompletionDate: string;
  scopeSummary: string;
  status: 'Proposed' | 'Under review' | 'Appointed' | 'Active' | 'On hold' | 'Completed' | 'Terminated';
}

export interface ConsultantDeliverable extends BaseEntity {
  deliverableRef: string;
  projectName: string;
  consultantId: string;
  consultantName: string;
  discipline: string;
  title: string;
  requiredDate: string;
  submittedDate?: string;
  revision: string;
  reviewStatus: 'Planned' | 'Awaiting submission' | 'Submitted' | 'Under review' | 'Revision required' | 'Accepted' | 'Overdue' | 'Completed';
}

export interface CoordinationMeeting extends BaseEntity {
  meetingRef: string;
  projectName: string;
  meetingType: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  chairperson: string;
  participants: string[];
  agenda: string;
  minutesSummary: string;
  openActionItems: number;
  status: 'Scheduled' | 'Completed' | 'Minutes draft' | 'Minutes reviewed' | 'Minutes issued locally' | 'Cancelled';
}

export interface StatutoryApplication extends BaseEntity {
  approvalRef: string;
  projectName: string;
  category: string;
  authorityName: string;
  jurisdiction: string;
  applicationRef: string;
  responsiblePerson: string;
  submissionDate?: string;
  expectedResponseDate?: string;
  recordedFee: number;
  feePayer: 'Client' | 'Practice (Reimbursable)' | 'Not applicable';
  conditions?: string;
  status:
    | 'Applicability review'
    | 'Not applicable'
    | 'Documents pending'
    | 'Ready for submission'
    | 'Submitted externally - recorded locally'
    | 'Under review'
    | 'Clarification requested'
    | 'Resubmission required'
    | 'Approved - recorded from document'
    | 'Rejected'
    | 'Expired';
}

export interface SubmissionChecklistItem extends BaseEntity {
  projectName: string;
  applicationId: string;
  applicationRef: string;
  requiredDocument: string;
  category: string;
  responsiblePerson: string;
  requiredDate: string;
  drawingRef?: string;
  status:
    | 'Not started'
    | 'In preparation'
    | 'Available'
    | 'Under review'
    | 'Verified internally'
    | 'Submitted externally - recorded locally'
    | 'Revision required'
    | 'Not applicable';
}

export interface AuthorityComment extends BaseEntity {
  commentRef: string;
  projectName: string;
  applicationId: string;
  applicationRef: string;
  receivedDate: string;
  category: string;
  description: string;
  assignedTo: string;
  responseDueDate: string;
  proposedResponse?: string;
  status:
    | 'Received'
    | 'Assigned'
    | 'Response in preparation'
    | 'Internal review'
    | 'Ready for resubmission'
    | 'Resubmitted externally - recorded locally'
    | 'Accepted - recorded'
    | 'Closed';
}

export interface TenderPackage extends BaseEntity {
  tenderRef: string;
  projectName: string;
  title: string;
  workCategory: string;
  issueDate: string;
  submissionDeadline: string;
  estimatedValue: number;
  invitedContractorsCount: number;
  receivedBidsCount: number;
  recommendedContractor?: string;
  status:
    | 'Draft'
    | 'Internal review'
    | 'Approved for issue'
    | 'Issued locally'
    | 'Clarification period'
    | 'Bids received'
    | 'Evaluation'
    | 'Recommendation prepared'
    | 'Closed'
    | 'Cancelled';
}

export interface BOQItem extends BaseEntity {
  boqRef: string;
  projectName: string;
  tenderId?: string;
  section: string;
  itemCode: string;
  description: string;
  unit: string;
  quantity: number;
  estimatedRate: number;
  estimatedAmount: number;
  revision: string;
}

export interface Contractor extends BaseEntity {
  contractorCode: string;
  name: string;
  organization: string;
  workCategory: string;
  contactPerson: string;
  mobile: string;
  email: string;
  city: string;
  gstin?: string;
  tendersParticipated: number;
  status: 'Active' | 'Preferred' | 'Inactive';
}

export interface ContractorBid extends BaseEntity {
  bidRef: string;
  tenderId: string;
  tenderRef: string;
  projectName: string;
  contractorId: string;
  contractorName: string;
  submissionDate: string;
  quotedAmount: number;
  normalizedAmount: number;
  discount: number;
  proposedDurationMonths: number;
  technicalScore: number;
  commercialScore: number;
  missingItemsCount: number;
  deviations?: string;
  status: 'Received' | 'Under technical review' | 'Clarification required' | 'Under commercial review' | 'Evaluated' | 'Withdrawn' | 'Rejected';
}

export interface SiteVisit extends BaseEntity {
  visitRef: string;
  projectName: string;
  purpose: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  assignedArchitect: string;
  visitType: 'Included in agreement' | 'Additional chargeable';
  additionalFee: number;
  status: 'Scheduled' | 'Confirmed locally' | 'In progress' | 'Completed' | 'Rescheduled' | 'Cancelled';
}

export interface SiteObservationReport extends BaseEntity {
  reportNumber: string;
  projectName: string;
  visitRef?: string;
  observationDate: string;
  siteArchitect: string;
  areasVisited: string;
  observationsCount: number;
  openActionsCount: number;
  summary: string;
  discrepancies: string;
  status: 'Draft' | 'Internal review' | 'Approved' | 'Issued locally' | 'Superseded';
}

export interface RFI extends BaseEntity {
  rfiNumber: string;
  projectName: string;
  raisedBy: string;
  organization: string;
  discipline: string;
  subject: string;
  description: string;
  relatedDrawingRef?: string;
  receivedDate: string;
  responseDueDate: string;
  assignedArchitect: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  responseText?: string;
  status:
    | 'Open'
    | 'Assigned'
    | 'Consultant input required'
    | 'Response in preparation'
    | 'Internal review'
    | 'Responded locally'
    | 'Clarification requested'
    | 'Closed'
    | 'Reopened';
}

export interface TechnicalSubmittal extends BaseEntity {
  submittalNumber: string;
  projectName: string;
  contractorName: string;
  category: string;
  title: string;
  revision: string;
  receivedDate: string;
  reviewDueDate: string;
  reviewer: string;
  reviewDecision?:
    | 'No objection for stated review scope'
    | 'Reviewed with comments'
    | 'Revise and resubmit'
    | 'Rejected'
    | 'Information required';
  status: 'Submitted' | 'Under review' | 'Reviewed' | 'Revise and resubmit' | 'Approved' | 'Rejected';
}

export interface MaterialApproval extends BaseEntity {
  approvalRef: string;
  projectName: string;
  category: string;
  specifiedMaterial: string;
  proposedMaterial: string;
  manufacturer: string;
  contractorName: string;
  submissionDate: string;
  status: 'Proposed' | 'Sample pending' | 'Under review' | 'Approved for recorded scope' | 'Rejected' | 'Replacement requested';
}

export interface SiteInstruction extends BaseEntity {
  instructionNumber: string;
  projectName: string;
  contractorName: string;
  category: string;
  description: string;
  relatedDrawingRef?: string;
  issueDate: string;
  responseDueDate: string;
  costImpactNote: string;
  scheduleImpactNote: string;
  status: 'Draft' | 'Internal review' | 'Approved' | 'Issued locally' | 'Acknowledged locally' | 'Action pending' | 'Completed' | 'Closed';
}

export interface VariationAssessment extends BaseEntity {
  variationRef: string;
  projectName: string;
  contractorName: string;
  description: string;
  claimedAmount: number;
  assessedAmount: number;
  scheduleImpactDays: number;
  clientDecision: 'Pending' | 'Approved' | 'Rejected';
  status: 'Submitted' | 'Under review' | 'Clarification required' | 'Assessed' | 'Recommendation prepared' | 'Client approved' | 'Client rejected' | 'Closed';
}

export interface DefectItem extends BaseEntity {
  defectNumber: string;
  projectName: string;
  building: string;
  floor: string;
  location: string;
  category: string;
  description: string;
  assignedContractor: string;
  priority: 'Low' | 'Medium' | 'High';
  reportedDate: string;
  dueDate: string;
  verifiedBy?: string;
  status: 'Open' | 'Assigned' | 'In progress' | 'Rectification reported' | 'Verification pending' | 'Closed' | 'Reopened';
}

export interface Employee extends BaseEntity {
  employeeCode: string;
  name: string;
  designation: string;
  department: string;
  mobile: string;
  email: string;
  joiningDate: string;
  weeklyCapacityHours: number;
  allocatedHours: number;
  internalHourlyCost: number;
  billingRate: number;
  monthlySalary: number;
  roleId: RoleId;
  activeProjectsCount: number;
  status: 'Active' | 'On leave' | 'Inactive';
}

export interface ResourceAllocation extends BaseEntity {
  projectName: string;
  employeeId: string;
  employeeName: string;
  role: string;
  designStage: string;
  startDate: string;
  endDate: string;
  plannedWeeklyHours: number;
  isBillable: boolean;
  exceptionReason?: string;
}

export interface TimesheetEntry extends BaseEntity {
  timesheetRef: string;
  projectName: string;
  employeeId: string;
  employeeName: string;
  designStage: string;
  workCategory: string;
  workDate: string;
  workedHours: number;
  billableHours: number;
  nonBillableHours: number;
  internalCostRateSnapshot: number;
  billingRateSnapshot: number;
  description: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Returned' | 'Rejected' | 'Locked';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  workLocation: 'Office' | 'Site visit' | 'Work from home' | '—';
  status: 'Present' | 'Absent' | 'Half day' | 'Leave' | 'Holiday' | 'Work from home' | 'Site visit';
}

export interface LeaveRequest extends BaseEntity {
  employeeId: string;
  employeeName: string;
  leaveType: 'Casual' | 'Sick' | 'Earned' | 'Unpaid';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface SalaryRecord extends BaseEntity {
  employeeId: string;
  employeeName: string;
  department: string;
  payrollMonth: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  paymentDate?: string;
  status: 'Draft' | 'Calculated' | 'Approved' | 'Partially paid' | 'Paid';
}

export interface FeeBillingMilestone extends BaseEntity {
  projectName: string;
  clientId: string;
  clientName: string;
  milestoneName: string;
  designStage: string;
  percentage: number;
  amount: number;
  dueDate: string;
  invoiceId?: string;
  invoiceNumber?: string;
  status: 'Upcoming' | 'Trigger pending' | 'Eligible for billing' | 'Invoiced' | 'Partially paid' | 'Paid' | 'Overdue';
}

export interface ClientInvoice extends BaseEntity {
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  projectName: string;
  invoiceType: string;
  designStage?: string;
  invoiceDate: string;
  dueDate: string;
  professionalFeeAmount: number;
  reimbursableAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  notes?: string;
  status: 'Draft' | 'Issued locally' | 'Partially paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Credited';
}

export interface ClientPayment extends BaseEntity {
  paymentRef: string;
  clientId: string;
  clientName: string;
  projectName: string;
  invoiceId?: string;
  invoiceNumber?: string;
  paymentDate: string;
  paymentMethod: 'Cash' | 'UPI' | 'Bank transfer' | 'Cheque' | 'Card' | 'Other';
  amount: number;
  allocatedAmount: number;
  unallocatedAmount: number;
  transactionRef?: string;
  status: 'Pending verification' | 'Confirmed' | 'Failed' | 'Reversed';
}

export interface ConsultantBill extends BaseEntity {
  billRef: string;
  consultantId: string;
  consultantName: string;
  projectName: string;
  appointmentId?: string;
  arrangement: 'Architect-appointed consultant' | 'Client-appointed consultant';
  billingStage: string;
  consultantInvoiceRef: string;
  billDate: string;
  dueDate: string;
  feeAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  status: 'Draft' | 'Verification pending' | 'Approved' | 'Partially paid' | 'Paid' | 'Reversed';
}

export interface ReimbursableExpense extends BaseEntity {
  expenseRef: string;
  projectName: string;
  clientId: string;
  clientName: string;
  category: string;
  expenseDate: string;
  description: string;
  vendor: string;
  amount: number;
  isEligible: boolean;
  billedAmount: number;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Eligible for reimbursement' | 'Invoiced' | 'Recovered' | 'Reversed';
}

export interface PracticeExpense extends BaseEntity {
  expenseNumber: string;
  category: string;
  expenseDate: string;
  vendor: string;
  description: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Paid' | 'Reversed';
}

export interface NotificationItem extends BaseEntity {
  title: string;
  description: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  linkPath: string;
  isRead: boolean;
  isDismissed?: boolean;
}

export interface ActivityLog extends BaseEntity {
  userName: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  entityRef: string;
  projectName?: string;
  description: string;
}

export interface NumberSequence {
  prefix: string;
  year: number;
  lastNumber: number;
}
