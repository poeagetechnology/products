import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '@/database/db';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatEnergy, formatINR } from '@/utils/format';

export function ElectricityAssessmentsPage() {
  const assessments = useLiveQuery(() => db.electricityAssessments.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const [selectedId, setSelectedId] = useState<string>('');
  const active = assessments.find((a) => a.id === selectedId) || assessments[0];

  return (
    <div className="space-y-4">
      <DemoBanner message="All electricity consumption records are fictional and manually entered. Fixed charges are separated from variable energy rates." />
      <PageHeader
        title="Electricity Assessments"
        description="Analyze customer-reported 12-month historical electricity consumption in kWh and illustrative expenses."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Electricity Assessments' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Assessments ({assessments.length})</CardTitle>
            <CardDescription>Select a record to inspect monthly profile.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[520px] overflow-y-auto">
            {assessments.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className={`w-full text-left p-3 rounded-md border transition-colors ${
                  active?.id === a.id ? 'border-primary bg-primary/5' : 'hover:bg-secondary/50'
                }`}
              >
                <div className="flex justify-between text-xs">
                  <span className="font-mono-tech font-semibold text-primary">{a.refNumber}</span>
                  <span className="tabular-nums text-muted-foreground">{formatEnergy(a.avgMonthlyConsumptionKwh)}/mo</span>
                </div>
                <div className="text-sm font-medium text-foreground mt-0.5">{cusMap.get(a.customerId) || 'Customer'}</div>
                <div className="text-[11px] text-muted-foreground">{a.assessmentPeriod}</div>
              </button>
            ))}
          </CardContent>
        </Card>

        {active && (
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card><CardContent className="p-3.5"><div className="text-[11px] text-muted-foreground">Annual Usage</div><div className="font-heading text-lg font-semibold tabular-nums">{formatEnergy(active.totalConsumptionKwh)}</div></CardContent></Card>
              <Card><CardContent className="p-3.5"><div className="text-[11px] text-muted-foreground">Monthly Avg</div><div className="font-heading text-lg font-semibold tabular-nums">{formatEnergy(active.avgMonthlyConsumptionKwh)}</div></CardContent></Card>
              <Card><CardContent className="p-3.5"><div className="text-[11px] text-muted-foreground">Peak Month</div><div className="font-heading text-lg font-semibold tabular-nums">{formatEnergy(active.peakConsumptionKwh)}</div></CardContent></Card>
              <Card><CardContent className="p-3.5"><div className="text-[11px] text-muted-foreground">Recorded Expense</div><div className="font-heading text-lg font-semibold tabular-nums">{formatINR(active.totalExpensePaise)}</div></CardContent></Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>{cusMap.get(active.customerId)} — Monthly Consumption (kWh)</CardTitle>
                <CardDescription>Variable Rate: {formatINR(active.variableRatePaise, { showDecimals: true })}/kWh • Fixed Charges: {formatINR(active.fixedChargesPaise)}/mo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={active.monthlyRecords} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="kwh" name="Consumption (kWh)" fill="#1B5948" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
