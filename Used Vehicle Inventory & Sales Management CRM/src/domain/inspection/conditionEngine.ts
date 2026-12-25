import type { ConditionGrade, InspectionChecklistItem } from '@/types/models';

export const DEFAULT_INSPECTION_TEMPLATE: Omit<InspectionChecklistItem, 'status'>[] = [
  // Exterior
  { id: 'ext-front-bumper', section: 'Exterior', label: 'Front bumper' },
  { id: 'ext-rear-bumper', section: 'Exterior', label: 'Rear bumper' },
  { id: 'ext-bonnet', section: 'Exterior', label: 'Bonnet & hood alignment' },
  { id: 'ext-roof', section: 'Exterior', label: 'Roof panel' },
  { id: 'ext-left-doors', section: 'Exterior', label: 'Left doors & handles' },
  { id: 'ext-right-doors', section: 'Exterior', label: 'Right doors & handles' },
  { id: 'ext-fenders', section: 'Exterior', label: 'Front & rear fenders' },
  { id: 'ext-boot', section: 'Exterior', label: 'Boot / tailgate' },
  { id: 'ext-windshield', section: 'Exterior', label: 'Windshield & wipers' },
  { id: 'ext-windows', section: 'Exterior', label: 'Side windows & mirrors' },
  { id: 'ext-paint', section: 'Exterior', label: 'Visible paint uniformity' },
  { id: 'ext-damage', section: 'Exterior', label: 'Dent & scratch observations' },
  // Interior
  { id: 'int-seats', section: 'Interior', label: 'Seat condition' },
  { id: 'int-dashboard', section: 'Interior', label: 'Dashboard condition' },
  { id: 'int-upholstery', section: 'Interior', label: 'Upholstery & floor mats' },
  { id: 'int-trim', section: 'Interior', label: 'Interior trim & roof liner' },
  { id: 'int-cluster', section: 'Interior', label: 'Instrument display observations' },
  { id: 'int-infotainment', section: 'Interior', label: 'Infotainment & audio' },
  { id: 'int-cleanliness', section: 'Interior', label: 'Cabin cleanliness & odour' },
  { id: 'int-ac', section: 'Interior', label: 'Air-conditioning observations' },
  // Mechanical
  { id: 'mech-engine', section: 'Mechanical', label: 'Reported engine concerns' },
  { id: 'mech-trans', section: 'Mechanical', label: 'Reported transmission concerns' },
  { id: 'mech-steering', section: 'Mechanical', label: 'Steering observations' },
  { id: 'mech-suspension', section: 'Mechanical', label: 'Suspension observations' },
  { id: 'mech-tyres', section: 'Mechanical', label: 'Tyre condition observations' },
  { id: 'mech-battery', section: 'Mechanical', label: 'Battery condition observation' },
  { id: 'mech-leaks', section: 'Mechanical', label: 'Visible fluid leaks' },
  { id: 'mech-warnings', section: 'Mechanical', label: 'Reported warning indications' },
  // Documentation
  { id: 'doc-ownership', section: 'Documentation', label: 'Seller ownership declaration (Demo)' },
  { id: 'doc-reg', section: 'Documentation', label: 'Registration document checklist' },
  { id: 'doc-insurance', section: 'Documentation', label: 'Insurance document checklist' },
  { id: 'doc-service', section: 'Documentation', label: 'Recorded service history availability' },
  { id: 'doc-finance', section: 'Documentation', label: 'Outstanding finance declaration' },
  { id: 'doc-keys', section: 'Documentation', label: 'Spare key availability' },
];

export interface CategoryWeights {
  exterior: number;
  interior: number;
  mechanical: number;
  documentation: number;
}

export const DEFAULT_CATEGORY_WEIGHTS: CategoryWeights = {
  exterior: 0.25,
  interior: 0.2,
  mechanical: 0.35,
  documentation: 0.2,
};

function scoreItemStatus(status: InspectionChecklistItem['status']): number | null {
  switch (status) {
    case 'Satisfactory Observation':
      return 100;
    case 'Attention Required':
      return 55;
    case 'Further Inspection Required':
      return 30;
    case 'Not Checked':
    default:
      return null;
  }
}

export interface ConditionAssessmentResult {
  completionPercent: number;
  checkedCount: number;
  totalCount: number;
  issueCount: number;
  uncheckedCount: number;
  categoryScores: {
    exterior: number;
    interior: number;
    mechanical: number;
    documentation: number;
  };
  overallScore: number;
  conditionGrade: ConditionGrade;
  label: string;
}

export function calculateConditionAssessment(
  items: InspectionChecklistItem[],
  weights: CategoryWeights = DEFAULT_CATEGORY_WEIGHTS
): ConditionAssessmentResult {
  const totalCount = items.length;
  if (totalCount === 0) {
    return {
      completionPercent: 0,
      checkedCount: 0,
      totalCount: 0,
      issueCount: 0,
      uncheckedCount: 0,
      categoryScores: { exterior: 0, interior: 0, mechanical: 0, documentation: 0 },
      overallScore: 0,
      conditionGrade: 'Incomplete',
      label: 'Assessment Incomplete',
    };
  }

  const sections = ['Exterior', 'Interior', 'Mechanical', 'Documentation'] as const;
  const scoresBySection: Record<string, number> = {};
  let checkedCount = 0;
  let issueCount = 0;

  for (const section of sections) {
    const sectionItems = items.filter((i) => i.section === section);
    const validScores: number[] = [];
    for (const item of sectionItems) {
      const s = scoreItemStatus(item.status);
      if (s !== null) {
        validScores.push(s);
        checkedCount++;
        if (item.status === 'Attention Required' || item.status === 'Further Inspection Required') {
          issueCount++;
        }
      }
    }
    scoresBySection[section] =
      validScores.length > 0
        ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length)
        : 0;
  }

  const completionPercent = Math.round((checkedCount / totalCount) * 100);
  const uncheckedCount = totalCount - checkedCount;
  const categoryScores = {
    exterior: scoresBySection.Exterior,
    interior: scoresBySection.Interior,
    mechanical: scoresBySection.Mechanical,
    documentation: scoresBySection.Documentation,
  };

  // Require at least 75% completion for a valid grade
  if (completionPercent < 75) {
    return {
      completionPercent,
      checkedCount,
      totalCount,
      issueCount,
      uncheckedCount,
      categoryScores,
      overallScore: 0,
      conditionGrade: 'Incomplete',
      label: 'Assessment Incomplete',
    };
  }

  const overallScore = Math.round(
    categoryScores.exterior * weights.exterior +
      categoryScores.interior * weights.interior +
      categoryScores.mechanical * weights.mechanical +
      categoryScores.documentation * weights.documentation
  );

  let conditionGrade: ConditionGrade = 'D';
  let label = 'Grade D — Significant Attention Required';
  if (overallScore >= 88) {
    conditionGrade = 'A';
    label = 'Grade A — Excellent Observed Condition';
  } else if (overallScore >= 72) {
    conditionGrade = 'B';
    label = 'Grade B — Good Observed Condition';
  } else if (overallScore >= 55) {
    conditionGrade = 'C';
    label = 'Grade C — Fair Observed Condition';
  }

  return {
    completionPercent,
    checkedCount,
    totalCount,
    issueCount,
    uncheckedCount,
    categoryScores,
    overallScore,
    conditionGrade,
    label,
  };
}
