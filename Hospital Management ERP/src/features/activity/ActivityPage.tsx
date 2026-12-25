import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { Card, CardContent, Input, Select } from '@/components/ui/FormControls';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const ActivityPage: React.FC = () => {
  const { selectedBranchId } = useAppContext();
  const [moduleFilter, setModuleFilter] = useState('all');
  const [search, setSearch] = useState('');

  const logs = useLiveQuery(
    () => db.activityLogs.orderBy('timestamp').reverse().limit(250).toArray(),
    [],
    []
  );

  if (!logs) return <LoadingSkeleton rows={5} />;

  const modules = Array.from(new Set(logs.map((l) => l.module)));
  const filtered = logs
    .filter((l) => selectedBranchId === 'all' || !l.branchId || l.branchId === selectedBranchId)
    .filter((l) => moduleFilter === 'all' || l.module === moduleFilter)
    .filter(
      (l) =>
        !search.trim() ||
        l.summary.toLowerCase().includes(search.toLowerCase()) ||
        l.recordReference.toLowerCase().includes(search.toLowerCase()) ||
        l.demoUser.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Activity History (Local Demonstration Log)"
        description="Local browser activity history for demonstration traceability. Not tamper-proof or legally compliant production audit logging."
      />

      <div className="flex flex-wrap gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by reference, user, summary..."
          className="w-64 text-xs"
        />
        <Select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="w-44 text-xs">
          <option value="all">All Modules</option>
          {modules.map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
      </div>

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Timestamp</th>
                <th className="py-2 text-left">Module</th>
                <th className="py-2 text-left">Action</th>
                <th className="py-2 text-left">Reference</th>
                <th className="py-2 text-left">Demo User</th>
                <th className="py-2 text-left">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {filtered.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 whitespace-nowrap">{l.timestamp.slice(0, 19).replace('T', ' ')}</td>
                  <td className="py-2 font-semibold text-primary">{l.module}</td>
                  <td className="py-2">{l.action}</td>
                  <td className="py-2 font-mono">{l.recordReference}</td>
                  <td className="py-2">{l.demoUser}</td>
                  <td className="py-2">{l.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
