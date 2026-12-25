import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { canViewProfitability } from '@/config/permissions';
import { calculateProjectProfitability } from '@/services/calculations/architecture';
import { DataTable } from '@/components/tables/DataTable';
import { Badge, Card, KPICard, PageHeader } from '@/components/ui/primitives';
import { formatINR, formatINRCompact, formatPercent } from '@/utils/format';

export const ProfitabilityPage: React.FC = () => {
  const activeRole = useAppStore((s) => s.activeRole);
  const allowed = canViewProfitability(activeRole);

  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const timesheets = useLiveQuery(() => db.timesheets.toArray(), []) ?? [];
  const consultantBills = useLiveQuery(() => db.consultantBills.toArray(), []) ?? [];
  const reimbursables = useLiveQuery(() => db.reimbursableExpenses.toArray(), []) ?? [];

  const rows = useMemo(() => {
    return projects.map((p) => {
      const pTs = timesheets.filter((t) => t.projectId === p.id && t.status === 'Approved');
      const labourCost = pTs.reduce((a, t) => a + t.workedHours * t.internalCostRateSnapshot, 0);
      const approvedHours = pTs.reduce((a, t) => a + t.workedHours, 0);
      // Only Architect-appointed consultant bills are practice liabilities/costs
      const consultantCost = consultantBills
        .filter((b) => b.projectId === p.id && b.arrangement === 'Architect-appointed consultant')
        .reduce((a, b) => a + b.feeAmount, 0);
      const directExp = reimbursables.filter((r) => r.projectId === p.id && !r.isEligible).reduce((a, r) => a + r.amount, 0);
      const estRemaining = Math.round(p.internalFeeBudget * Math.max(0, (100 - p.designProgress) / 100));

      const calc = calculateProjectProfitability({
        contractedFee: p.contractedProfessionalFee,
        approvedAdditionalServices: p.approvedAdditionalServices,
        recognizedLabourCost: labourCost,
        recognizedConsultantCost: consultantCost,
        recognizedDirectExpenses: directExp,
        estimatedRemainingCost: estRemaining,
        approvedHours: approvedHours || 1,
      });

      return {
        projectCode: p.projectCode,
        projectName: p.name,
        clientName: p.clientName,
        revisedFee: calc.revisedContractedFee,
        recognizedCost: calc.recognizedDirectCost,
        projectedFinalCost: calc.projectedFinalCost,
        projectedGrossProfit: calc.projectedGrossProfit,
        projectedMarginPct: calc.projectedGrossMarginPct,
        effectiveHourly: calc.effectiveHourlyRevenue,
        status: p.currentStage,
      };
    });
  }, [projects, timesheets, consultantBills, reimbursables]);

  if (!allowed) {
    return (
      <Card className="p-8 text-center space-y-2">
        <Badge variant="accent">Restricted View</Badge>
        <h2 className="text-lg font-semibold">Profitability Hidden for Current Demo Role</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          External client/consultant viewers and non-financial roles cannot view internal cost rates or project profitability.
        </p>
      </Card>
    );
  }

  const totalFee = rows.reduce((a, r) => a + r.revisedFee, 0);
  const totalCost = rows.reduce((a, r) => a + r.projectedFinalCost, 0);
  const totalProfit = totalFee - totalCost;
  const avgMargin = totalFee > 0 ? (totalProfit / totalFee) * 100 : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Architectural Project Profitability"
        subtitle="Strict separation of professional fee revenue from client construction budgets and pass-through costs."
        badge="Demo Accounting Policy"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard label="Revised Contracted Fees" value={formatINRCompact(totalFee)} sublabel="Base + approved additional services" accent="navy" />
        <KPICard label="Projected Final Cost" value={formatINRCompact(totalCost)} sublabel="Labour + practice-payable consultants" accent="warning" />
        <KPICard label="Projected Gross Profit" value={formatINRCompact(totalProfit)} sublabel="Excl. GST & client budgets" accent="success" />
        <KPICard label="Avg. Gross Margin" value={formatPercent(avgMargin)} sublabel="Portfolio-wide demonstration margin" accent="terracotta" />
      </div>

      <Card className="p-4">
        <h3 className="text-sm font-semibold mb-3">Top Projects: Fee Revenue vs Projected Cost (₹ Lakhs)</h3>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows.slice(0, 10).map((r) => ({
                code: r.projectCode,
                Fee: Math.round(r.revisedFee / 100000),
                Cost: Math.round(r.projectedFinalCost / 100000),
                Profit: Math.round(r.projectedGrossProfit / 100000),
              }))}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,113,125,0.18)" />
              <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#64717d' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64717d' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Fee" fill="#243b53" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Cost" fill="#b7812c" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Profit" fill="#36775e" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <DataTable
        data={rows}
        exportTitle="Project Profitability Report"
        columns={[
          { accessorKey: 'projectCode', header: 'Code', cell: ({ getValue }) => <Badge variant="mono">{getValue()}</Badge> },
          { accessorKey: 'projectName', header: 'Project' },
          { accessorKey: 'clientName', header: 'Client' },
          { accessorKey: 'revisedFee', header: 'Contracted Fee', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(getValue())}</span> },
          { accessorKey: 'recognizedCost', header: 'Recognized Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue())}</span> },
          { accessorKey: 'projectedGrossProfit', header: 'Projected Profit', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{formatINR(getValue())}</span> },
          { accessorKey: 'projectedMarginPct', header: 'Margin %', cell: ({ getValue }) => <Badge variant="accent">{formatPercent(getValue())}</Badge> },
          { accessorKey: 'status', header: 'Stage', cell: ({ getValue }) => <Badge variant="status">{getValue()}</Badge> },
        ]}
      />
    </div>
  );
};
