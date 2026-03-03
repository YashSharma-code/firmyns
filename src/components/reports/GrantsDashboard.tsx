import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  IndianRupee, TrendingUp, AlertTriangle, CheckCircle2, Clock, FileCheck, ShieldCheck,
  Loader2, Landmark,
} from "lucide-react";

/* ─── helpers ─── */
const fmt = (n: number) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

const RISK_COLORS: Record<string, string> = {
  green: "hsl(var(--success))",
  amber: "hsl(var(--warning))",
  red: "hsl(var(--destructive))",
};

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--accent-foreground))",
  "hsl(var(--muted-foreground))",
];

const MS_STATUS_COLORS: Record<string, string> = {
  completed: "hsl(var(--success))",
  "on-track": "hsl(var(--primary))",
  "behind-schedule": "hsl(var(--warning))",
  "at-risk": "hsl(var(--destructive))",
  "not-started": "hsl(var(--muted-foreground))",
};

/* ─── types ─── */
interface Grant {
  id: string;
  grant_name: string;
  sanctioned_amount: number;
  status: string;
  funding_agency: string | null;
  start_date: string | null;
  end_date: string | null;
  uc_soe_status: string | null;
}

interface Tranche {
  id: string;
  grant_id: string;
  tranche_number: number;
  tranche_name: string | null;
  amount: number;
  received_date: string;
  expected_date: string | null;
  risk_status: string | null;
  proofs_required: number | null;
  proofs_uploaded: number | null;
  uc_soe_status: string | null;
  conditions_completed: number | null;
  conditions_total: number | null;
}

interface Milestone {
  id: string;
  title: string;
  status: string;
  completion_percent: number;
  due_date: string | null;
  grant_id: string | null;
  project_id: string;
}

export default function GrantsDashboard() {
  const { company } = useCompany();
  const [grants, setGrants] = useState<Grant[]>([]);
  const [tranches, setTranches] = useState<Tranche[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    const [gRes, tRes, mRes, eRes] = await Promise.all([
      supabase.from("csr_grants").select("id,grant_name,sanctioned_amount,status,funding_agency,start_date,end_date,uc_soe_status").eq("company_id", company.id),
      supabase.from("csr_tranches").select("*").eq("company_id", company.id).order("tranche_number"),
      supabase.from("milestones").select("id,title,status,completion_percent,due_date,grant_id,project_id").eq("company_id", company.id),
      supabase.from("expense_payments").select("id,amount,payment_date,project_id,budget_head_id,proof_document_id").eq("company_id", company.id).eq("is_voided", false),
    ]);
    setGrants((gRes.data as Grant[]) || []);
    setTranches((tRes.data as Tranche[]) || []);
    setMilestones((mRes.data as Milestone[]) || []);
    setExpenses(eRes.data || []);
    setLoading(false);
  }, [company]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  /* ─── derived data ─── */
  const totalSanctioned = grants.reduce((s, g) => s + g.sanctioned_amount, 0);
  const totalReceived = tranches.reduce((s, t) => s + t.amount, 0);
  const totalSpent = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const proofsDue = tranches.filter(t => (t.proofs_required || 0) > (t.proofs_uploaded || 0)).length;
  const atRiskTranches = tranches.filter(t => t.risk_status === "red").length;

  // Tranche utilization bar chart data
  const trancheBarData = tranches.map(t => ({
    name: t.tranche_name || `T${t.tranche_number}`,
    received: t.amount,
    risk: t.risk_status || "green",
  }));

  // Milestone status pie
  const msStatusCounts: Record<string, number> = {};
  milestones.forEach(m => {
    const st = m.status || "not-started";
    msStatusCounts[st] = (msStatusCounts[st] || 0) + 1;
  });
  const msPieData = Object.entries(msStatusCounts).map(([name, value]) => ({ name: name.replace(/-/g, " "), value }));

  // Proof compliance per tranche
  const proofData = tranches.map(t => ({
    name: t.tranche_name || `T${t.tranche_number}`,
    uploaded: t.proofs_uploaded || 0,
    required: t.proofs_required || 0,
    pct: t.proofs_required ? Math.round(((t.proofs_uploaded || 0) / t.proofs_required) * 100) : 100,
  }));

  const hasData = grants.length > 0;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Landmark className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="font-semibold text-lg mb-1">No grants recorded yet</h3>
        <p className="text-sm text-muted-foreground max-w-md">Add a CSR grant from the Projects workspace to see tranche utilization, milestones, and compliance proofs here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── KPI Row ── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KPI icon={IndianRupee} label="Sanctioned" value={fmt(totalSanctioned)} />
        <KPI icon={TrendingUp} label="Received" value={fmt(totalReceived)} sub={`${totalSanctioned ? Math.round((totalReceived / totalSanctioned) * 100) : 0}%`} />
        <KPI icon={TrendingUp} label="Utilized" value={fmt(totalSpent)} sub={`${totalReceived ? Math.round((totalSpent / totalReceived) * 100) : 0}%`} />
        <KPI icon={FileCheck} label="Proofs Due" value={String(proofsDue)} variant={proofsDue > 0 ? "warning" : "success"} />
        <KPI icon={AlertTriangle} label="At Risk" value={String(atRiskTranches)} variant={atRiskTranches > 0 ? "destructive" : "success"} />
      </div>

      {/* ── Charts Row ── */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Tranche Utilization Bar */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Tranche Utilization</CardTitle>
          </CardHeader>
          <CardContent>
            {trancheBarData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={trancheBarData} barSize={32}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => fmt(v)} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Bar dataKey="received" name="Amount Received" radius={[4, 4, 0, 0]}>
                    {trancheBarData.map((entry, i) => (
                      <Cell key={i} fill={RISK_COLORS[entry.risk] || RISK_COLORS.green} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No tranches recorded yet</p>
            )}
          </CardContent>
        </Card>

        {/* Milestone Progress Pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Milestone Status</CardTitle>
          </CardHeader>
          <CardContent>
            {msPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={msPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" nameKey="name" label={({ name, value }) => `${name} (${value})`}>
                    {msPieData.map((entry, i) => (
                      <Cell key={i} fill={MS_STATUS_COLORS[entry.name.replace(/ /g, "-")] || PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend verticalAlign="bottom" height={36} />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No milestones recorded yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Compliance Proofs Table ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Compliance Proofs by Tranche
          </CardTitle>
        </CardHeader>
        <CardContent>
          {proofData.length > 0 ? (
            <div className="space-y-3">
              {proofData.map((p, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-sm font-medium w-28 shrink-0 truncate">{p.name}</span>
                  <Progress value={p.pct} className="flex-1 h-2.5" />
                  <span className="text-xs text-muted-foreground w-20 text-right shrink-0">{p.uploaded}/{p.required} proofs</span>
                  {p.pct >= 100 ? (
                    <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))] shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-[hsl(var(--warning))] shrink-0" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No tranche proof requirements configured</p>
          )}
        </CardContent>
      </Card>

      {/* ── Milestones Detail ── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Milestone Progress</CardTitle>
        </CardHeader>
        <CardContent>
          {milestones.length > 0 ? (
            <div className="space-y-3">
              {milestones.map(m => (
                <div key={m.id} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium truncate">{m.title}</span>
                      <Badge variant="outline" className="text-[10px] capitalize shrink-0">{(m.status || "not-started").replace(/-/g, " ")}</Badge>
                    </div>
                    {m.due_date && <span className="text-xs text-muted-foreground">Due: {new Date(m.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
                  </div>
                  <div className="w-32 shrink-0 flex items-center gap-2">
                    <Progress value={m.completion_percent} className="h-2" />
                    <span className="text-xs font-medium w-8 text-right">{m.completion_percent}%</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No milestones recorded yet</p>
          )}
        </CardContent>
      </Card>

      {/* ── Grant Summary Cards ── */}
      <div>
        <h3 className="text-sm font-medium mb-3">Grant Summary</h3>
        <div className="grid md:grid-cols-2 gap-3">
          {grants.map(g => {
            const gTranches = tranches.filter(t => t.grant_id === g.id);
            const received = gTranches.reduce((s, t) => s + t.amount, 0);
            const pct = g.sanctioned_amount ? Math.round((received / g.sanctioned_amount) * 100) : 0;
            return (
              <Card key={g.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold text-sm">{g.grant_name}</h4>
                      {g.funding_agency && <p className="text-xs text-muted-foreground">{g.funding_agency}</p>}
                    </div>
                    <Badge variant="outline" className="capitalize text-[10px]">{g.status}</Badge>
                  </div>
                  <Separator className="my-2" />
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Sanctioned</p>
                      <p className="text-sm font-semibold">{fmt(g.sanctioned_amount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Received</p>
                      <p className="text-sm font-semibold">{fmt(received)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Utilization</p>
                      <p className="text-sm font-semibold">{pct}%</p>
                    </div>
                  </div>
                  <Progress value={pct} className="mt-2 h-1.5" />
                  {g.uc_soe_status && (
                    <p className="text-xs text-muted-foreground mt-2">UC/SOE: <span className="capitalize font-medium">{g.uc_soe_status}</span></p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── KPI Card ── */
function KPI({ icon: Icon, label, value, sub, variant }: {
  icon: any; label: string; value: string; sub?: string;
  variant?: "success" | "warning" | "destructive";
}) {
  const variantClass = variant === "destructive" ? "text-destructive" : variant === "warning" ? "text-[hsl(var(--warning))]" : variant === "success" ? "text-[hsl(var(--success))]" : "text-foreground";
  return (
    <Card>
      <CardContent className="p-3 flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`text-lg font-bold leading-tight ${variantClass}`}>{value}</p>
          {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
