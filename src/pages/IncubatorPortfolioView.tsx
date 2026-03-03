import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingDown, AlertTriangle, FileWarning, FileText,
  ChevronRight, Download, Eye, Clock, CheckCircle2,
  AlertCircle, Flame, IndianRupee, Target, ShieldAlert,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/shared/PageHeader";

/* ── static data ─────────────────────────────────────── */
const startup = {
  name: "Wattcycle Sustainable Solutions",
  sector: "CleanTech · EV Battery Recycling",
  stage: "Seed",
  metrics: {
    fundUtilization: 9.9,
    milestonesCompleted: 0,
    milestonesTotal: 6,
    milestonesDelayed: 2,
    complianceOverdue: 1,
    documentsUploaded: 0,
    documentsRequired: 28,
  },
  financials: {
    grantAmount: 100000000,
    received: 25000000,
    utilized: 9918000,
    burnRate: 9166000,
    runwayMonths: 2,
  },
  milestones: [
    { id: 1, name: "Team Onboarding", status: "delayed" as const },
    { id: 2, name: "Prototype v1", status: "delayed" as const },
    { id: 3, name: "Pilot Partnership", status: "upcoming" as const },
    { id: 4, name: "Field Testing", status: "upcoming" as const },
    { id: 5, name: "Regulatory Approval", status: "upcoming" as const },
    { id: 6, name: "Commercial Launch", status: "upcoming" as const },
  ],
  alerts: [
    { text: "Runway critically low — 2 months remaining", severity: "red" as const, icon: Flame },
    { text: "2 milestones delayed", severity: "red" as const, icon: Clock },
    { text: "CSR filing overdue — regulatory risk", severity: "amber" as const, icon: ShieldAlert },
    { text: "0 documents uploaded — audit risk", severity: "amber" as const, icon: FileWarning },
  ],
};

function formatINR(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(0)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

/* ── metric card ─────────────────────────────────────── */
function MetricTile({ label, value, sub, color, progress: pct }: {
  label: string; value: string; sub?: string; color: "red" | "amber" | "green" | "blue"; progress?: number;
}) {
  const ring = {
    red: "border-destructive/30 bg-destructive/5",
    amber: "border-warning/30 bg-warning/5",
    green: "border-success/30 bg-success/5",
    blue: "border-primary/30 bg-primary/5",
  }[color];

  const barColor = {
    red: "[&>div]:bg-destructive",
    amber: "[&>div]:bg-warning",
    green: "[&>div]:bg-success",
    blue: "[&>div]:bg-primary",
  }[color];

  return (
    <div className={cn("rounded-xl border-2 p-4 transition-all", ring)}>
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground font-display tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      {pct !== undefined && (
        <Progress value={pct} className={cn("mt-2.5 h-1.5", barColor)} />
      )}
    </div>
  );
}

/* ── milestone timeline ──────────────────────────────── */
function MilestoneTimeline({ milestones }: { milestones: typeof startup.milestones }) {
  const [hovered, setHovered] = useState<number | null>(null);

  const dotColor = (s: string) => {
    if (s === "completed") return "bg-success border-success/40";
    if (s === "delayed") return "bg-destructive border-destructive/40";
    return "bg-muted-foreground/30 border-muted-foreground/20";
  };

  return (
    <div className="relative flex items-center justify-between px-2">
      {/* connector line */}
      <div className="absolute left-6 right-6 top-1/2 h-0.5 -translate-y-1/2 bg-border" />
      {milestones.map((m, i) => (
        <Tooltip key={m.id} open={hovered === i}>
          <TooltipTrigger asChild>
            <button
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered(hovered === i ? null : i)}
              className="relative z-10 flex flex-col items-center gap-1.5 focus:outline-none"
            >
              <span className={cn(
                "h-5 w-5 rounded-full border-[3px] transition-transform duration-200",
                dotColor(m.status),
                hovered === i && "scale-125"
              )} />
              <span className="text-[10px] text-muted-foreground font-medium max-w-[70px] text-center leading-tight hidden sm:block">
                {m.name}
              </span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">
            <p className="font-semibold">{m.name}</p>
            <p className="capitalize text-muted-foreground">{m.status}</p>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

/* ── page ─────────────────────────────────────────────── */
export default function IncubatorPortfolioView() {
  const navigate = useNavigate();
  const s = startup;
  const m = s.metrics;
  const f = s.financials;

  const utilizationColor = m.fundUtilization < 15 ? "amber" : m.fundUtilization < 50 ? "blue" : "green";
  const milestoneColor = m.milestonesDelayed > 0 ? "red" : m.milestonesCompleted === m.milestonesTotal ? "green" : "blue";
  const complianceColor = m.complianceOverdue > 0 ? "red" : "green";
  const docsColor = m.documentsUploaded === 0 ? "red" : m.documentsUploaded < m.documentsRequired ? "amber" : "green";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <PageHeader
        title="Portfolio Overview"
        description="Green Innovation Center — Incubator Monitoring"
        pageType="insight"
      />

      {/* ── Startup Card ── */}
      <Card className="overflow-hidden border-0 shadow-lg">
        {/* Card header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b bg-gradient-to-r from-primary/5 via-transparent to-chart-4/5 px-6 py-4">
          <div>
            <h2 className="text-lg font-display font-bold text-foreground">{s.name}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{s.sector} · {s.stage} Stage</p>
          </div>
          <Badge variant="outline" className="self-start border-destructive/40 text-destructive text-xs font-medium gap-1">
            <AlertTriangle className="h-3 w-3" /> Needs Attention
          </Badge>
        </div>

        <CardContent className="space-y-6 p-6">
          {/* Row 1 — Key metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricTile
              label="Fund Utilization"
              value={`${m.fundUtilization}%`}
              sub="of received funds"
              color={utilizationColor}
              progress={m.fundUtilization}
            />
            <MetricTile
              label="Milestones"
              value={`${m.milestonesCompleted}/${m.milestonesTotal}`}
              sub={`${m.milestonesDelayed} delayed`}
              color={milestoneColor}
              progress={(m.milestonesCompleted / m.milestonesTotal) * 100}
            />
            <MetricTile
              label="Compliance"
              value={`${m.complianceOverdue} overdue`}
              color={complianceColor}
            />
            <MetricTile
              label="Documents"
              value={`${m.documentsUploaded}/${m.documentsRequired}`}
              sub="uploaded"
              color={docsColor}
              progress={(m.documentsUploaded / m.documentsRequired) * 100}
            />
          </div>

          {/* Row 2 — Financial summary */}
          <div className="rounded-xl bg-muted/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Financial Summary</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: "Grant Amount", val: formatINR(f.grantAmount) },
                { label: "Received", val: formatINR(f.received) },
                { label: "Utilized", val: formatINR(f.utilized) },
                { label: "Burn Rate", val: `${formatINR(f.burnRate)}/mo` },
                {
                  label: "Runway",
                  val: `${f.runwayMonths} months`,
                  alert: f.runwayMonths <= 3,
                },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-[11px] text-muted-foreground">{item.label}</p>
                  <p className={cn(
                    "text-base font-bold tabular-nums font-display",
                    item.alert ? "text-destructive" : "text-foreground"
                  )}>
                    {item.val}
                    {item.alert && <Flame className="inline ml-1 h-3.5 w-3.5 text-destructive" />}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Row 3 — Milestone timeline */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Milestone Timeline</p>
            <MilestoneTimeline milestones={s.milestones} />
            <div className="flex items-center gap-4 mt-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-destructive" /> Delayed</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-success" /> Completed</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-muted-foreground/30" /> Upcoming</span>
            </div>
          </div>

          {/* Row 4 — Action items */}
          <div className="rounded-xl border border-destructive/20 bg-destructive/[0.03] p-4">
            <p className="text-xs font-semibold text-foreground mb-2.5 flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-destructive" />
              This startup needs attention:
            </p>
            <ul className="space-y-1.5">
              {s.alerts.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <a.icon className={cn(
                    "h-4 w-4 mt-0.5 shrink-0",
                    a.severity === "red" ? "text-destructive" : "text-warning"
                  )} />
                  <span className={cn(
                    "font-medium",
                    a.severity === "red" ? "text-destructive" : "text-warning"
                  )}>
                    {a.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Bottom actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="default"
              className="gap-2"
              onClick={() => navigate("/reports")}
            >
              <Eye className="h-4 w-4" /> View Full Details
            </Button>
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" /> Export Monthly Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
