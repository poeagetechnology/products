import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, FileText } from 'lucide-react';
import { db } from '@/database/db';
import { BUILDING_TYPES, CONSULTANT_DISCIPLINES, DRAWING_DISCIPLINES, ISSUE_PURPOSES, PIPELINE_STAGES, PROJECT_CATEGORIES, TAMIL_NADU_LOCATIONS } from '@/config/constants';
import { BRANDING } from '@/config/branding';
import { exportDocumentPDF } from '@/services/export/exportService';
import { CrudModulePage } from '@/components/common/CrudModulePage';
import { Button } from '@/components/ui/primitives';
import { formatINR, formatINRCompact } from '@/utils/format';

export const EnquiriesPage: React.FC = () => (
  <CrudModulePage
    title="Architectural Enquiries"
    subtitle="Track prospective client enquiries, building typologies, estimated construction budgets, and professional fees."
    table={db.enquiries}
    entityType="Enquiry"
    refPrefix="ENQ"
    refField="enquiryNumber"
    columns={[
      { key: 'enquiryNumber', header: 'Enquiry #', format: 'mono' },
      { key: 'clientName', header: 'Client' },
      { key: 'location', header: 'Location' },
      { key: 'buildingType', header: 'Building Type' },
      { key: 'estimatedProfessionalFee', header: 'Est. Prof. Fee', format: 'currency' },
      { key: 'assignedArchitectName', header: 'Assigned Architect' },
      { key: 'nextFollowUpDate', header: 'Next Follow-up', format: 'date' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    filters={[
      { key: 'status', label: 'Status', options: PIPELINE_STAGES.map((s) => s.id) },
      { key: 'priority', label: 'Priority', options: ['Low', 'Medium', 'High', 'Critical'] },
    ]}
    fields={[
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
      { name: 'mobile', label: 'Mobile Number', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'text' },
      { name: 'location', label: 'Project Location', type: 'text', required: true, defaultValue: 'Coimbatore, Tamil Nadu' },
      { name: 'buildingType', label: 'Building Type', type: 'select', options: [...BUILDING_TYPES] },
      { name: 'projectCategory', label: 'Project Category', type: 'select', options: [...PROJECT_CATEGORIES] },
      { name: 'plotArea', label: 'Plot Area (sq.ft)', type: 'number', defaultValue: 4000 },
      { name: 'proposedBuiltUpArea', label: 'Proposed Built-up (sq.ft)', type: 'number', defaultValue: 6000 },
      { name: 'estimatedConstructionBudget', label: 'Est. Construction Budget (INR)', type: 'number', defaultValue: 20000000 },
      { name: 'estimatedProfessionalFee', label: 'Est. Professional Fee (INR)', type: 'number', defaultValue: 1200000 },
      { name: 'leadSource', label: 'Lead Source', type: 'select', options: ['Referral', 'Website', 'Past client', 'Architect network', 'Walk-in', 'LinkedIn', 'Exhibition'] },
      { name: 'assignedArchitectName', label: 'Assigned Architect', type: 'text', defaultValue: 'Ar. Karthik Subramanian' },
      { name: 'nextFollowUpDate', label: 'Next Follow-up Date', type: 'date' },
      { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'], defaultValue: 'Medium' },
      { name: 'status', label: 'Status', type: 'select', options: PIPELINE_STAGES.map((s) => s.id), defaultValue: 'New' },
      { name: 'initialRequirements', label: 'Initial Requirements', type: 'textarea', colSpan: 2 },
    ]}
    kpis={(rows) => [
      { label: 'Total Enquiries', value: rows.length, accent: 'navy' },
      { label: 'Potential Prof. Fees', value: formatINRCompact(rows.filter((r) => r.status !== 'Lost').reduce((a, b) => a + Number(b.estimatedProfessionalFee || 0), 0)), accent: 'info' },
      { label: 'Appointed', value: rows.filter((r) => r.status === 'Appointed').length, accent: 'success' },
      { label: 'Lost / On Hold', value: rows.filter((r) => r.status === 'Lost' || r.status === 'On hold').length, accent: 'danger' },
    ]}
  />
);

export const ClientsPage: React.FC = () => (
  <CrudModulePage
    title="Client Directory"
    subtitle="Manage architectural clients, contact persons, billing details, and payment terms."
    table={db.clients}
    entityType="Client"
    refPrefix="CLT"
    refField="clientCode"
    columns={[
      { key: 'clientCode', header: 'Client ID', format: 'mono' },
      { key: 'name', header: 'Client Name' },
      { key: 'clientType', header: 'Type', format: 'badge' },
      { key: 'primaryContact', header: 'Contact Person' },
      { key: 'mobile', header: 'Mobile' },
      { key: 'city', header: 'City' },
      { key: 'paymentTerms', header: 'Payment Terms' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    filters={[
      { key: 'status', label: 'Status', options: ['Active', 'Prospect', 'Inactive'] },
      { key: 'city', label: 'City', options: [...TAMIL_NADU_LOCATIONS] },
    ]}
    fields={[
      { name: 'name', label: 'Client Name', type: 'text', required: true },
      { name: 'organizationName', label: 'Organization Name', type: 'text' },
      { name: 'clientType', label: 'Client Type', type: 'select', options: ['Individual', 'Family', 'Property developer', 'Corporate organization', 'Educational institution', 'Healthcare organization', 'Hospitality company', 'Industrial organization', 'Government or public organization', 'Non-profit organization'] },
      { name: 'primaryContact', label: 'Primary Contact Person', type: 'text', required: true },
      { name: 'mobile', label: 'Mobile Number', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'text', required: true },
      { name: 'billingAddress', label: 'Billing Address', type: 'text', colSpan: 2 },
      { name: 'city', label: 'City', type: 'select', options: [...TAMIL_NADU_LOCATIONS] },
      { name: 'pinCode', label: 'PIN Code', type: 'text' },
      { name: 'gstin', label: 'GSTIN Reference (optional)', type: 'text' },
      { name: 'paymentTerms', label: 'Payment Terms', type: 'select', options: ['Net 15 days', 'Net 30 days', 'Stage-wise'] },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Prospect', 'Inactive'], defaultValue: 'Active' },
      { name: 'notes', label: 'Notes', type: 'textarea', colSpan: 2 },
    ]}
  />
);

export const ConsultationsPage: React.FC = () => (
  <CrudModulePage
    title="Architectural Consultations"
    subtitle="Schedule initial consultations, site feasibility discussions, and concept presentations."
    table={db.consultations}
    entityType="Consultation"
    refPrefix="CON"
    refField="consultationNumber"
    columns={[
      { key: 'consultationNumber', header: 'Ref #', format: 'mono' },
      { key: 'clientName', header: 'Client' },
      { key: 'consultationType', header: 'Type' },
      { key: 'date', header: 'Date', format: 'date' },
      { key: 'startTime', header: 'Time' },
      { key: 'assignedArchitectName', header: 'Architect' },
      { key: 'consultationFee', header: 'Fee', format: 'currency' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    filters={[{ key: 'status', label: 'Status', options: ['Scheduled', 'Confirmed locally', 'Completed', 'Rescheduled', 'Cancelled'] }]}
    fields={[
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'consultationType', label: 'Consultation Type', type: 'select', options: ['Initial consultation', 'Site feasibility consultation', 'Design consultation', 'Project brief discussion', 'Concept presentation', 'Design development meeting', 'Project completion meeting'] },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'startTime', label: 'Start Time', type: 'text', defaultValue: '10:30' },
      { name: 'endTime', label: 'End Time', type: 'text', defaultValue: '11:30' },
      { name: 'assignedArchitectName', label: 'Assigned Architect', type: 'text', required: true },
      { name: 'location', label: 'Location', type: 'text', defaultValue: 'Studio Conference Room A' },
      { name: 'consultationFee', label: 'Consultation Fee (INR)', type: 'number', defaultValue: 0 },
      { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Confirmed locally', 'Completed', 'Rescheduled', 'Cancelled'] },
      { name: 'agenda', label: 'Agenda', type: 'textarea', colSpan: 2 },
      { name: 'discussionNotes', label: 'Discussion Notes', type: 'textarea', colSpan: 2 },
    ]}
  />
);

export const FollowUpsPage: React.FC = () => (
  <CrudModulePage
    title="Follow-ups"
    subtitle="Track pending client calls, proposal reminders, and approval follow-ups."
    table={db.followUps}
    entityType="Follow-up"
    columns={[
      { key: 'clientName', header: 'Client' },
      { key: 'followUpType', header: 'Type', format: 'badge' },
      { key: 'assignedTo', header: 'Assigned To' },
      { key: 'dueDate', header: 'Due Date', format: 'date' },
      { key: 'contactMethod', header: 'Method' },
      { key: 'nextAction', header: 'Next Action' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    filters={[{ key: 'status', label: 'Status', options: ['Pending', 'Completed', 'Overdue', 'Cancelled'] }]}
    fields={[
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'followUpType', label: 'Type', type: 'select', options: ['Call', 'Email', 'Meeting', 'Site visit', 'Proposal follow-up', 'Approval reminder'] },
      { name: 'assignedTo', label: 'Assigned To', type: 'text', required: true },
      { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
      { name: 'contactMethod', label: 'Method', type: 'select', options: ['Phone', 'Email', 'In-person'] },
      { name: 'nextAction', label: 'Next Action', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Completed', 'Overdue', 'Cancelled'] },
      { name: 'discussionNotes', label: 'Notes', type: 'textarea', colSpan: 2 },
    ]}
  />
);

export const RequirementsPage: React.FC = () => (
  <CrudModulePage
    title="Client Requirement Questionnaires"
    subtitle="Structured residential, commercial, and institutional design requirement records."
    table={db.clientRequirements}
    entityType="Requirement"
    refPrefix="REQ"
    refField="requirementNumber"
    columns={[
      { key: 'requirementNumber', header: 'Ref #', format: 'mono' },
      { key: 'clientName', header: 'Client' },
      { key: 'buildingType', header: 'Building Type' },
      { key: 'plotArea', header: 'Plot Area', format: 'number' },
      { key: 'proposedBuiltUpArea', header: 'Built-up Area', format: 'number' },
      { key: 'revision', header: 'Rev', format: 'mono' },
      { key: 'approvalStatus', header: 'Approval', format: 'status' },
    ]}
    fields={[
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'buildingType', label: 'Building Type', type: 'select', options: [...BUILDING_TYPES] },
      { name: 'plotLocation', label: 'Plot Location', type: 'text', required: true },
      { name: 'plotArea', label: 'Plot Area (sq.ft)', type: 'number' },
      { name: 'proposedBuiltUpArea', label: 'Proposed Built-up (sq.ft)', type: 'number' },
      { name: 'budget', label: 'Construction Budget Ref (INR)', type: 'number' },
      { name: 'floors', label: 'Floors', type: 'number', defaultValue: 2 },
      { name: 'preferredStyle', label: 'Preferred Architectural Style', type: 'text' },
      { name: 'revision', label: 'Revision', type: 'text', defaultValue: 'R00' },
      { name: 'approvalStatus', label: 'Approval Status', type: 'select', options: ['Draft', 'Submitted', 'Revision requested', 'Approved', 'Superseded'] },
      { name: 'sustainabilityObjectives', label: 'Sustainability Objectives', type: 'textarea', colSpan: 2 },
    ]}
  />
);

export const ProjectBriefsPage: React.FC = () => (
  <CrudModulePage
    title="Architectural Project Briefs"
    subtitle="Approved project briefs establish the initial architectural design baseline."
    table={db.projectBriefs}
    entityType="Project Brief"
    refPrefix="BRF"
    refField="briefNumber"
    projectScoped
    columns={[
      { key: 'briefNumber', header: 'Brief #', format: 'mono' },
      { key: 'projectName', header: 'Project' },
      { key: 'clientName', header: 'Client' },
      { key: 'buildingType', header: 'Building Type' },
      { key: 'proposedBuiltUpArea', header: 'Built-up (sf)', format: 'number' },
      { key: 'revision', header: 'Rev', format: 'mono' },
      { key: 'preparedBy', header: 'Prepared By' },
      { key: 'approvalStatus', header: 'Status', format: 'status' },
    ]}
    fields={[
      { name: 'projectName', label: 'Project Title', type: 'text', required: true },
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'buildingType', label: 'Building Type', type: 'select', options: [...BUILDING_TYPES] },
      { name: 'plotArea', label: 'Plot Area (sq.ft)', type: 'number' },
      { name: 'proposedBuiltUpArea', label: 'Proposed Built-up (sq.ft)', type: 'number' },
      { name: 'estimatedBudget', label: 'Construction Budget Ref (INR)', type: 'number' },
      { name: 'preparedBy', label: 'Prepared By', type: 'text', defaultValue: 'Ar. Priya Dharshini' },
      { name: 'revision', label: 'Revision', type: 'text', defaultValue: 'R00' },
      { name: 'approvalStatus', label: 'Approval Status', type: 'select', options: ['Draft', 'Internal review', 'Client review', 'Revision requested', 'Approved', 'Superseded'] },
      { name: 'vision', label: 'Project Vision', type: 'textarea', colSpan: 2 },
      { name: 'functionalRequirements', label: 'Functional Requirements', type: 'textarea', colSpan: 2 },
    ]}
    rowExtraActions={(row) => (
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        title="Export Brief PDF"
        onClick={() =>
          exportDocumentPDF({
            filename: `project-brief-${row.briefNumber}`,
            docType: 'Architectural Project Brief',
            reference: row.briefNumber,
            title: row.projectName,
            meta: [
              { label: 'Client', value: row.clientName },
              { label: 'Building Type', value: row.buildingType },
              { label: 'Revision', value: row.revision },
              { label: 'Approval Status', value: row.approvalStatus },
            ],
            sections: [
              { heading: 'Project Vision', content: row.vision || '—' },
              { heading: 'Functional Requirements', content: row.functionalRequirements || '—' },
            ],
          })
        }
      >
        <FileText className="h-3.5 w-3.5" />
      </Button>
    )}
  />
);

export const ServicesCataloguePage: React.FC = () => (
  <CrudModulePage
    title="Architectural Service Catalogue"
    subtitle="Reusable professional service definitions and pricing methods."
    table={db.services}
    entityType="Service"
    refPrefix="SRV"
    refField="serviceCode"
    columns={[
      { key: 'serviceCode', header: 'Code', format: 'mono' },
      { key: 'name', header: 'Service Name' },
      { key: 'category', header: 'Category', format: 'badge' },
      { key: 'pricingMethod', header: 'Pricing Method' },
      { key: 'standardFee', header: 'Standard Rate/Fee', format: 'number' },
      { key: 'estimatedHours', header: 'Est. Hours', format: 'number' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    fields={[
      { name: 'name', label: 'Service Name', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'text', required: true },
      { name: 'pricingMethod', label: 'Pricing Method', type: 'select', options: ['Fixed professional fee', 'Percentage of construction cost', 'Per sq.ft', 'Per sq.m', 'Hourly rate', 'Daily rate', 'Per site visit', 'Per deliverable', 'Retainer', 'Custom pricing'] },
      { name: 'standardFee', label: 'Standard Fee / Rate', type: 'number', required: true },
      { name: 'estimatedHours', label: 'Estimated Hours', type: 'number' },
      { name: 'includedRevisions', label: 'Included Revisions', type: 'number', defaultValue: 2 },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'], defaultValue: 'Active' },
      { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 },
    ]}
  />
);

export const FeeRatesPage: React.FC = () => (
  <CrudModulePage
    title="Professional Fee Rate Library"
    subtitle="Designation-wise internal cost rates (restricted) and standard billing rates."
    table={db.feeRates}
    entityType="Fee Rate"
    refPrefix="RAT"
    refField="rateCode"
    columns={[
      { key: 'rateCode', header: 'Code', format: 'mono' },
      { key: 'designation', header: 'Designation' },
      { key: 'category', header: 'Department' },
      { key: 'internalHourlyCost', header: 'Internal Cost/hr', format: 'currency', hideForExternal: true },
      { key: 'billingRate', header: 'Billing Rate/hr', format: 'currency' },
      { key: 'targetMarginPct', header: 'Target Margin', format: 'percent', hideForExternal: true },
      { key: 'effectiveDate', header: 'Effective', format: 'date' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    fields={[
      { name: 'designation', label: 'Designation', type: 'text', required: true },
      { name: 'category', label: 'Department', type: 'text', required: true },
      { name: 'internalHourlyCost', label: 'Internal Hourly Cost (INR)', type: 'number', required: true },
      { name: 'overheadAllocation', label: 'Overhead Allocation (INR)', type: 'number' },
      { name: 'billingRate', label: 'Billing Rate (INR)', type: 'number', required: true },
      { name: 'targetMarginPct', label: 'Target Margin (%)', type: 'number' },
      { name: 'effectiveDate', label: 'Effective Date', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Superseded'], defaultValue: 'Active' },
    ]}
  />
);

export const ProposalsPage: React.FC = () => (
  <CrudModulePage
    title="Architectural Service Proposals"
    subtitle="Client-facing fee proposals with version tracking and PDF export. Accepted proposals remain immutable."
    table={db.proposals}
    entityType="Proposal"
    refPrefix="AP"
    refField="proposalNumber"
    columns={[
      { key: 'proposalNumber', header: 'Proposal #', format: 'mono' },
      { key: 'clientName', header: 'Client' },
      { key: 'projectName', header: 'Project' },
      { key: 'template', header: 'Template', format: 'badge' },
      { key: 'pricingMethod', header: 'Method' },
      { key: 'professionalFee', header: 'Prof. Fee', format: 'currency' },
      { key: 'validityDate', header: 'Valid Until', format: 'date' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    filters={[{ key: 'status', label: 'Status', options: ['Draft', 'Internal review', 'Issued locally', 'Negotiation', 'Accepted', 'Expired', 'Rejected'] }]}
    fields={[
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'projectName', label: 'Project Title', type: 'text', required: true },
      { name: 'buildingType', label: 'Building Type', type: 'select', options: [...BUILDING_TYPES] },
      { name: 'template', label: 'Proposal Template', type: 'select', options: ['Architectural Signature', 'Technical Practice', 'Residential Design', 'Corporate & Institutional'] },
      { name: 'pricingMethod', label: 'Pricing Method', type: 'select', options: ['Fixed professional fee', 'Percentage of construction cost', 'Area-based', 'Time-based', 'Hybrid'] },
      { name: 'professionalFee', label: 'Proposed Professional Fee (INR)', type: 'number', required: true },
      { name: 'constructionBudget', label: 'Ref. Construction Budget (INR)', type: 'number' },
      { name: 'validityDate', label: 'Validity Date', type: 'date' },
      { name: 'preparedBy', label: 'Prepared By', type: 'text', defaultValue: 'Ar. Karthik Subramanian' },
      { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Internal review', 'Issued locally', 'Negotiation', 'Accepted', 'Expired', 'Rejected'] },
    ]}
    rowExtraActions={(row) => (
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        title="Download Client-Facing Proposal PDF"
        onClick={() =>
          exportDocumentPDF({
            filename: `proposal-${row.proposalNumber}`,
            docType: `Architectural Proposal — ${row.template}`,
            reference: row.proposalNumber,
            title: row.projectName,
            meta: [
              { label: 'Client', value: row.clientName },
              { label: 'Building Type', value: row.buildingType },
              { label: 'Pricing Method', value: row.pricingMethod },
              { label: 'Professional Fee (excl. tax)', value: formatINR(row.professionalFee) },
              { label: 'Validity Date', value: row.validityDate || '30 days' },
              { label: 'Prepared By', value: row.preparedBy },
            ],
            sections: [
              { heading: 'Scope of Services', content: (row.scopeItems ?? ['Full architectural services']).join(' • ') },
              { heading: 'Key Deliverables', content: (row.deliverables ?? ['Architectural drawing set']).join(' • ') },
              { heading: 'Exclusions', content: (row.exclusions ?? ['Statutory fees and third-party surveys']).join(' • ') },
            ],
            disclaimer: 'Client-facing demonstration proposal. Internal cost rates and margins are intentionally excluded.',
          })
        }
      >
        <FileText className="h-3.5 w-3.5" />
      </Button>
    )}
  />
);

export const AgreementsPage: React.FC = () => (
  <CrudModulePage
    title="Client Agreements & Project Appointments"
    subtitle="Formal appointment agreements linked to accepted proposals."
    disclaimer={BRANDING.agreementDisclaimer}
    table={db.agreements}
    entityType="Agreement"
    refPrefix="AGR"
    refField="agreementNumber"
    columns={[
      { key: 'agreementNumber', header: 'Agreement #', format: 'mono' },
      { key: 'clientName', header: 'Client' },
      { key: 'projectName', header: 'Project' },
      { key: 'proposalRef', header: 'Accepted Proposal', format: 'mono' },
      { key: 'agreementValue', header: 'Agreement Value', format: 'currency' },
      { key: 'appointmentDate', header: 'Appointed', format: 'date' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    fields={[
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', required: true },
      { name: 'proposalRef', label: 'Accepted Proposal Ref', type: 'text' },
      { name: 'agreementType', label: 'Agreement Type', type: 'text', defaultValue: 'Full Architectural Consultancy Agreement' },
      { name: 'agreementValue', label: 'Agreed Professional Fee (INR)', type: 'number', required: true },
      { name: 'appointmentDate', label: 'Appointment Date', type: 'date' },
      { name: 'principalArchitect', label: 'Principal Architect', type: 'text', defaultValue: 'Ar. Karthik Subramanian' },
      { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Under review', 'Accepted locally', 'Active', 'Completed', 'Suspended'] },
    ]}
  />
);

export const AdditionalServicesPage: React.FC = () => (
  <CrudModulePage
    title="Additional Architectural Services"
    subtitle="Only client-approved authorizations increase contracted professional fee value."
    table={db.additionalServices}
    entityType="Additional Service"
    refPrefix="ASV"
    refField="authorizationNumber"
    projectScoped
    columns={[
      { key: 'authorizationNumber', header: 'Auth #', format: 'mono' },
      { key: 'projectName', header: 'Project' },
      { key: 'serviceCategory', header: 'Category' },
      { key: 'additionalFee', header: 'Additional Fee', format: 'currency' },
      { key: 'scheduleImpactDays', header: 'Impact (days)', format: 'number' },
      { key: 'requestedDate', header: 'Requested', format: 'date' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    fields={[
      { name: 'projectName', label: 'Project Name', type: 'text', required: true },
      { name: 'clientName', label: 'Client Name', type: 'text', required: true },
      { name: 'serviceCategory', label: 'Service Category', type: 'select', options: ['Additional design revisions', 'Expanded project scope', 'Additional floor design', 'Additional visualization', 'Additional site visits', 'Revised statutory drawings'] },
      { name: 'additionalFee', label: 'Additional Fee (INR)', type: 'number', required: true },
      { name: 'scheduleImpactDays', label: 'Schedule Impact (days)', type: 'number', defaultValue: 7 },
      { name: 'requestedDate', label: 'Requested Date', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Internal review', 'Client approval pending', 'Approved', 'Rejected', 'In progress', 'Completed'] },
      { name: 'description', label: 'Description & Reason', type: 'textarea', colSpan: 2 },
    ]}
  />
);

export const ProjectsListPage: React.FC<{ filterMode?: 'all' | 'active' | 'completed' }> = ({ filterMode = 'all' }) => {
  const navigate = useNavigate();
  return (
    <CrudModulePage
      title={filterMode === 'active' ? 'Active Architectural Projects' : filterMode === 'completed' ? 'Completed Projects' : 'All Architectural Projects'}
      subtitle="Click any project row to open its full multi-tab project cockpit."
      table={db.projects}
      entityType="Project"
      refPrefix="Poeage"
      refField="projectCode"
      customFilter={(p) =>
        filterMode === 'active'
          ? !['Completed', 'Cancelled', 'Archived'].includes(p.status)
          : filterMode === 'completed'
            ? p.status === 'Completed'
            : true
      }
      columns={[
        { key: 'projectCode', header: 'Code', format: 'mono' },
        { key: 'name', header: 'Project Name' },
        { key: 'clientName', header: 'Client' },
        { key: 'buildingType', header: 'Type' },
        { key: 'city', header: 'City' },
        { key: 'currentStage', header: 'Design Stage', format: 'status' },
        { key: 'designProgress', header: 'Progress', format: 'percent' },
        { key: 'contractedProfessionalFee', header: 'Prof. Fee', format: 'currency', hideForExternal: true },
      ]}
      filters={[{ key: 'status', label: 'Stage', options: ['Appointed', 'Feasibility', 'Concept design', 'Schematic design', 'Design development', 'Statutory submission', 'Construction documentation', 'Tender assistance', 'Construction administration', 'Completed'] }]}
      onRowClick={(row) => navigate(`/projects/${row.id}`)}
      fields={[
        { name: 'name', label: 'Project Name', type: 'text', required: true },
        { name: 'clientName', label: 'Client Name', type: 'text', required: true },
        { name: 'buildingType', label: 'Building Type', type: 'select', options: [...BUILDING_TYPES] },
        { name: 'city', label: 'City', type: 'select', options: [...TAMIL_NADU_LOCATIONS] },
        { name: 'plotArea', label: 'Plot Area (sq.ft)', type: 'number', defaultValue: 5000 },
        { name: 'proposedBuiltUpArea', label: 'Proposed Built-up (sq.ft)', type: 'number', defaultValue: 8000 },
        { name: 'floors', label: 'Floors', type: 'number', defaultValue: 3 },
        { name: 'contractedProfessionalFee', label: 'Contracted Fee (INR)', type: 'number', defaultValue: 1500000 },
        { name: 'principalArchitectName', label: 'Principal Architect', type: 'text', defaultValue: 'Ar. Karthik Subramanian' },
        { name: 'projectArchitectName', label: 'Project Architect', type: 'text', defaultValue: 'Ar. Priya Dharshini' },
        { name: 'currentStage', label: 'Current Stage', type: 'select', options: ['Concept design', 'Schematic design', 'Design development', 'Construction documentation', 'Tender assistance', 'Construction administration', 'Completed'] },
        { name: 'status', label: 'Status', type: 'select', options: ['Appointed', 'Concept design', 'Schematic design', 'Design development', 'Statutory submission', 'Construction documentation', 'Tender assistance', 'Construction administration', 'Completed'] },
        { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 },
      ]}
    />
  );
};

export const DrawingsRegisterPage: React.FC<{ archivedOnly?: boolean }> = ({ archivedOnly = false }) => {
  const navigate = useNavigate();
  return (
    <CrudModulePage
      title={archivedOnly ? 'Drawing Archive (Superseded / Archived)' : 'Architectural Drawing Register'}
      subtitle="Master drawing control with immutable revisions, review approvals, and click-to-annotate markup studio."
      badge="Document Control"
      table={db.drawings}
      entityType="Drawing"
      projectScoped
      customFilter={(d) => (archivedOnly ? d.status === 'Superseded' || d.status === 'Archived' : d.status !== 'Archived')}
      onRowClick={(row) => navigate(`/drawings/${row.id}/markup`)}
      columns={[
        { key: 'drawingNumber', header: 'Drawing #', format: 'mono' },
        { key: 'title', header: 'Title' },
        { key: 'projectName', header: 'Project' },
        { key: 'discipline', header: 'Discipline', format: 'badge' },
        { key: 'currentRevision', header: 'Rev', format: 'mono' },
        { key: 'sheetSize', header: 'Sheet' },
        { key: 'issuePurpose', header: 'Issue Purpose' },
        { key: 'status', header: 'Status', format: 'status' },
      ]}
      filters={[
        { key: 'discipline', label: 'Discipline', options: DRAWING_DISCIPLINES.map((d) => d.name) },
        { key: 'status', label: 'Status', options: ['Work in progress', 'Internal review', 'Client review', 'Approved for defined purpose', 'Issued', 'Superseded'] },
      ]}
      rowExtraActions={(row) => (
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Open Markup Studio" onClick={() => navigate(`/drawings/${row.id}/markup`)}>
          <Eye className="h-3.5 w-3.5" />
        </Button>
      )}
      fields={[
        { name: 'drawingNumber', label: 'Drawing Number', type: 'text', required: true, placeholder: 'POEAGE001-ARC-B01-GF-PLN-010' },
        { name: 'title', label: 'Drawing Title', type: 'text', required: true },
        { name: 'projectName', label: 'Project Name', type: 'text', required: true },
        { name: 'discipline', label: 'Discipline', type: 'select', options: DRAWING_DISCIPLINES.map((d) => d.name) },
        { name: 'drawingType', label: 'Drawing Type', type: 'text', defaultValue: 'Floor plan' },
        { name: 'sheetSize', label: 'Sheet Size', type: 'select', options: ['A0', 'A1', 'A2', 'A3', 'A4'], defaultValue: 'A1' },
        { name: 'scaleRef', label: 'Scale Reference', type: 'text', defaultValue: '1:100' },
        { name: 'currentRevision', label: 'Revision', type: 'text', defaultValue: 'R00' },
        { name: 'preparedBy', label: 'Prepared By', type: 'text', defaultValue: 'R. Murugesan' },
        { name: 'checkedBy', label: 'Checked By', type: 'text', defaultValue: 'Ar. Priya Dharshini' },
        { name: 'issuePurpose', label: 'Issue Purpose', type: 'select', options: [...ISSUE_PURPOSES] },
        { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Work in progress', 'Internal review', 'Consultant review', 'Client review', 'Approved for defined purpose', 'Issued', 'Superseded', 'Archived'] },
      ]}
    />
  );
};

// Reusable concise factories for remaining operational registers
export const TransmittalsPage = () => (
  <CrudModulePage
    title="Drawing Transmittals"
    subtitle="Formal local drawing issue and document transmittal records."
    table={db.transmittals}
    entityType="Transmittal"
    refPrefix="TRN"
    refField="transmittalNumber"
    projectScoped
    columns={[
      { key: 'transmittalNumber', header: 'Transmittal #', format: 'mono' },
      { key: 'projectName', header: 'Project' },
      { key: 'recipient', header: 'Recipient' },
      { key: 'organization', header: 'Organization' },
      { key: 'issueDate', header: 'Issue Date', format: 'date' },
      { key: 'issuePurpose', header: 'Purpose' },
      { key: 'status', header: 'Status', format: 'status' },
    ]}
    fields={[
      { name: 'projectName', label: 'Project Name', type: 'text', required: true },
      { name: 'recipient', label: 'Recipient', type: 'text', required: true },
      { name: 'organization', label: 'Organization', type: 'text', required: true },
      { name: 'issueDate', label: 'Issue Date', type: 'date', required: true },
      { name: 'issuePurpose', label: 'Issue Purpose', type: 'select', options: [...ISSUE_PURPOSES] },
      { name: 'preparedBy', label: 'Prepared By', type: 'text', defaultValue: 'L. Kavitha' },
      { name: 'authorizedBy', label: 'Authorized By', type: 'text', defaultValue: 'Ar. Priya Dharshini' },
      { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Issued locally', 'Acknowledgement recorded', 'Response pending', 'Closed'] },
    ]}
  />
);

export const GenericSimplePages = {
  Buildings: () => (
    <CrudModulePage title="Buildings & Blocks" subtitle="Project physical building hierarchy." table={db.buildings} entityType="Building" projectScoped
      columns={[{ key: 'buildingCode', header: 'Code', format: 'mono' }, { key: 'name', header: 'Building Name' }, { key: 'projectName', header: 'Project' }, { key: 'levels', header: 'Levels', format: 'number' }, { key: 'proposedFootprint', header: 'Footprint (sf)', format: 'number' }, { key: 'proposedGrossFloorArea', header: 'GFA (sf)', format: 'number' }]}
      fields={[{ name: 'buildingCode', label: 'Code', type: 'text', required: true, defaultValue: 'B02' }, { name: 'name', label: 'Building Name', type: 'text', required: true }, { name: 'projectName', label: 'Project Name', type: 'text', required: true }, { name: 'levels', label: 'Levels', type: 'number', defaultValue: 2 }, { name: 'proposedFootprint', label: 'Footprint (sf)', type: 'number' }, { name: 'proposedGrossFloorArea', label: 'GFA (sf)', type: 'number' }]}
    />
  ),
  Spaces: () => (
    <CrudModulePage title="Area Programming & Functional Spaces" subtitle="Compare required vs proposed functional space areas by floor and zone." table={db.spaces} entityType="Space" projectScoped
      columns={[{ key: 'projectName', header: 'Project' }, { key: 'floorName', header: 'Floor' }, { key: 'spaceName', header: 'Space' }, { key: 'functionalZone', header: 'Zone', format: 'badge' }, { key: 'requiredAreaPerSpace', header: 'Req (sf)', format: 'number' }, { key: 'proposedAreaPerSpace', header: 'Prop (sf)', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'floorName', label: 'Floor', type: 'text', required: true }, { name: 'spaceName', label: 'Space Name', type: 'text', required: true }, { name: 'functionalZone', label: 'Zone', type: 'text', defaultValue: 'Habitable' }, { name: 'requiredAreaPerSpace', label: 'Required Area (sf)', type: 'number' }, { name: 'proposedAreaPerSpace', label: 'Proposed Area (sf)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Reviewed', 'Approved'] }]}
    />
  ),
  DesignStages: () => (
    <CrudModulePage title="Architectural Design Stages" subtitle="Weighted progress tracking across the 12-stage architectural workflow." table={db.designStages} entityType="Design Stage" projectScoped
      columns={[{ key: 'stageCode', header: 'Code', format: 'mono' }, { key: 'name', header: 'Stage Name' }, { key: 'projectName', header: 'Project' }, { key: 'responsibleArchitect', header: 'Architect' }, { key: 'weight', header: 'Weight %', format: 'percent' }, { key: 'progress', header: 'Progress', format: 'percent' }, { key: 'feeAllocationAmount', header: 'Fee Alloc', format: 'currency', hideForExternal: true }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'stageCode', label: 'Code', type: 'text', required: true }, { name: 'name', label: 'Stage Name', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'responsibleArchitect', label: 'Architect', type: 'text' }, { name: 'progress', label: 'Progress %', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Not started', 'Ready', 'In progress', 'Internal review', 'Client review', 'Approved', 'Completed', 'Blocked'] }]}
    />
  ),
  Milestones: () => (
    <CrudModulePage title="Project Milestones" subtitle="Baseline vs planned milestone dates and fee milestone flags." table={db.milestones} entityType="Milestone" projectScoped
      columns={[{ key: 'milestoneCode', header: 'Code', format: 'mono' }, { key: 'name', header: 'Milestone' }, { key: 'projectName', header: 'Project' }, { key: 'designStage', header: 'Stage' }, { key: 'baselineDate', header: 'Baseline', format: 'date' }, { key: 'plannedDate', header: 'Planned', format: 'date' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'milestoneCode', label: 'Code', type: 'text', required: true }, { name: 'name', label: 'Milestone', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'designStage', label: 'Design Stage', type: 'text' }, { name: 'plannedDate', label: 'Planned Date', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['Not started', 'In progress', 'Delayed', 'Completed', 'Approved'] }]}
    />
  ),
  Deliverables: () => (
    <CrudModulePage title="Project Deliverables Matrix" subtitle="Track planned issue dates, revisions, and discipline ownership." table={db.deliverables} entityType="Deliverable" refPrefix="DEL" refField="deliverableNumber" projectScoped
      columns={[{ key: 'deliverableNumber', header: 'Ref #', format: 'mono' }, { key: 'title', header: 'Title' }, { key: 'projectName', header: 'Project' }, { key: 'discipline', header: 'Discipline', format: 'badge' }, { key: 'plannedIssueDate', header: 'Planned Issue', format: 'date' }, { key: 'revision', header: 'Rev', format: 'mono' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'title', label: 'Title', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'discipline', label: 'Discipline', type: 'select', options: ['Architecture', 'Structure', 'MEP', 'Landscape'] }, { name: 'plannedIssueDate', label: 'Planned Issue Date', type: 'date' }, { name: 'revision', label: 'Revision', type: 'text', defaultValue: 'R00' }, { name: 'status', label: 'Status', type: 'select', options: ['Planned', 'In progress', 'Review pending', 'Approved', 'Issued', 'Overdue', 'Completed'] }]}
    />
  ),
  Tasks: () => (
    <CrudModulePage title="Architectural Task Management" subtitle="Studio drafting, review, coordination, and client communication tasks." table={db.tasks} entityType="Task" refPrefix="TSK" refField="taskNumber" projectScoped
      columns={[{ key: 'taskNumber', header: 'Task #', format: 'mono' }, { key: 'title', header: 'Task Title' }, { key: 'projectName', header: 'Project' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'assignedTo', header: 'Assigned To' }, { key: 'dueDate', header: 'Due Date', format: 'date' }, { key: 'priority', header: 'Priority', format: 'status' }, { key: 'status', header: 'Status', format: 'status' }]}
      filters={[{ key: 'status', label: 'Status', options: ['To do', 'In progress', 'Under review', 'Blocked', 'Completed'] }]}
      fields={[{ name: 'title', label: 'Title', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'select', options: ['Architectural drafting', 'Design review', 'Consultant coordination', 'Visualization', 'Client communication'] }, { name: 'assignedTo', label: 'Assigned To', type: 'text', required: true }, { name: 'dueDate', label: 'Due Date', type: 'date' }, { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'] }, { name: 'status', label: 'Status', type: 'select', options: ['To do', 'In progress', 'Under review', 'Blocked', 'Completed'] }]}
    />
  ),
  Sites: () => (
    <CrudModulePage title="Site Information Register" subtitle="Manual plot dimensions, survey numbers, road widths, and orientation." table={db.sites} entityType="Site" refPrefix="SIT" refField="siteCode" projectScoped
      columns={[{ key: 'siteCode', header: 'Site #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'surveyRef', header: 'Survey Ref' }, { key: 'plotArea', header: 'Plot Area (sf)', format: 'number' }, { key: 'roadWidthFt', header: 'Road (ft)', format: 'number' }, { key: 'northDirection', header: 'North' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'address', label: 'Address', type: 'text', required: true }, { name: 'surveyRef', label: 'Survey Number Ref', type: 'text' }, { name: 'plotArea', label: 'Plot Area (sq.ft)', type: 'number' }, { name: 'roadWidthFt', label: 'Road Width (ft)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Information pending', 'Recorded', 'Verified internally'] }]}
    />
  ),
  Surveys: () => (
    <CrudModulePage title="Site Survey Management" subtitle="Boundary, topographical, and utility survey version tracking." table={db.surveys} entityType="Survey" refPrefix="SUR" refField="surveyRef" projectScoped
      columns={[{ key: 'surveyRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'surveyType', header: 'Type' }, { key: 'surveyor', header: 'Surveyor' }, { key: 'surveyDate', header: 'Date', format: 'date' }, { key: 'recordedPlotArea', header: 'Recorded Area', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'surveyType', label: 'Survey Type', type: 'select', options: ['Boundary survey', 'Topographical survey', 'Site level survey', 'Utility survey'] }, { name: 'surveyor', label: 'Surveyor', type: 'text' }, { name: 'surveyDate', label: 'Survey Date', type: 'date' }, { name: 'recordedPlotArea', label: 'Recorded Area (sf)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Scheduled', 'Received', 'Under review', 'Verified internally'] }]}
    />
  ),
  SiteAnalysis: () => (
    <CrudModulePage title="Architectural Site Analysis" subtitle="Categorized field observations for sun, wind, views, drainage, and access." table={db.siteAnalyses} entityType="Observation" projectScoped
      columns={[{ key: 'projectName', header: 'Project' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'observation', header: 'Observation' }, { key: 'designImplication', header: 'Design Implication' }, { key: 'priority', header: 'Priority', format: 'status' }, { key: 'reviewStatus', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'select', options: ['Sun orientation', 'Wind direction', 'Views & privacy', 'Drainage', 'Access', 'Vegetation'] }, { name: 'observation', label: 'Observation', type: 'textarea', required: true, colSpan: 2 }, { name: 'designImplication', label: 'Design Implication', type: 'textarea', colSpan: 2 }, { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'] }, { name: 'reviewStatus', label: 'Status', type: 'select', options: ['Draft', 'Reviewed', 'Included in brief'] }]}
    />
  ),
  Feasibility: () => (
    <CrudModulePage title="Feasibility Studies" subtitle="Preliminary development scenarios and recorded assumptions." disclaimer={BRANDING.regulatoryDisclaimer} table={db.feasibilityStudies} entityType="Feasibility Study" refPrefix="FEA" refField="studyRef" projectScoped
      columns={[{ key: 'studyRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'proposedDevelopmentType', header: 'Type' }, { key: 'plotArea', header: 'Plot Area', format: 'number' }, { key: 'proposedFsi', header: 'Prop. FSI', format: 'number' }, { key: 'estimatedConstructionCost', header: 'Est. Cost Ref', format: 'currency' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'proposedDevelopmentType', label: 'Development Type', type: 'text' }, { name: 'plotArea', label: 'Plot Area (sf)', type: 'number' }, { name: 'proposedFsi', label: 'Proposed FSI', type: 'number' }, { name: 'recommendation', label: 'Recommendation', type: 'textarea', colSpan: 2 }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Under review', 'Completed', 'Client reviewed'] }]}
    />
  ),
  AreaStatements: () => (
    <CrudModulePage title="Architectural Area Statements" subtitle="Measurement schedules with explicit deductions and net area calculations." table={db.areaStatements} entityType="Area Line" refPrefix="ARS" refField="statementRef" projectScoped
      columns={[{ key: 'statementRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'floorName', header: 'Floor' }, { key: 'areaCategory', header: 'Category', format: 'badge' }, { key: 'grossMeasuredArea', header: 'Gross (sf)', format: 'number' }, { key: 'deductions', header: 'Deduct.', format: 'number' }, { key: 'netArea', header: 'Net (sf)', format: 'number' }, { key: 'verificationStatus', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'floorName', label: 'Floor', type: 'text', defaultValue: 'Ground Floor' }, { name: 'areaCategory', label: 'Category', type: 'select', options: ['Built-up area', 'Carpet area', 'Gross floor area', 'Circulation area', 'Balcony area', 'Parking area', 'FSI-counted area'] }, { name: 'grossMeasuredArea', label: 'Gross Measured Area', type: 'number' }, { name: 'deductions', label: 'Deductions', type: 'number' }, { name: 'netArea', label: 'Net Area', type: 'number' }, { name: 'verificationStatus', label: 'Status', type: 'select', options: ['Draft', 'Under review', 'Verified internally', 'Approved'] }]}
    />
  ),
  Concepts: () => (
    <CrudModulePage title="Concept Design Alternatives" subtitle="Track concept options, design narratives, material directions, and approvals." table={db.designConcepts} entityType="Concept" refPrefix="DES" refField="conceptRef" projectScoped
      columns={[{ key: 'conceptRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'title', header: 'Concept Title' }, { key: 'designDirection', header: 'Direction' }, { key: 'revision', header: 'Rev', format: 'mono' }, { key: 'submissionDate', header: 'Submitted', format: 'date' }, { key: 'approvalStatus', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'title', label: 'Concept Title', type: 'text', required: true }, { name: 'designDirection', label: 'Design Direction', type: 'text' }, { name: 'revision', label: 'Revision', type: 'text', defaultValue: 'R00' }, { name: 'approvalStatus', label: 'Approval Status', type: 'select', options: ['Draft', 'Internal review', 'Ready for presentation', 'Presented', 'Revision requested', 'Approved'] }, { name: 'narrative', label: 'Narrative', type: 'textarea', colSpan: 2 }]}
    />
  ),
  DesignReviews: () => (
    <CrudModulePage title="Design Reviews" subtitle="Internal architectural, principal, consultant, and client design reviews." table={db.designReviews} entityType="Design Review" refPrefix="DRW-REV" refField="reviewRef" projectScoped
      columns={[{ key: 'reviewRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'title', header: 'Review Title' }, { key: 'reviewType', header: 'Type', format: 'badge' }, { key: 'reviewer', header: 'Reviewer' }, { key: 'openComments', header: 'Open', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'reviewType', label: 'Type', type: 'select', options: ['Internal architectural', 'Principal review', 'Consultant coordination', 'Client review'] }, { name: 'reviewer', label: 'Reviewer', type: 'text' }, { name: 'openComments', label: 'Open Comments', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Under review', 'Action required', 'Resolved', 'Closed'] }, { name: 'commentsSummary', label: 'Summary', type: 'textarea', colSpan: 2 }]}
    />
  ),
  DesignDecisions: () => (
    <CrudModulePage title="Design Decision Register" subtitle="Searchable record of selected architectural options and rationales." table={db.designDecisions} entityType="Decision" refPrefix="DEC" refField="decisionRef" projectScoped
      columns={[{ key: 'decisionRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'topic', header: 'Topic' }, { key: 'selectedOption', header: 'Selected Option' }, { key: 'decisionMaker', header: 'Decided By' }, { key: 'costImpact', header: 'Cost Impact', format: 'badge' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'topic', label: 'Topic', type: 'text', required: true }, { name: 'selectedOption', label: 'Selected Option', type: 'text', required: true }, { name: 'decisionMaker', label: 'Decision Maker', type: 'text' }, { name: 'costImpact', label: 'Cost Impact', type: 'select', options: ['None', 'Low', 'Moderate', 'High'] }, { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Resolved', 'Verified', 'Closed'] }, { name: 'rationale', label: 'Rationale', type: 'textarea', colSpan: 2 }]}
    />
  ),
  ClientApprovals: () => (
    <CrudModulePage title="Client Design Approval Centre" subtitle="Approvals apply strictly to the exact recorded revision." table={db.approvalRequests} entityType="Approval" refPrefix="APR" refField="approvalRef" projectScoped
      columns={[{ key: 'approvalRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'approvalType', header: 'Type', format: 'badge' }, { key: 'relatedDocument', header: 'Document' }, { key: 'revision', header: 'Rev', format: 'mono' }, { key: 'dueDate', header: 'Due Date', format: 'date' }, { key: 'approver', header: 'Approver' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'approvalType', label: 'Approval Type', type: 'select', options: ['Concept design', 'Schematic design', 'Design development', 'Material selection', 'Architectural drawing', 'Project brief'] }, { name: 'relatedDocument', label: 'Document Reference', type: 'text', required: true }, { name: 'revision', label: 'Exact Revision', type: 'text', defaultValue: 'R00' }, { name: 'approver', label: 'Client Representative', type: 'text' }, { name: 'dueDate', label: 'Response Due Date', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Requested', 'Under review', 'Approved', 'Rejected', 'Changes requested'] }]}
    />
  ),
  Specifications: () => (
    <CrudModulePage title="Material & Specification Library" subtitle="Reusable architectural material specifications and manufacturer references." table={db.specifications} entityType="Specification" refPrefix="SPC" refField="specCode"
      columns={[{ key: 'specCode', header: 'Code', format: 'mono' }, { key: 'title', header: 'Specification Title' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'material', header: 'Material' }, { key: 'manufacturerRef', header: 'Manufacturer Ref' }, { key: 'finish', header: 'Finish' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'title', label: 'Title', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text', required: true }, { name: 'material', label: 'Material', type: 'text' }, { name: 'manufacturerRef', label: 'Manufacturer Ref', type: 'text' }, { name: 'productRef', label: 'Product Code', type: 'text' }, { name: 'finish', label: 'Finish', type: 'text' }, { name: 'applicationArea', label: 'Application Area', type: 'text' }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Draft', 'Superseded'] }]}
    />
  ),
  Documents: () => (
    <CrudModulePage title="Project Document Control" subtitle="Centralized architectural, consultant, statutory, and site document register." table={db.documents} entityType="Document" refPrefix="DOC" refField="documentNumber" projectScoped
      columns={[{ key: 'documentNumber', header: 'Doc #', format: 'mono' }, { key: 'title', header: 'Title' }, { key: 'projectName', header: 'Project' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'revision', header: 'Rev', format: 'mono' }, { key: 'uploadedDate', header: 'Uploaded', format: 'date' }, { key: 'approvalStatus', header: 'Approval', format: 'status' }]}
      fields={[{ name: 'title', label: 'Document Title', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text', defaultValue: 'Architectural drawing' }, { name: 'discipline', label: 'Discipline', type: 'text', defaultValue: 'Architecture' }, { name: 'revision', label: 'Revision', type: 'text', defaultValue: 'R00' }, { name: 'approvalStatus', label: 'Status', type: 'select', options: ['Draft', 'Under review', 'Approved', 'Superseded'] }]}
    />
  ),
  BIMModels: () => (
    <CrudModulePage title="BIM Coordination Model Register" subtitle="Record consultant model submissions and versions (no automatic federation or clash detection claimed)." table={db.bimModels} entityType="BIM Model" refPrefix="BIM" refField="modelRef" projectScoped
      columns={[{ key: 'modelRef', header: 'Model #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'discipline', header: 'Discipline', format: 'badge' }, { key: 'title', header: 'Model Title' }, { key: 'fileFormat', header: 'Format', format: 'mono' }, { key: 'revision', header: 'Rev', format: 'mono' }, { key: 'reviewStatus', header: 'Status', format: 'status' }]}
      fields={[{ name: 'title', label: 'Model Title', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'discipline', label: 'Discipline', type: 'select', options: ['Architecture', 'Structure', 'MEP', 'Landscape'] }, { name: 'fileFormat', label: 'Format', type: 'select', options: ['RVT', 'IFC', 'NWD', 'SKP', 'DWG'] }, { name: 'revision', label: 'Revision', type: 'text', defaultValue: 'M01' }, { name: 'reviewStatus', label: 'Review Status', type: 'select', options: ['Submitted', 'Under review', 'Coordination approved', 'Revision required'] }]}
    />
  ),
  CoordinationIssues: () => (
    <CrudModulePage title="BIM & Technical Coordination Issues" subtitle="Track recorded discipline clashes, service shaft conflicts, and drawing discrepancies." table={db.coordinationIssues} entityType="Issue" refPrefix="COI" refField="issueNumber" projectScoped
      columns={[{ key: 'issueNumber', header: 'Issue #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'primaryDiscipline', header: 'Primary', format: 'badge' }, { key: 'secondaryDiscipline', header: 'Secondary', format: 'badge' }, { key: 'category', header: 'Category' }, { key: 'assignedConsultant', header: 'Consultant' }, { key: 'priority', header: 'Priority', format: 'status' }, { key: 'status', header: 'Status', format: 'status' }]}
      filters={[{ key: 'status', label: 'Status', options: ['Open', 'Assigned', 'In progress', 'Resolved', 'Closed'] }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'primaryDiscipline', label: 'Primary Discipline', type: 'text', defaultValue: 'Architecture' }, { name: 'secondaryDiscipline', label: 'Secondary Discipline', type: 'text', defaultValue: 'MEP' }, { name: 'category', label: 'Category', type: 'text', defaultValue: 'Service shaft coordination' }, { name: 'assignedConsultant', label: 'Assigned Consultant', type: 'text' }, { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'] }, { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Assigned', 'In progress', 'Resolved', 'Closed'] }, { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 }]}
    />
  ),
  Consultants: () => (
    <CrudModulePage title="Consultant Directory" subtitle="Structural, MEP, landscape, QS, facade, and specialist engineering consultants." table={db.consultants} entityType="Consultant" refPrefix="CNS" refField="consultantCode"
      columns={[{ key: 'consultantCode', header: 'ID', format: 'mono' }, { key: 'organization', header: 'Organization' }, { key: 'name', header: 'Lead Consultant' }, { key: 'discipline', header: 'Discipline', format: 'badge' }, { key: 'city', header: 'City' }, { key: 'mobile', header: 'Mobile' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'organization', label: 'Organization', type: 'text', required: true }, { name: 'name', label: 'Lead Consultant Name', type: 'text', required: true }, { name: 'discipline', label: 'Discipline', type: 'select', options: [...CONSULTANT_DISCIPLINES] }, { name: 'city', label: 'City', type: 'select', options: [...TAMIL_NADU_LOCATIONS] }, { name: 'mobile', label: 'Mobile', type: 'text' }, { name: 'email', label: 'Email', type: 'text' }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Preferred', 'Inactive'] }]}
    />
  ),
  ConsultantAppointments: () => (
    <CrudModulePage title="Consultant Appointments" subtitle="Client-appointed consultant fees are never counted as practice expenses." table={db.consultantAppointments} entityType="Appointment" refPrefix="CAP" refField="appointmentNumber" projectScoped
      columns={[{ key: 'appointmentNumber', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'consultantName', header: 'Consultant' }, { key: 'discipline', header: 'Discipline', format: 'badge' }, { key: 'arrangement', header: 'Arrangement' }, { key: 'agreedFee', header: 'Agreed Fee', format: 'currency', hideForExternal: true }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'consultantName', label: 'Consultant', type: 'text', required: true }, { name: 'discipline', label: 'Discipline', type: 'select', options: [...CONSULTANT_DISCIPLINES] }, { name: 'arrangement', label: 'Arrangement', type: 'select', options: ['Architect-appointed consultant', 'Client-appointed consultant', 'Contractor-appointed consultant', 'Specialist advisory consultant'] }, { name: 'agreedFee', label: 'Agreed Fee (INR)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Proposed', 'Appointed', 'Active', 'Completed', 'Terminated'] }]}
    />
  ),
  ConsultantDeliverables: () => (
    <CrudModulePage title="Consultant Deliverables" subtitle="Track submissions, revisions, and overdue consultant inputs." table={db.consultantDeliverables} entityType="Deliverable" refPrefix="CDL" refField="deliverableRef" projectScoped
      columns={[{ key: 'deliverableRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'consultantName', header: 'Consultant' }, { key: 'title', header: 'Deliverable' }, { key: 'requiredDate', header: 'Required', format: 'date' }, { key: 'revision', header: 'Rev', format: 'mono' }, { key: 'reviewStatus', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'consultantName', label: 'Consultant', type: 'text', required: true }, { name: 'title', label: 'Deliverable Title', type: 'text', required: true }, { name: 'requiredDate', label: 'Required Date', type: 'date' }, { name: 'reviewStatus', label: 'Status', type: 'select', options: ['Planned', 'Awaiting submission', 'Submitted', 'Under review', 'Revision required', 'Accepted', 'Overdue'] }]}
    />
  ),
  CoordinationMeetings: () => (
    <CrudModulePage title="Coordination Meetings & Minutes" subtitle="Schedule meetings and issue branded meeting minutes PDFs." table={db.coordinationMeetings} entityType="Meeting" refPrefix="MOM" refField="meetingRef" projectScoped
      columns={[{ key: 'meetingRef', header: 'MOM #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'title', header: 'Title' }, { key: 'date', header: 'Date', format: 'date' }, { key: 'chairperson', header: 'Chair' }, { key: 'openActionItems', header: 'Actions', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'title', label: 'Meeting Title', type: 'text', required: true }, { name: 'date', label: 'Date', type: 'date' }, { name: 'startTime', label: 'Start Time', type: 'text', defaultValue: '11:00' }, { name: 'location', label: 'Location', type: 'text' }, { name: 'chairperson', label: 'Chairperson', type: 'text' }, { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Completed', 'Minutes draft', 'Minutes issued locally', 'Cancelled'] }, { name: 'minutesSummary', label: 'Minutes Summary', type: 'textarea', colSpan: 2 }]}
      rowExtraActions={(row) => (
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Export Meeting Minutes PDF" onClick={() => exportDocumentPDF({ filename: `mom-${row.meetingRef}`, docType: 'Coordination Meeting Minutes', reference: row.meetingRef, title: row.title, meta: [{ label: 'Project', value: row.projectName }, { label: 'Date', value: row.date }, { label: 'Chairperson', value: row.chairperson }, { label: 'Location', value: row.location }], sections: [{ heading: 'Agenda', content: row.agenda || '—' }, { heading: 'Minutes & Decisions', content: row.minutesSummary || '—' }] })}>
          <FileText className="h-3.5 w-3.5" />
        </Button>
      )}
    />
  ),
  StatutoryApprovals: () => (
    <CrudModulePage title="Statutory Approval Register" subtitle="Configurable approval tracking. External submissions are recorded locally — no government portal integration claimed." disclaimer={BRANDING.regulatoryDisclaimer} table={db.statutoryApplications} entityType="Approval App" refPrefix="STA" refField="approvalRef" projectScoped
      columns={[{ key: 'approvalRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'authorityName', header: 'Authority' }, { key: 'applicationRef', header: 'App Ref', format: 'mono' }, { key: 'recordedFee', header: 'Fee', format: 'currency' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'select', options: ['Planning permission', 'Building permit', 'Fire-related approval', 'Environmental approval', 'Utility-related approval', 'Completion approval'] }, { name: 'authorityName', label: 'Authority Name', type: 'text', required: true }, { name: 'applicationRef', label: 'Application Ref', type: 'text' }, { name: 'recordedFee', label: 'Recorded Fee (INR)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Applicability review', 'Documents pending', 'Ready for submission', 'Submitted externally - recorded locally', 'Under review', 'Clarification requested', 'Approved - recorded from document', 'Rejected'] }]}
    />
  ),
  SubmissionChecklists: () => (
    <CrudModulePage title="Statutory Submission Checklists" subtitle="Internal document readiness tracking (not official approval)." table={db.submissionChecklists} entityType="Checklist Item" projectScoped
      columns={[{ key: 'applicationRef', header: 'App #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'requiredDocument', header: 'Required Document' }, { key: 'responsiblePerson', header: 'Owner' }, { key: 'requiredDate', header: 'Due Date', format: 'date' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'applicationRef', label: 'App Ref', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'requiredDocument', label: 'Required Document', type: 'text', required: true }, { name: 'responsiblePerson', label: 'Owner', type: 'text' }, { name: 'requiredDate', label: 'Required Date', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['Not started', 'In preparation', 'Available', 'Under review', 'Verified internally', 'Not applicable'] }]}
    />
  ),
  AuthorityComments: () => (
    <CrudModulePage title="Authority Comments & Resubmissions" subtitle="Track authority queries, assigned responses, and resubmission history." table={db.authorityComments} entityType="Comment" refPrefix="ACM" refField="commentRef" projectScoped
      columns={[{ key: 'commentRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'applicationRef', header: 'App #', format: 'mono' }, { key: 'category', header: 'Category' }, { key: 'responseDueDate', header: 'Response Due', format: 'date' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'applicationRef', label: 'Application Ref', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text' }, { name: 'responseDueDate', label: 'Due Date', type: 'date' }, { name: 'description', label: 'Comment Description', type: 'textarea', colSpan: 2 }, { name: 'status', label: 'Status', type: 'select', options: ['Received', 'Assigned', 'Response in preparation', 'Internal review', 'Ready for resubmission', 'Closed'] }]}
    />
  ),
  TenderPackages: () => (
    <CrudModulePage title="Tender Packages" subtitle="Architectural tender assistance packages, deadlines, and bid counts." table={db.tenderPackages} entityType="Tender" refPrefix="TND" refField="tenderRef" projectScoped
      columns={[{ key: 'tenderRef', header: 'Tender #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'title', header: 'Package Title' }, { key: 'workCategory', header: 'Category', format: 'badge' }, { key: 'estimatedValue', header: 'Est. Value', format: 'currency' }, { key: 'submissionDeadline', header: 'Deadline', format: 'date' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'title', label: 'Package Title', type: 'text', required: true }, { name: 'workCategory', label: 'Work Category', type: 'text' }, { name: 'estimatedValue', label: 'Estimated Value (INR)', type: 'number' }, { name: 'submissionDeadline', label: 'Deadline', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Issued locally', 'Evaluation', 'Recommendation prepared', 'Closed'] }]}
    />
  ),
  BOQ: () => (
    <CrudModulePage title="Architectural BOQ Register" subtitle="Bill of quantities documentation for tender assistance (no automated CAD takeoff claimed)." table={db.boqItems} entityType="BOQ Item" refPrefix="BOQ" refField="boqRef" projectScoped
      columns={[{ key: 'boqRef', header: 'BOQ #', format: 'mono' }, { key: 'itemCode', header: 'Item', format: 'mono' }, { key: 'section', header: 'Section', format: 'badge' }, { key: 'description', header: 'Description' }, { key: 'quantity', header: 'Qty', format: 'number' }, { key: 'unit', header: 'Unit' }, { key: 'estimatedRate', header: 'Rate', format: 'currency' }, { key: 'estimatedAmount', header: 'Amount', format: 'currency' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'section', label: 'Section', type: 'text', required: true }, { name: 'itemCode', label: 'Item Code', type: 'text', required: true }, { name: 'description', label: 'Description', type: 'text', required: true }, { name: 'unit', label: 'Unit', type: 'text', defaultValue: 'sq.m' }, { name: 'quantity', label: 'Quantity', type: 'number' }, { name: 'estimatedRate', label: 'Rate (INR)', type: 'number' }, { name: 'estimatedAmount', label: 'Amount (INR)', type: 'number' }]}
    />
  ),
  Contractors: () => (
    <CrudModulePage title="Contractor Directory" subtitle="Contractor references for tender participation and construction administration." table={db.contractors} entityType="Contractor" refPrefix="CTR" refField="contractorCode"
      columns={[{ key: 'contractorCode', header: 'ID', format: 'mono' }, { key: 'name', header: 'Contractor' }, { key: 'workCategory', header: 'Category', format: 'badge' }, { key: 'city', header: 'City' }, { key: 'mobile', header: 'Mobile' }, { key: 'tendersParticipated', header: 'Tenders', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'name', label: 'Contractor Name', type: 'text', required: true }, { name: 'workCategory', label: 'Category', type: 'text', required: true }, { name: 'city', label: 'City', type: 'select', options: [...TAMIL_NADU_LOCATIONS] }, { name: 'mobile', label: 'Mobile', type: 'text' }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Preferred', 'Inactive'] }]}
    />
  ),
  ContractorBids: () => (
    <CrudModulePage title="Contractor Bids" subtitle="Submitted tender quotes with normalized adjustments and deviation notes." table={db.contractorBids} entityType="Bid" refPrefix="BID" refField="bidRef" projectScoped
      columns={[{ key: 'bidRef', header: 'Bid #', format: 'mono' }, { key: 'tenderRef', header: 'Tender #', format: 'mono' }, { key: 'contractorName', header: 'Contractor' }, { key: 'quotedAmount', header: 'Quoted', format: 'currency' }, { key: 'normalizedAmount', header: 'Normalized', format: 'currency' }, { key: 'missingItemsCount', header: 'Missing Items', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'tenderRef', label: 'Tender Ref', type: 'text', required: true }, { name: 'contractorName', label: 'Contractor', type: 'text', required: true }, { name: 'quotedAmount', label: 'Quoted Amount (INR)', type: 'number' }, { name: 'normalizedAmount', label: 'Normalized Amount (INR)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Received', 'Under technical review', 'Evaluated', 'Rejected'] }]}
    />
  ),
  SiteVisits: () => (
    <CrudModulePage title="Site Visit Schedule" subtitle="Track included agreement visits vs additional chargeable site visits." table={db.siteVisits} entityType="Site Visit" refPrefix="VIS" refField="visitRef" projectScoped
      columns={[{ key: 'visitRef', header: 'Visit #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'purpose', header: 'Purpose' }, { key: 'scheduledDate', header: 'Date', format: 'date' }, { key: 'assignedArchitect', header: 'Architect' }, { key: 'visitType', header: 'Allowance', format: 'badge' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'purpose', label: 'Purpose', type: 'text', defaultValue: 'Construction observation' }, { name: 'scheduledDate', label: 'Date', type: 'date' }, { name: 'startTime', label: 'Start Time', type: 'text', defaultValue: '10:00' }, { name: 'assignedArchitect', label: 'Architect', type: 'text' }, { name: 'visitType', label: 'Allowance', type: 'select', options: ['Included in agreement', 'Additional chargeable'] }, { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Confirmed locally', 'Completed', 'Rescheduled', 'Cancelled'] }]}
    />
  ),
  SiteObservations: () => (
    <CrudModulePage title="Architectural Site Observation Reports" subtitle="Generate branded PDF site observation reports." disclaimer={BRANDING.siteObservationDisclaimer} table={db.siteObservations} entityType="Observation Report" refPrefix="OBS" refField="reportNumber" projectScoped
      columns={[{ key: 'reportNumber', header: 'Report #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'observationDate', header: 'Date', format: 'date' }, { key: 'siteArchitect', header: 'Site Architect' }, { key: 'observationsCount', header: 'Obs.', format: 'number' }, { key: 'openActionsCount', header: 'Open Actions', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'observationDate', label: 'Date', type: 'date' }, { name: 'siteArchitect', label: 'Site Architect', type: 'text' }, { name: 'areasVisited', label: 'Areas Visited', type: 'text', colSpan: 2 }, { name: 'summary', label: 'Observations Summary', type: 'textarea', colSpan: 2 }, { name: 'discrepancies', label: 'Discrepancies Noted', type: 'textarea', colSpan: 2 }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Internal review', 'Approved', 'Issued locally'] }]}
      rowExtraActions={(row) => (
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Export Site Observation PDF" onClick={() => exportDocumentPDF({ filename: `site-obs-${row.reportNumber}`, docType: 'Architectural Site Observation Report', reference: row.reportNumber, title: row.projectName, meta: [{ label: 'Date', value: row.observationDate }, { label: 'Site Architect', value: row.siteArchitect }, { label: 'Areas Visited', value: row.areasVisited }, { label: 'Status', value: row.status }], sections: [{ heading: 'Observations', content: row.summary || '—' }, { heading: 'Discrepancies & Clarifications', content: row.discrepancies || '—' }], disclaimer: BRANDING.siteObservationDisclaimer })}>
          <FileText className="h-3.5 w-3.5" />
        </Button>
      )}
    />
  ),
  RFIs: () => (
    <CrudModulePage title="Requests for Information (RFIs)" subtitle="RFI responses provide architectural clarifications only — they do not authorize additional cost." table={db.rfis} entityType="RFI" refPrefix="RFI" refField="rfiNumber" projectScoped
      columns={[{ key: 'rfiNumber', header: 'RFI #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'discipline', header: 'Discipline', format: 'badge' }, { key: 'subject', header: 'Subject' }, { key: 'organization', header: 'Raised By' }, { key: 'responseDueDate', header: 'Due Date', format: 'date' }, { key: 'priority', header: 'Priority', format: 'status' }, { key: 'status', header: 'Status', format: 'status' }]}
      filters={[{ key: 'status', label: 'Status', options: ['Open', 'Assigned', 'Consultant input required', 'Responded locally', 'Closed'] }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'subject', label: 'Subject', type: 'text', required: true }, { name: 'discipline', label: 'Discipline', type: 'select', options: ['Architecture', 'Structure', 'Electrical', 'Plumbing', 'HVAC'] }, { name: 'organization', label: 'Contractor / Organization', type: 'text' }, { name: 'responseDueDate', label: 'Response Due Date', type: 'date' }, { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'] }, { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Assigned', 'Consultant input required', 'Responded locally', 'Closed'] }, { name: 'description', label: 'Clarification Requested', type: 'textarea', colSpan: 2 }]}
    />
  ),
  Submittals: () => (
    <CrudModulePage title="Technical Submittals" subtitle="Shop drawings, samples, and data sheets review log." table={db.submittals} entityType="Submittal" refPrefix="TSB" refField="submittalNumber" projectScoped
      columns={[{ key: 'submittalNumber', header: 'Submittal #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'title', header: 'Title' }, { key: 'contractorName', header: 'Contractor' }, { key: 'reviewDueDate', header: 'Due', format: 'date' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'select', options: ['Shop drawings', 'Material data sheets', 'Product samples', 'Mock-up records'] }, { name: 'contractorName', label: 'Contractor', type: 'text' }, { name: 'reviewDueDate', label: 'Due Date', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['Submitted', 'Under review', 'Revise and resubmit', 'Approved', 'Rejected'] }]}
    />
  ),
  MaterialApprovals: () => (
    <CrudModulePage title="Material Approval Register" subtitle="Compare proposed material samples against architectural specifications." table={db.materialApprovals} entityType="Material Approval" refPrefix="MAT" refField="approvalRef" projectScoped
      columns={[{ key: 'approvalRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'proposedMaterial', header: 'Proposed Material' }, { key: 'manufacturer', header: 'Manufacturer' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text' }, { name: 'specifiedMaterial', label: 'Specified Material', type: 'text' }, { name: 'proposedMaterial', label: 'Proposed Material', type: 'text', required: true }, { name: 'manufacturer', label: 'Manufacturer', type: 'text' }, { name: 'status', label: 'Status', type: 'select', options: ['Proposed', 'Sample pending', 'Under review', 'Approved for recorded scope', 'Rejected'] }]}
    />
  ),
  SiteInstructions: () => (
    <CrudModulePage title="Architect's Site Instructions" subtitle="Clarifications and rectification notices (not automatic cost authorization)." table={db.siteInstructions} entityType="Instruction" refPrefix="SI" refField="instructionNumber" projectScoped
      columns={[{ key: 'instructionNumber', header: 'SI #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'contractorName', header: 'Contractor' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'issueDate', header: 'Issued', format: 'date' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'contractorName', label: 'Contractor', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text' }, { name: 'issueDate', label: 'Issue Date', type: 'date' }, { name: 'description', label: 'Instruction', type: 'textarea', colSpan: 2 }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Issued locally', 'Acknowledged locally', 'Completed', 'Closed'] }]}
    />
  ),
  Variations: () => (
    <CrudModulePage title="Variation Assessments" subtitle="Construction variations are strictly separated from architectural professional fees." table={db.variations} entityType="Variation" refPrefix="VAR" refField="variationRef" projectScoped
      columns={[{ key: 'variationRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'contractorName', header: 'Contractor' }, { key: 'claimedAmount', header: 'Claimed', format: 'currency' }, { key: 'assessedAmount', header: 'Assessed', format: 'currency' }, { key: 'clientDecision', header: 'Client', format: 'status' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'contractorName', label: 'Contractor', type: 'text', required: true }, { name: 'claimedAmount', label: 'Claimed Amount (INR)', type: 'number' }, { name: 'assessedAmount', label: 'Assessed Amount (INR)', type: 'number' }, { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 }, { name: 'status', label: 'Status', type: 'select', options: ['Submitted', 'Under review', 'Assessed', 'Client approved', 'Client rejected', 'Closed'] }]}
    />
  ),
  Defects: () => (
    <CrudModulePage title="Defect & Outstanding Work Register" subtitle="Verification required before closing recorded defect items." table={db.defects} entityType="Defect" refPrefix="DEF" refField="defectNumber" projectScoped
      columns={[{ key: 'defectNumber', header: 'Defect #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'location', header: 'Location' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'assignedContractor', header: 'Contractor' }, { key: 'priority', header: 'Priority', format: 'status' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'location', label: 'Location', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text' }, { name: 'assignedContractor', label: 'Contractor', type: 'text' }, { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'] }, { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Assigned', 'In progress', 'Rectification reported', 'Verification pending', 'Closed'] }, { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 }]}
    />
  ),
  Employees: () => (
    <CrudModulePage title="Practice Employees" subtitle="Architects, draftspeople, BIM coordinators, site architects, and support team." table={db.employees} entityType="Employee" refPrefix="EMP" refField="employeeCode"
      columns={[{ key: 'employeeCode', header: 'ID', format: 'mono' }, { key: 'name', header: 'Name' }, { key: 'designation', header: 'Designation' }, { key: 'department', header: 'Dept', format: 'badge' }, { key: 'weeklyCapacityHours', header: 'Capacity (h)', format: 'number' }, { key: 'allocatedHours', header: 'Allocated (h)', format: 'number' }, { key: 'billingRate', header: 'Billing/hr', format: 'currency', hideForExternal: true }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'name', label: 'Full Name', type: 'text', required: true }, { name: 'designation', label: 'Designation', type: 'text', required: true }, { name: 'department', label: 'Department', type: 'text', required: true }, { name: 'email', label: 'Email', type: 'text' }, { name: 'weeklyCapacityHours', label: 'Weekly Capacity (hrs)', type: 'number', defaultValue: 42 }, { name: 'allocatedHours', label: 'Allocated Hours', type: 'number', defaultValue: 32 }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'On leave', 'Inactive'] }]}
    />
  ),
  Timesheets: () => (
    <CrudModulePage title="Architectural Timesheets" subtitle="Billable vs non-billable studio hours with cost rate snapshots." table={db.timesheets} entityType="Timesheet" refPrefix="TS" refField="timesheetRef" projectScoped
      columns={[{ key: 'timesheetRef', header: 'Ref #', format: 'mono' }, { key: 'employeeName', header: 'Employee' }, { key: 'projectName', header: 'Project' }, { key: 'workCategory', header: 'Category', format: 'badge' }, { key: 'workDate', header: 'Date', format: 'date' }, { key: 'workedHours', header: 'Worked', format: 'number' }, { key: 'billableHours', header: 'Billable', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'employeeName', label: 'Employee', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'workCategory', label: 'Category', type: 'select', options: ['Architectural design', 'Drafting', 'Visualization', 'Design review', 'Consultant coordination', 'Site visit'] }, { name: 'workDate', label: 'Work Date', type: 'date' }, { name: 'workedHours', label: 'Worked Hours', type: 'number', defaultValue: 8 }, { name: 'billableHours', label: 'Billable Hours', type: 'number', defaultValue: 7.5 }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Submitted', 'Approved', 'Returned', 'Rejected'] }]}
    />
  ),
  Attendance: () => (
    <CrudModulePage title="Attendance Register" subtitle="Daily studio, site visit, and remote attendance records." table={db.attendance} entityType="Attendance"
      columns={[{ key: 'employeeName', header: 'Employee' }, { key: 'date', header: 'Date', format: 'date' }, { key: 'checkIn', header: 'Check-in' }, { key: 'checkOut', header: 'Check-out' }, { key: 'workLocation', header: 'Location', format: 'badge' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'employeeName', label: 'Employee', type: 'text', required: true }, { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'checkIn', label: 'Check-in', type: 'text', defaultValue: '09:15' }, { name: 'checkOut', label: 'Check-out', type: 'text', defaultValue: '18:00' }, { name: 'workLocation', label: 'Location', type: 'select', options: ['Office', 'Site visit', 'Work from home', '—'] }, { name: 'status', label: 'Status', type: 'select', options: ['Present', 'Absent', 'Half day', 'Leave', 'Work from home', 'Site visit'] }]}
    />
  ),
  LeaveRequests: () => (
    <CrudModulePage title="Leave Requests" subtitle="Employee leave tracking tied to studio resource planning." table={db.leaveRequests} entityType="Leave Request"
      columns={[{ key: 'employeeName', header: 'Employee' }, { key: 'leaveType', header: 'Type', format: 'badge' }, { key: 'startDate', header: 'From', format: 'date' }, { key: 'endDate', header: 'To', format: 'date' }, { key: 'days', header: 'Days', format: 'number' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'employeeName', label: 'Employee', type: 'text', required: true }, { name: 'leaveType', label: 'Type', type: 'select', options: ['Casual', 'Sick', 'Earned', 'Unpaid'] }, { name: 'startDate', label: 'Start Date', type: 'date' }, { name: 'endDate', label: 'End Date', type: 'date' }, { name: 'days', label: 'Days', type: 'number', defaultValue: 1 }, { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Rejected', 'Cancelled'] }]}
    />
  ),
  Payroll: () => (
    <CrudModulePage title="Employee Salary Records" subtitle="Demonstration payroll register (never double-counted with project labour cost allocations)." table={db.salaryRecords} entityType="Salary Record"
      columns={[{ key: 'employeeName', header: 'Employee' }, { key: 'department', header: 'Dept', format: 'badge' }, { key: 'payrollMonth', header: 'Month', format: 'mono' }, { key: 'basicSalary', header: 'Basic', format: 'currency', hideForExternal: true }, { key: 'allowances', header: 'Allowances', format: 'currency', hideForExternal: true }, { key: 'netSalary', header: 'Net Salary', format: 'currency', hideForExternal: true }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'employeeName', label: 'Employee', type: 'text', required: true }, { name: 'payrollMonth', label: 'Month (YYYY-MM)', type: 'text' }, { name: 'basicSalary', label: 'Basic Salary', type: 'number' }, { name: 'allowances', label: 'Allowances', type: 'number' }, { name: 'netSalary', label: 'Net Salary', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Calculated', 'Approved', 'Paid'] }]}
    />
  ),
  StageBilling: () => (
    <CrudModulePage title="Professional Fee Stage Billing" subtitle="Milestone-based billing schedules preventing duplicate invoicing." table={db.billingMilestones} entityType="Billing Milestone" projectScoped
      columns={[{ key: 'projectName', header: 'Project' }, { key: 'clientName', header: 'Client' }, { key: 'milestoneName', header: 'Milestone' }, { key: 'percentage', header: 'Share %', format: 'percent' }, { key: 'amount', header: 'Amount', format: 'currency' }, { key: 'invoiceNumber', header: 'Invoice #', format: 'mono' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'clientName', label: 'Client', type: 'text', required: true }, { name: 'milestoneName', label: 'Milestone', type: 'text', required: true }, { name: 'percentage', label: 'Percentage (%)', type: 'number' }, { name: 'amount', label: 'Amount (INR)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Upcoming', 'Eligible for billing', 'Invoiced', 'Partially paid', 'Paid', 'Overdue'] }]}
    />
  ),
  Invoices: () => (
    <CrudModulePage title="Professional Fee Invoices" subtitle="Branded Indian GST demonstration invoices for architectural professional services." table={db.invoices} entityType="Invoice" refPrefix="INV" refField="invoiceNumber" projectScoped
      columns={[{ key: 'invoiceNumber', header: 'Invoice #', format: 'mono' }, { key: 'clientName', header: 'Client' }, { key: 'projectName', header: 'Project' }, { key: 'invoiceType', header: 'Type' }, { key: 'totalAmount', header: 'Total (incl. GST)', format: 'currency' }, { key: 'paidAmount', header: 'Paid', format: 'currency' }, { key: 'outstandingAmount', header: 'Outstanding', format: 'currency' }, { key: 'status', header: 'Status', format: 'status' }]}
      filters={[{ key: 'status', label: 'Status', options: ['Draft', 'Issued locally', 'Partially paid', 'Paid', 'Overdue', 'Cancelled'] }]}
      fields={[{ name: 'clientName', label: 'Client', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'invoiceType', label: 'Invoice Type', type: 'text', defaultValue: 'Stage fee invoice' }, { name: 'professionalFeeAmount', label: 'Prof. Fee Amount (INR)', type: 'number', required: true }, { name: 'totalAmount', label: 'Total Incl. Tax (INR)', type: 'number', required: true }, { name: 'dueDate', label: 'Due Date', type: 'date' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Issued locally', 'Partially paid', 'Paid', 'Overdue'] }]}
      rowExtraActions={(row) => (
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Download Invoice PDF" onClick={() => exportDocumentPDF({ filename: `invoice-${row.invoiceNumber}`, docType: 'Professional Fee Invoice', reference: row.invoiceNumber, title: row.projectName, meta: [{ label: 'Client', value: row.clientName }, { label: 'Invoice Date', value: row.invoiceDate }, { label: 'Due Date', value: row.dueDate }, { label: 'Status', value: row.status }], sections: [{ heading: 'Fee Breakdown', content: `Professional Fee: ${formatINR(row.professionalFeeAmount)} | GST (${row.taxRate}%): ${formatINR(row.taxAmount)} | Total Payable: ${formatINR(row.totalAmount)} | Paid: ${formatINR(row.paidAmount)} | Outstanding: ${formatINR(row.outstandingAmount)}` }] })}>
          <FileText className="h-3.5 w-3.5" />
        </Button>
      )}
    />
  ),
  ClientPayments: () => (
    <CrudModulePage title="Client Payments & Receipts" subtitle="Track allocated receipts, partial payments, and client payment history." table={db.clientPayments} entityType="Payment" refPrefix="REC" refField="paymentRef" projectScoped
      columns={[{ key: 'paymentRef', header: 'Receipt #', format: 'mono' }, { key: 'clientName', header: 'Client' }, { key: 'projectName', header: 'Project' }, { key: 'invoiceNumber', header: 'Invoice #', format: 'mono' }, { key: 'paymentDate', header: 'Date', format: 'date' }, { key: 'paymentMethod', header: 'Method', format: 'badge' }, { key: 'amount', header: 'Amount', format: 'currency' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'clientName', label: 'Client', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'invoiceNumber', label: 'Invoice Ref', type: 'text' }, { name: 'paymentDate', label: 'Payment Date', type: 'date' }, { name: 'paymentMethod', label: 'Method', type: 'select', options: ['Bank transfer', 'UPI', 'Cheque', 'Cash', 'Card'] }, { name: 'amount', label: 'Amount (INR)', type: 'number', required: true }, { name: 'status', label: 'Status', type: 'select', options: ['Pending verification', 'Confirmed', 'Failed', 'Reversed'] }]}
    />
  ),
  ConsultantBills: () => (
    <CrudModulePage title="Consultant Bills & Payables" subtitle="Only architect-appointed consultant bills represent practice liabilities." table={db.consultantBills} entityType="Consultant Bill" refPrefix="CBL" refField="billRef" projectScoped
      columns={[{ key: 'billRef', header: 'Bill #', format: 'mono' }, { key: 'consultantName', header: 'Consultant' }, { key: 'projectName', header: 'Project' }, { key: 'arrangement', header: 'Arrangement' }, { key: 'totalAmount', header: 'Total', format: 'currency' }, { key: 'outstandingAmount', header: 'Balance', format: 'currency' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'consultantName', label: 'Consultant', type: 'text', required: true }, { name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'arrangement', label: 'Arrangement', type: 'select', options: ['Architect-appointed consultant', 'Client-appointed consultant'] }, { name: 'totalAmount', label: 'Total Amount (INR)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Partially paid', 'Paid', 'Reversed'] }]}
    />
  ),
  ReimbursableExpenses: () => (
    <CrudModulePage title="Reimbursable Expenses" subtitle="Track pass-through client-reimbursable travel, printing, and statutory outlays." table={db.reimbursableExpenses} entityType="Expense" refPrefix="RMB" refField="expenseRef" projectScoped
      columns={[{ key: 'expenseRef', header: 'Ref #', format: 'mono' }, { key: 'projectName', header: 'Project' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'vendor', header: 'Vendor' }, { key: 'expenseDate', header: 'Date', format: 'date' }, { key: 'amount', header: 'Amount', format: 'currency' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'projectName', label: 'Project', type: 'text', required: true }, { name: 'clientName', label: 'Client', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text', defaultValue: 'Printing' }, { name: 'vendor', label: 'Vendor', type: 'text' }, { name: 'amount', label: 'Amount (INR)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Eligible for reimbursement', 'Invoiced', 'Recovered'] }]}
    />
  ),
  PracticeExpenses: () => (
    <CrudModulePage title="Practice Operating Expenses" subtitle="Studio rent, software subscriptions, utilities, printing, and overhead costs." table={db.practiceExpenses} entityType="Practice Expense" refPrefix="EXP" refField="expenseNumber"
      columns={[{ key: 'expenseNumber', header: 'Ref #', format: 'mono' }, { key: 'category', header: 'Category', format: 'badge' }, { key: 'vendor', header: 'Vendor' }, { key: 'expenseDate', header: 'Date', format: 'date' }, { key: 'totalAmount', header: 'Total (incl. GST)', format: 'currency' }, { key: 'paymentMethod', header: 'Method' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'category', label: 'Category', type: 'select', options: ['Office rent', 'Utilities', 'Software subscriptions', 'Printing', 'Travel', 'Equipment maintenance', 'Miscellaneous'] }, { name: 'vendor', label: 'Vendor', type: 'text', required: true }, { name: 'expenseDate', label: 'Date', type: 'date' }, { name: 'totalAmount', label: 'Total Amount (INR)', type: 'number', required: true }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Paid', 'Reversed'] }]}
    />
  ),
  Branches: () => (
    <CrudModulePage title="Studio Branches" subtitle="Multi-branch office directory for Poeage ArchStudio." table={db.branches} entityType="Branch"
      columns={[{ key: 'code', header: 'Code', format: 'mono' }, { key: 'name', header: 'Branch Name' }, { key: 'city', header: 'City' }, { key: 'managerName', header: 'Manager' }, { key: 'phone', header: 'Phone' }, { key: 'status', header: 'Status', format: 'status' }]}
      fields={[{ name: 'code', label: 'Code', type: 'text', required: true }, { name: 'name', label: 'Branch Name', type: 'text', required: true }, { name: 'city', label: 'City', type: 'text', required: true }, { name: 'managerName', label: 'Manager', type: 'text' }, { name: 'phone', label: 'Phone', type: 'text' }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] }]}
    />
  ),
};
