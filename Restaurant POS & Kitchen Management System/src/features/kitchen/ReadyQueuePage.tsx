import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Bell, CheckCircle2, Flame } from "lucide-react";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { markKOTLineServed } from "@/services/kitchen.service";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { elapsedMinutes } from "@/lib/utils";

export function ReadyQueuePage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const activeUserName = useAppStore((s) => s.activeUserName);

  const readyKots = useLiveQuery(async () => {
    const all = await db.kots.toArray();
    return all.filter(
      (k) =>
        (activeBranchId === "all" || k.branchId === activeBranchId) &&
        (k.status === "ready" || k.status === "partially_ready")
    );
  }, [activeBranchId]) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Ready to Serve Queue (Food Runner Pass)"
        description="Items prepared by the kitchen waiting to be delivered to guest tables."
      />
      {readyKots.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No ready items waiting at the pass"
          description="Items marked Ready on the Kitchen Display System will appear here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {readyKots.map((kot) => (
            <Card key={kot.id} className="border-[#15803D]/40 bg-[#15803D]/5">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="font-mono-num text-base">{kot.kotNumber}</CardTitle>
                  <StatusBadge status={kot.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {kot.tableNumber ? `Table ${kot.tableNumber}` : kot.orderType.toUpperCase()} • {kot.stationName} • Ready {elapsedMinutes(kot.readyAt ?? kot.createdAt)}m ago
                </p>
              </CardHeader>
              <CardContent className="space-y-2">
                {kot.lines
                  .filter((l) => l.status === "ready")
                  .map((line) => (
                    <div key={line.id} className="flex items-center justify-between rounded-lg bg-card border border-border px-3 py-2 text-xs">
                      <div>
                        <span className="font-mono-num font-bold text-primary mr-1.5">{line.quantity}×</span>
                        <span className="font-semibold">{line.itemName}</span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-7 text-xs"
                        onClick={async () => {
                          await markKOTLineServed(kot, line, activeUserName);
                          toast.success(`Served ${line.itemName}!`);
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Served
                      </Button>
                    </div>
                  ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function KitchenStationsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const stations = useLiveQuery(
    () =>
      db.kitchenStations
        .toArray()
        .then((s) => s.filter((x) => activeBranchId === "all" || x.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];
  const kots = useLiveQuery(() => db.kots.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kitchen Stations"
        description="Station routing queues, responsible chefs, and active ticket workload."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {stations.map((st) => {
          const active = kots.filter((k) => k.stationId === st.id && !["completed", "cancelled"].includes(k.status)).length;
          return (
            <Card key={st.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Flame className="h-4 w-4 text-primary" />
                    {st.name}
                  </CardTitle>
                  <StatusBadge status={st.status} />
                </div>
                <p className="text-xs text-muted-foreground">Code: {st.code} • Chef: {st.chefName}</p>
              </CardHeader>
              <CardContent className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Active Queue Tickets</span>
                <span className="font-mono-num text-lg font-bold text-primary">{active}</span>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
