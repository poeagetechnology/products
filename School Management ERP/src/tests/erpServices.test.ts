import { describe, expect, it } from 'vitest';
import {
  calculateAttendancePercentage,
  calculateLibraryFinePaise,
  computeGradeFromScheme,
  detectTimetableConflicts,
} from '@/services/erpServices';
import { csvEscape, formatINR, numberToWordsINR } from '@/config/regional';
import type { GradingScheme } from '@/types/erp';

const demoScheme: GradingScheme = {
  id: 'gs-test',
  name: 'Test Scale',
  description: 'Test',
  isDefault: true,
  status: 'Active',
  createdAt: '',
  updatedAt: '',
  bands: [
    { grade: 'A+', minPercent: 90, maxPercent: 100, gradePoint: 10, description: 'Outstanding', isPass: true },
    { grade: 'A', minPercent: 80, maxPercent: 89.99, gradePoint: 9, description: 'Excellent', isPass: true },
    { grade: 'B', minPercent: 60, maxPercent: 79.99, gradePoint: 7, description: 'Good', isPass: true },
    { grade: 'E', minPercent: 0, maxPercent: 59.99, gradePoint: 0, description: 'Review', isPass: false },
  ],
};

describe('ERP Domain Calculation Services', () => {
  it('calculates attendance percentage with weights and ignores unmarked', () => {
    const res = calculateAttendancePercentage([
      { status: 'Present' },
      { status: 'Late' },
      { status: 'Half Day' },
      { status: 'Absent' },
      { status: 'Not Marked' },
    ]);
    expect(res.eligible).toBe(4);
    expect(res.earned).toBe(2.5);
    expect(res.unmarked).toBe(1);
    expect(res.percentage).toBe(62.5);
  });

  it('computes grades accurately on boundary values', () => {
    expect(computeGradeFromScheme(100, demoScheme)).toBe('A+');
    expect(computeGradeFromScheme(90, demoScheme)).toBe('A+');
    expect(computeGradeFromScheme(89.99, demoScheme)).toBe('A');
    expect(computeGradeFromScheme(72, demoScheme)).toBe('B');
    expect(computeGradeFromScheme(45, demoScheme)).toBe('E');
  });

  it('calculates library overdue fines respecting grace days and cap', () => {
    expect(calculateLibraryFinePaise('2026-12-10', '2026-12-12', 2, 500, 20000)).toBe(0);
    expect(calculateLibraryFinePaise('2026-12-10', '2026-12-17', 2, 500, 20000)).toBe(2500);
    expect(calculateLibraryFinePaise('2026-01-01', '2026-12-01', 2, 500, 20000)).toBe(20000);
  });

  it('detects timetable conflicts for section, teacher, and classroom', () => {
    const existing = [
      { id: '1', dayOfWeek: 'Monday', periodNumber: 1, sectionId: 'sec-a', teacherId: 't-1', classroomId: 'rm-1' },
    ];
    const clashes = detectTimetableConflicts(existing, {
      dayOfWeek: 'Monday',
      periodNumber: 1,
      sectionId: 'sec-a',
      teacherId: 't-1',
      classroomId: 'rm-1',
    });
    expect(clashes).toHaveLength(3);
  });

  it('formats INR currency and words from integer paise', () => {
    expect(formatINR(1250000)).toContain('12,500');
    expect(numberToWordsINR(1250000)).toBe('Rupees Twelve Thousand Five Hundred Only');
  });

  it('protects CSV exports against formula injection', () => {
    expect(csvEscape('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(csvEscape('Hello, World')).toBe('"Hello, World"');
  });
});
