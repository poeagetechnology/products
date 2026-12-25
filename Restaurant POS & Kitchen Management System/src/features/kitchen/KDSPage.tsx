import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, ChefHat, Clock, Flame, Volume2, VolumeX } from "lucide-react";
import { db, broadcastDataChange } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { consumeStockForOrderLine, deriveKOTStatus } from "@/services/kitchen.service";
import { formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import type { KitchenOrderTicket, KOTLine } from "@/types";

function TicketTimer({ startIso, warnMinutes = 15 }: { startIso: string; warnMinutes?: number }) {
  const [elapsed, setElapsed] = React.useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000))
  );
  React.useEffect(() => {
    const id = window.setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [startIso]);
  const delayed = elapsed >= warnMinutes * 60;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono-num text-[11px] font-bold ${
        delayed ? "bg-red-600 text-white animate-pulse" : "bg-black/25 text-amber-200"
      }`}
    >
      <Clock className="h-3 w-3" />
      {formatDuration(elapsed)}
    </span>
  );
}

const COLUMNS: Array<{ status: KitchenOrderTicket["status"][]; title: string; accent: string }> = [
  { status: ["new"], title: "New Tickets", accent: "border-t-blue-500" },
  { status: ["accepted"], title: "Accepted", accent: "border-t-purple-500" },
  { status: ["preparing"], title: "Preparing", accent: "border-t-amber-500" },
  { status: ["partially_ready", "ready"], title: "Ready to Serve", accent: "border-t-emerald-500" },
];

export function KDSPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const [stationId, setStationId] = React.useState("all");
  const [soundOn, setSoundOn] = React.useState(true);

  const stations = useLiveQuery(() => db.kitchenStations.where("branchId").equals(branchId).toArray(), [branchId]) ?? [];
  const kots = useLiveQuery(async () => {
    const all = await db.kots.toArray();
    return all
      .filter((k) => (activeBranchId === "all" || k.branchId === activeBranchId) && k.status !== "completed" && k.status !== "cancelled")
      .filter((k) => stationId === "all" || k.stationId === stationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [activeBranchId, stationId]) ?? [];

  const updateKOTStatus = async (kot: KitchenOrderTicket, nextStatus: KitchenOrderTicket["status"]) => {
    const now = new Date().toISOString();
    const updatedLines: KOTLine[] = kot.lines.map((l) => {
      if (l.status === "cancelled") return l;
      if (nextStatus === "preparing") return { ...l, status: "preparing", startedAt: l.startedAt ?? now };
      if (nextStatus === "ready") return { ...l, status: "ready", readyAt: l.readyAt ?? now };
      if (nextStatus === "completed") return { ...l, status: "served", servedAt: l.servedAt ?? now };
      return l;
    });

    await db.kots.update(kot.id, {
      status: nextStatus,
      lines: updatedLines,
      acceptedAt: nextStatus === "accepted" ? now : kot.acceptedAt,
      startedAt: nextStatus === "preparing" ? now : kot.startedAt,
      readyAt: nextStatus === "ready" ? now : kot.readyAt,
      completedAt: nextStatus === "completed" ? now : kot.completedAt,
      updatedAt: now,
    });

    const order = await db.orders.get(kot.orderId);
    if (order) {
      if (nextStatus === "preparing") {
        // Trigger idempotent recipe stock consumption on preparation start
        for (const kl of kot.lines) {
          const ol = order.lines.find((x) => x.id === kl.orderLineId);
          if (ol) await consumeStockForOrderLine(order, ol, kl.quantity);
        }
        await db.orders.update(order.id, { status: "in_preparation", updatedAt: now });
      } else if (nextStatus === "ready") {
        await db.orders.update(order.id, { status: "ready", updatedAt: now });
      }
    }

    broadcastDataChange("kitchen");
    broadcastDataChange("orders");
    toast.success(`${kot.kotNumber} → ${nextStatus.replace("_", " ").toUpperCase()}`);
  };

  const toggleLineReady = async (kot: KitchenOrderTicket, lineId: string) => {
    const now = new Date().toISOString();
    const nextLines: KOTLine[] = kot.lines.map((l) =>
      l.id === lineId
        ? { ...l, status: l.status === "ready" ? "preparing" : "ready", readyAt: now }
        : l
    );
    const derived = deriveKOTStatus(nextLines);
    await db.kots.update(kot.id, {
      lines: nextLines,
      status: derived,
      readyAt: derived === "ready" ? now : kot.readyAt,
      updatedAt: now,
    });
    broadcastDataChange("kitchen");
  };

  return (
    <div className="flex h-screen flex-col bg-[#121211] text-[#F5F3EF] overflow-hidden">
      {/* High-contrast KDS header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#302E2A] bg-[#1B1A18] px-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="text-zinc-200 hover:bg-white/10 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Admin
          </Button>
          <div className="flex items-center gap-2">
            <ChefHat className="h-5 w-5 text-[#FBBF24]" />
            <h1 className="font-heading text-base font-bold">Kitchen Display System</h1>
            <Badge variant="warning" className="font-mono-num">{kots.length} Active</Badge>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            className="h-8 w-[180px] bg-[#242320] border-[#403D38] text-white text-xs"
          >
            <option value="all">All Kitchen Stations</option>
            {stations.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/kitchen/ready")}
            className="text-emerald-300 hover:bg-white/10"
          >
            Ready Pass
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setSoundOn((v) => !v)}
            className="text-zinc-300 hover:bg-white/10"
            title="Sound preference (when browser allows playback)"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Columns */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 p-3 overflow-y-auto">
        {COLUMNS.map((col) => {
          const colKots = kots.filter((k) => col.status.includes(k.status));
          return (
            <section
              key={col.title}
              className={`flex flex-col rounded-xl border border-[#302E2A] bg-[#1B1A18] border-t-4 ${col.accent} overflow-hidden`}
            >
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#302E2A]">
                <span className="font-heading text-sm font-bold">{col.title}</span>
                <span className="rounded-full bg-[#302E2A] px-2 py-0.5 font-mono-num text-xs font-bold text-amber-300">
                  {colKots.length}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
                {colKots.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-500">
                    No tickets in {col.title.toLowerCase()}.
                  </div>
                ) : (
                  colKots.map((kot) => (
                    <article
                      key={kot.id}
                      className="rounded-xl border border-[#403D38] bg-[#242320] p-3 space-y-2.5 shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-num text-sm font-bold text-white">{kot.kotNumber}</span>
                            {kot.priority !== "normal" && (
                              <Badge variant="danger" className="text-[9px] uppercase">{kot.priority}</Badge>
                            )}
                            {kot.isSupplementary && (
                              <Badge variant="warning" className="text-[9px]">ADD-ON</Badge>
                            )}
                          </div>
                          <div className="text-xs text-amber-300 font-semibold mt-0.5">
                            {kot.tableNumber ? `Table ${kot.tableNumber}` : kot.orderType.toUpperCase()} • {kot.stationName}
                          </div>
                        </div>
                        <TicketTimer startIso={kot.createdAt} />
                      </div>

                      <div className="divide-y divide-[#302E2A] text-sm">
                        {kot.lines.map((line) => (
                          <button
                            key={line.id}
                            onClick={() => toggleLineReady(kot, line.id)}
                            className="flex w-full items-start justify-between gap-2 py-1.5 text-left hover:bg-white/5 rounded px-1 cursor-pointer"
                          >
                            <div className={line.status === "ready" ? "line-through text-emerald-400" : "text-zinc-100"}>
                              <span className="font-mono-num font-bold text-amber-300 mr-1.5">{line.quantity}×</span>
                              <span className="font-medium">{line.itemName}</span>
                              {line.variationName && <span className="text-xs text-zinc-400"> ({line.variationName})</span>}
                              {line.modifiers.length > 0 && (
                                <div className="text-[11px] text-amber-200/80 pl-5">
                                  + {line.modifiers.map((m) => m.optionName).join(", ")}
                                </div>
                              )}
                              {line.notes && <div className="text-[11px] text-red-300 pl-5 italic">{line.notes}</div>}
                            </div>
                            {line.status === "ready" && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />}
                          </button>
                        ))}
                      </div>

                      <div className="pt-1">
                        {kot.status === "new" && (
                          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="sm" onClick={() => updateKOTStatus(kot, "accepted")}>
                            Accept Ticket
                          </Button>
                        )}
                        {kot.status === "accepted" && (
                          <Button className="w-full bg-amber-500 hover:bg-amber-600 text-black font-semibold" size="sm" onClick={() => updateKOTStatus(kot, "preparing")}>
                            <Flame className="h-3.5 w-3.5" />
                            Start Preparation
                          </Button>
                        )}
                        {kot.status === "preparing" && (
                          <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" size="sm" onClick={() => updateKOTStatus(kot, "ready")}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark All Ready
                          </Button>
                        )}
                        {(kot.status === "ready" || kot.status === "partially_ready") && (
                          <Button className="w-full bg-zinc-700 hover:bg-zinc-600 text-white" size="sm" onClick={() => updateKOTStatus(kot, "completed")}>
                            Handed to Runner
                          </Button>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
