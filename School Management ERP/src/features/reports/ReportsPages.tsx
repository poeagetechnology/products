import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/export';
import { Button, Card, PageHeader, Select } from '@/components/ui/primitives';

export function ReportsCentrePage() {
  const runReport = async (type: string, format: 'csv' | 'excel' | 'pdf') => {
    let title = type;
    let headers: string[] = [];
    let rows: (string | number)[][] = [];

    if (type === 'students') {
      title = 'Student Master Register';
      const data = await db.students.toArray();
      headers = ['Admission No', 'Full Name', 'Gender', 'City', 'Status'];
      rows = data.map((s) => [s.admissionNo, s.fullName, s.gender ?? '', s.city, s.status]);
    } else if (type === 'fees') {
      title = 'Fee Demands & Balances Report';
      const data = await db.feeDemands.toArray();
      headers = ['Demand No', 'Installment', 'Due Date', 'Net (INR)', 'Paid (INR)', 'Balance (INR)', 'Status'];
      rows = data.map((d) => [d.demandNo, d.installmentName, d.dueDate, d.netPaise / 100, d.paidPaise / 100, d.balancePaise / 100, d.status]);
    } else if (type === 'employees') {
      title = 'Employee Register';
      const data = await db.employees.toArray();
      headers = ['Employee ID', 'Name', 'Type', 'Qualification', 'Status'];
      rows = data.map((e) => [e.employeeCode, e.fullName, e.employeeType, e.qualification, e.status]);
    } else if (type === 'library') {
      title = 'Library Book Catalogue';
      const data = await db.bookTitles.toArray();
      headers = ['Title', 'Author', 'Category', 'Language', 'Available', 'Total'];
      rows = data.map((b) => [b.title, b.author, b.category, b.language, b.availableCopies, b.totalCopies]);
    } else if (type === 'transport') {
      title = 'Transport Fleet Register';
      const data = await db.vehicles.toArray();
      headers = ['Code', 'Registration', 'Type', 'Driver', 'Capacity', 'Status'];
      rows = data.map((v) => [v.code, v.registrationNo, v.vehicleType, v.driverName, v.capacity, v.status]);
    } else {
      title = 'Inventory Stock Register';
      const data = await db.inventoryItems.toArray();
      headers = ['Code', 'Item Name', 'Category', 'Available Stock', 'Reorder Level', 'Unit Cost (INR)'];
      rows = data.map((i) => [i.code, i.name, i.category, i.availableStock, i.reorderLevel, i.unitCostPaise / 100]);
    }

    if (format === 'csv') exportToCSV(type, headers, rows);
    else if (format === 'excel') await exportToExcel(type, title, headers, rows);
    else await exportToPDF({ filename: type, title, headers, rows, watermark: 'DEMO REPORT' });
    toast.success(`Exported ${title} (${format.toUpperCase()}).`);
  };

  const catalog = [
    { id: 'students', name: 'Student Master Register', dept: 'Students', desc: 'All enrolled students, admission numbers, and statuses.' },
    { id: 'fees', name: 'Fee Demands & Outstanding Report', dept: 'Finance', desc: 'Billed, collected, and outstanding fee balances in INR.' },
    { id: 'employees', name: 'Employee & Teacher Register', dept: 'HR', desc: 'Complete teaching and non-teaching staff directory.' },
    { id: 'library', name: 'Library Catalogue Report', dept: 'Library', desc: 'Titles, categories, and physical copy availability.' },
    { id: 'transport', name: 'Transport Vehicle Register', dept: 'Transport', desc: 'Fleet capacities, drivers, and compliance reminders.' },
    { id: 'inventory', name: 'Inventory Stock Register', dept: 'Inventory', desc: 'Current stock quantities, reorder alerts, and unit costs.' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Reports & Analytics Centre" description="Export live IndexedDB records to CSV (formula-safe), Excel, or branded PDF." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {catalog.map((c) => (
          <Card key={c.id} className="p-4 flex flex-col justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase text-[#4338CA] dark:text-indigo-300">{c.dept}</span>
              <h3 className="text-sm font-bold mt-0.5">{c.name}</h3>
              <p className="text-xs text-[#64748B] mt-1">{c.desc}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => runReport(c.id, 'csv')}><Download className="h-3.5 w-3.5" /> CSV</Button>
              <Button size="sm" variant="outline" onClick={() => runReport(c.id, 'excel')}><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</Button>
              <Button size="sm" onClick={() => runReport(c.id, 'pdf')}><FileText className="h-3.5 w-3.5" /> PDF</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CustomReportBuilderPage() {
  const [dataset, setDataset] = useState<'students' | 'feeDemands' | 'employees' | 'libraryLoans'>('students');
  const students = useLiveQuery(() => db.students.limit(20).toArray(), []) ?? [];
  const feeDemands = useLiveQuery(() => db.feeDemands.limit(20).toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.limit(20).toArray(), []) ?? [];
  const loans = useLiveQuery(() => db.libraryLoans.limit(20).toArray(), []) ?? [];

  const getRows = () => {
    if (dataset === 'students') return { headers: ['Admission No', 'Name', 'City', 'Status'], rows: students.map((s) => [s.admissionNo, s.fullName, s.city, s.status]) };
    if (dataset === 'feeDemands') return { headers: ['Demand No', 'Installment', 'Balance (INR)', 'Status'], rows: feeDemands.map((d) => [d.demandNo, d.installmentName, d.balancePaise / 100, d.status]) };
    if (dataset === 'employees') return { headers: ['Code', 'Name', 'Type', 'Status'], rows: employees.map((e) => [e.employeeCode, e.fullName, e.employeeType, e.status]) };
    return { headers: ['Member', 'Issue Date', 'Due Date', 'Status'], rows: loans.map((l) => [l.memberName, l.issueDate, l.dueDate, l.status]) };
  };

  const { headers, rows } = getRows();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Custom Report Builder"
        description="Safe predefined dataset builder — no arbitrary SQL or restricted welfare fields exposed."
        actions={
          <Button size="sm" onClick={() => exportToCSV(`custom-${dataset}`, headers, rows)}>
            <Download className="h-3.5 w-3.5" /> Export Preview CSV
          </Button>
        }
      />
      <Card className="p-4 flex items-center gap-3">
        <span className="text-xs font-semibold">Select Dataset:</span>
        <Select value={dataset} onChange={(e) => setDataset(e.target.value as typeof dataset)} className="w-56">
          <option value="students">Students</option>
          <option value="feeDemands">Fee Demands</option>
          <option value="employees">Employees</option>
          <option value="libraryLoans">Library Loans</option>
        </Select>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#F8FAFC] dark:bg-[#0F172A] border-b">
              {headers.map((h) => <th key={h} className="p-3 font-semibold text-[#64748B]">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, ci) => <td key={ci} className="p-3">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
