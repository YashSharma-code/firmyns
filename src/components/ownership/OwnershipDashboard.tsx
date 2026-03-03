import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Download, Users, TrendingUp, Award, UserCog, FileText, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import StatCard from "@/components/shared/StatCard";

const COLORS = ["hsl(221,83%,53%)", "hsl(142,71%,45%)", "hsl(38,92%,50%)", "hsl(262,83%,58%)", "hsl(0,84%,60%)", "hsl(200,70%,50%)", "hsl(320,70%,50%)", "hsl(180,60%,45%)"];
const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

interface Props {
  events: any[];
  capEntries: any[];
  esops: any[];
  founders: any[];
  contributors: any[];
  instruments?: any[];
}

function calcVestedPct(start: string | null, cliff: number, total: number, isActive: boolean = true, endDate?: string | null) {
  if (!start) return 0;
  const end = isActive ? Date.now() : (endDate ? new Date(endDate).getTime() : Date.now());
  const months = (end - new Date(start).getTime()) / (30.44 * 24 * 60 * 60 * 1000);
  if (months < cliff) return 0;
  return Math.min((months / total) * 100, 100);
}

export default function OwnershipDashboard({ events, capEntries, esops, founders, contributors, instruments = [] }: Props) {
  const totalShares = capEntries.reduce((s, e) => s + Number(e.shares), 0);
  
  // ESOP Pool
  const esopPoolEntry = capEntries.find(e => e.shareholder_type === "esop_pool");
  const esopPoolShares = esopPoolEntry ? Number(esopPoolEntry.shares) : 0;
  const esopGrantedShares = esops.reduce((s, e) => s + Number(e.options_granted), 0);
  const esopRemaining = Math.max(0, esopPoolShares - esopGrantedShares);

  // Advisor equity
  const totalAdvisorEquity = contributors.reduce((s, c) => s + Number(c.equity_percentage_promised || 0), 0);
  const advisorVested = contributors.reduce((s, c) => {
    const pct = calcVestedPct(c.vesting_start_date, c.cliff_months || 0, c.vesting_duration_months || 24, c.is_active, c.end_date);
    return s + (Number(c.equity_percentage_promised || 0) * pct / 100);
  }, 0);

  // Convertible instruments
  const activeConvertibles = instruments.filter(i => i.status === "active");
  const totalConvertibleAmount = activeConvertibles.reduce((s, i) => s + Number(i.investment_amount || 0), 0);

  // Fully diluted: include all cap table + esop grants + advisor equity
  const fullyDiluted = useMemo(() => {
    const holders: Record<string, number> = {};
    capEntries.forEach(e => {
      if (e.shareholder_type !== "esop_pool") {
        holders[e.shareholder_name] = (holders[e.shareholder_name] || 0) + Number(e.percentage || 0);
      }
    });
    // Add ESOP granted as diluted
    const esopPct = esopPoolEntry ? Number(esopPoolEntry.percentage || 0) : 0;
    if (esopRemaining > 0 && esopPct > 0) {
      holders["ESOP Pool (Unallocated)"] = (esopRemaining / esopPoolShares) * esopPct;
    }
    esops.forEach(e => {
      holders[e.employee_name + " (ESOP)"] = (holders[e.employee_name + " (ESOP)"] || 0) + (Number(e.options_granted) / (totalShares || 1)) * 100;
    });
    contributors.forEach(c => {
      if (Number(c.equity_percentage_promised) > 0) {
        holders[c.name + " (Advisor)"] = Number(c.equity_percentage_promised);
      }
    });
    return Object.entries(holders).map(([name, pct]) => ({ name, value: Number(pct.toFixed(2)) })).sort((a, b) => b.value - a.value);
  }, [capEntries, esops, contributors, totalShares, esopPoolShares, esopRemaining]);

  // Vested ownership
  const vestedOwnership = useMemo(() => {
    const holders: Record<string, number> = {};
    capEntries.forEach(e => {
      if (e.shareholder_type !== "esop_pool") {
        // Founders vesting
        const founder = founders.find(f => f.founder_name === e.shareholder_name);
        if (founder) {
          const vPct = calcVestedPct(founder.vesting_start, founder.cliff_months, founder.vesting_months);
          holders[e.shareholder_name] = Number(e.percentage || 0) * vPct / 100;
        } else {
          holders[e.shareholder_name] = Number(e.percentage || 0);
        }
      }
    });
    esops.forEach(e => {
      const vPct = calcVestedPct(e.vesting_start, e.cliff_months, e.vesting_months);
      const vestedShares = Number(e.options_granted) * vPct / 100;
      holders[e.employee_name + " (ESOP)"] = (vestedShares / (totalShares || 1)) * 100;
    });
    contributors.forEach(c => {
      const vPct = calcVestedPct(c.vesting_start_date, c.cliff_months || 0, c.vesting_duration_months || 24, c.is_active, c.end_date);
      holders[c.name + " (Advisor)"] = Number(c.equity_percentage_promised || 0) * vPct / 100;
    });
    return Object.entries(holders).filter(([, v]) => v > 0.01).map(([name, pct]) => ({ name, value: Number(pct.toFixed(2)) })).sort((a, b) => b.value - a.value);
  }, [capEntries, founders, esops, contributors, totalShares]);

  const downloadCSV = (data: { name: string; value: number }[], filename: string) => {
    const csv = "Stakeholder,Percentage\n" + data.map(d => `"${d.name}",${d.value}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  const downloadEventHistory = () => {
    const sorted = [...events].sort((a, b) => a.event_date.localeCompare(b.event_date));
    const csv = "Date,Event Type,Stakeholder,Type,Shares Issued,Shares Cancelled,Share Price,Notes\n" +
      sorted.map(e => `${e.event_date},"${e.event_type}","${e.stakeholder_name}","${e.stakeholder_type || ""}",${e.shares_issued},${e.shares_cancelled},${e.share_price || ""},${(e.notes || "").replace(/"/g, '""')}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "cap-table-history.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard title="Total Shareholders" value={String(capEntries.filter(e => e.shareholder_type !== "esop_pool").length)} icon={Users} />
        <StatCard title="ESOP Pool Remaining" value={`${esopRemaining.toLocaleString()} shares`} icon={Award} />
        <StatCard title="Advisor Equity" value={`${totalAdvisorEquity.toFixed(2)}%`} icon={UserCog} />
        <StatCard title="Advisor Vested" value={`${advisorVested.toFixed(2)}%`} icon={TrendingUp} />
        <StatCard title="Active Convertibles" value={`${activeConvertibles.length} (${fmt(totalConvertibleAmount)})`} icon={FileText} />
      </div>

      {activeConvertibles.length > 0 && (
        <Alert className="border-warning/50 bg-warning/5">
          <AlertTriangle className="h-4 w-4 text-warning" />
          <AlertDescription className="text-sm">
            <strong>Future dilution expected from convertibles.</strong> {activeConvertibles.length} active SAFE/Note instrument(s) totaling {fmt(totalConvertibleAmount)} will convert on the next priced round. View the Convertibles tab for scenario simulation.
          </AlertDescription>
        </Alert>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Fully Diluted Ownership</CardTitle>
            <Button size="sm" variant="outline" onClick={() => downloadCSV(fullyDiluted, "fully-diluted-ownership.csv")}><Download className="mr-1.5 h-3 w-3" /> CSV</Button>
          </CardHeader>
          <CardContent>
            {fullyDiluted.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={fullyDiluted} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}%`}>
                    {fullyDiluted.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground">No data yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Vested Ownership</CardTitle>
            <Button size="sm" variant="outline" onClick={() => downloadCSV(vestedOwnership, "vested-ownership.csv")}><Download className="mr-1.5 h-3 w-3" /> CSV</Button>
          </CardHeader>
          <CardContent>
            {vestedOwnership.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={vestedOwnership} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}%`}>
                    {vestedOwnership.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground">No data yet.</p>}
          </CardContent>
        </Card>
      </div>

      {/* Reports */}
      <Card>
        <CardHeader><CardTitle className="text-base">Downloadable Reports</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button size="sm" variant="outline" onClick={downloadEventHistory}><Download className="mr-1.5 h-3 w-3" /> Cap Table History Report</Button>
            <Button size="sm" variant="outline" onClick={() => downloadCSV(fullyDiluted, "fully-diluted-ownership.csv")}><Download className="mr-1.5 h-3 w-3" /> Fully Diluted Report</Button>
            <Button size="sm" variant="outline" onClick={() => downloadCSV(vestedOwnership, "vested-ownership.csv")}><Download className="mr-1.5 h-3 w-3" /> Ownership Evolution Report</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
