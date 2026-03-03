import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import RequiredFieldLabel from "@/components/shared/RequiredFieldLabel";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Users, Plus, TrendingUp, Award, Landmark, BarChart3, Clock, UserCog, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import NonDilutiveFundingTab from "@/components/ownership/NonDilutiveFundingTab";
import OwnershipTimeline from "@/components/ownership/OwnershipTimeline";
import AdvisorsTab from "@/components/ownership/AdvisorsTab";
import OwnershipDashboard from "@/components/ownership/OwnershipDashboard";
import ConvertiblesTab from "@/components/ownership/ConvertiblesTab";

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const COLORS = ["hsl(221,83%,53%)", "hsl(142,71%,45%)", "hsl(38,92%,50%)", "hsl(262,83%,58%)", "hsl(0,84%,60%)", "hsl(200,70%,50%)", "hsl(320,70%,50%)"];

export default function Ownership() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [capEntries, setCapEntries] = useState<any[]>([]);
  const [rounds, setRounds] = useState<any[]>([]);
  const [founders, setFounders] = useState<any[]>([]);
  const [esops, setEsops] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [contributors, setContributors] = useState<any[]>([]);
  const [instruments, setInstruments] = useState<any[]>([]);
  const [grantCount, setGrantCount] = useState(0);
  const [roundOpen, setRoundOpen] = useState(false);
  const [capOpen, setCapOpen] = useState(false);
  const [founderOpen, setFounderOpen] = useState(false);
  const [esopOpen, setEsopOpen] = useState(false);
  const [roundForm, setRoundForm] = useState({ round_name: "", round_type: "seed", date: "", pre_money_valuation: "", amount_raised: "", notes: "" });
  const [capForm, setCapForm] = useState({ shareholder_name: "", shareholder_type: "founder", share_type: "equity", shares: "", percentage: "", investment_amount: "", funding_round_id: "", date: "" });
  const [founderForm, setFounderForm] = useState({ founder_name: "", role: "", equity_percent: "", vesting_start: "", cliff_months: "12", vesting_months: "48", vesting_schedule: "monthly", total_shares: "" });
  const [esopForm, setEsopForm] = useState({ employee_name: "", grant_date: "", options_granted: "", strike_price: "", vesting_start: "", cliff_months: "12", vesting_months: "48", vesting_schedule: "monthly" });

  const fetchAll = async () => {
    if (!company) return;
    const [c, r, f, e, gc, ev, ct, ci] = await Promise.all([
      supabase.from("cap_table_entries").select("*").eq("company_id", company.id).order("percentage", { ascending: false }),
      supabase.from("funding_rounds").select("*").eq("company_id", company.id).eq("is_non_dilutive", false).order("date", { ascending: false }),
      supabase.from("founder_agreements").select("*").eq("company_id", company.id),
      supabase.from("esop_grants").select("*").eq("company_id", company.id).order("grant_date", { ascending: false }),
      supabase.from("csr_grants").select("id", { count: "exact", head: true }).eq("company_id", company.id),
      supabase.from("equity_events").select("*").eq("company_id", company.id).order("event_date", { ascending: true }),
      supabase.from("external_contributors").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("convertible_instruments").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
    ]);
    setCapEntries(c.data ?? []);
    setRounds(r.data ?? []);
    setFounders(f.data ?? []);
    setEsops(e.data ?? []);
    setGrantCount(gc.count ?? 0);
    setEvents(ev.data ?? []);
    setContributors(ct.data ?? []);
    setInstruments(ci.data ?? []);
  };

  useEffect(() => { fetchAll(); }, [company]);

  const totalShares = capEntries.reduce((s, e) => s + Number(e.shares), 0);
  const totalInvestment = capEntries.reduce((s, e) => s + Number(e.investment_amount), 0);
  const pieData = capEntries.map(e => ({ name: e.shareholder_name, value: Number(e.percentage) }));

  const esopPoolEntry = capEntries.find(e => e.shareholder_type === "esop_pool");
  const esopPoolShares = esopPoolEntry ? Number(esopPoolEntry.shares) : 0;
  const totalAdvisorEquity = contributors.reduce((s, c) => s + Number(c.equity_percentage_promised || 0), 0);

  const calcVestedPercent = (start: string | null, cliff: number, total: number) => {
    if (!start) return 0;
    const months = (Date.now() - new Date(start).getTime()) / (30.44 * 24 * 60 * 60 * 1000);
    if (months < cliff) return 0;
    return Math.min((months / total) * 100, 100);
  };

  const createRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const pre = Number(roundForm.pre_money_valuation) || 0;
    const raised = Number(roundForm.amount_raised) || 0;
    const { error } = await supabase.from("funding_rounds").insert({
      company_id: company.id, round_name: roundForm.round_name, round_type: roundForm.round_type,
      date: roundForm.date || null, pre_money_valuation: pre, amount_raised: raised,
      post_money_valuation: pre + raised, notes: roundForm.notes || null, is_non_dilutive: false,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Round added" });
    setRoundForm({ round_name: "", round_type: "seed", date: "", pre_money_valuation: "", amount_raised: "", notes: "" });
    setRoundOpen(false); fetchAll();
  };

  const createCap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("cap_table_entries").insert({
      company_id: company.id, shareholder_name: capForm.shareholder_name, shareholder_type: capForm.shareholder_type,
      share_type: capForm.share_type, shares: Number(capForm.shares) || 0, percentage: Number(capForm.percentage) || 0,
      investment_amount: Number(capForm.investment_amount) || 0, funding_round_id: capForm.funding_round_id || null, date: capForm.date || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Shareholder added" });
    setCapForm({ shareholder_name: "", shareholder_type: "founder", share_type: "equity", shares: "", percentage: "", investment_amount: "", funding_round_id: "", date: "" });
    setCapOpen(false); fetchAll();
  };

  const createFounder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("founder_agreements").insert({
      company_id: company.id, founder_name: founderForm.founder_name, role: founderForm.role || null,
      equity_percent: Number(founderForm.equity_percent) || 0, vesting_start: founderForm.vesting_start || null,
      cliff_months: Number(founderForm.cliff_months), vesting_months: Number(founderForm.vesting_months),
      vesting_schedule: founderForm.vesting_schedule, total_shares: Number(founderForm.total_shares) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Founder agreement added" });
    setFounderForm({ founder_name: "", role: "", equity_percent: "", vesting_start: "", cliff_months: "12", vesting_months: "48", vesting_schedule: "monthly", total_shares: "" });
    setFounderOpen(false); fetchAll();
  };

  const createEsop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("esop_grants").insert({
      company_id: company.id, employee_name: esopForm.employee_name, grant_date: esopForm.grant_date,
      options_granted: Number(esopForm.options_granted), strike_price: Number(esopForm.strike_price) || 0,
      vesting_start: esopForm.vesting_start || null, cliff_months: Number(esopForm.cliff_months),
      vesting_months: Number(esopForm.vesting_months), vesting_schedule: esopForm.vesting_schedule,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "ESOP grant added" });
    setEsopForm({ employee_name: "", grant_date: "", options_granted: "", strike_price: "", vesting_start: "", cliff_months: "12", vesting_months: "48", vesting_schedule: "monthly" });
    setEsopOpen(false); fetchAll();
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Ownership & Investment" description="Cap table, equity timeline, convertibles, funding rounds, advisors, and ESOPs" pageType="action" />
      <ActionPageHint />

      <Tabs defaultValue="dashboard">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="dashboard"><BarChart3 className="mr-1 h-3.5 w-3.5" />Dashboard</TabsTrigger>
          <TabsTrigger value="timeline"><Clock className="mr-1 h-3.5 w-3.5" />Timeline ({events.length})</TabsTrigger>
          <TabsTrigger value="captable">Cap Table ({capEntries.length})</TabsTrigger>
          <TabsTrigger value="convertibles"><FileText className="mr-1 h-3.5 w-3.5" />Convertibles ({instruments.length})</TabsTrigger>
          <TabsTrigger value="rounds">Rounds ({rounds.length})</TabsTrigger>
          <TabsTrigger value="grants">Non-Dilutive ({grantCount})</TabsTrigger>
          <TabsTrigger value="founders">Founders ({founders.length})</TabsTrigger>
          <TabsTrigger value="esop">ESOP ({esops.length})</TabsTrigger>
          <TabsTrigger value="advisors"><UserCog className="mr-1 h-3.5 w-3.5" />Advisors ({contributors.length})</TabsTrigger>
        </TabsList>

        {/* DASHBOARD */}
        <TabsContent value="dashboard" className="mt-4">
          <OwnershipDashboard events={events} capEntries={capEntries} esops={esops} founders={founders} contributors={contributors} instruments={instruments} />
        </TabsContent>

        {/* TIMELINE */}
        <TabsContent value="timeline" className="mt-4">
          <OwnershipTimeline events={events} onRefresh={fetchAll} />
        </TabsContent>

        {/* CAP TABLE */}
        <TabsContent value="captable" className="mt-4 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card><CardContent className="pt-5"><div className="text-sm text-muted-foreground">Total Shares</div><div className="text-2xl font-bold text-foreground mt-1">{totalShares.toLocaleString()}</div></CardContent></Card>
            <Card><CardContent className="pt-5"><div className="text-sm text-muted-foreground">Total Investment</div><div className="text-2xl font-bold text-foreground mt-1">{fmt(totalInvestment)}</div></CardContent></Card>
            <Card><CardContent className="pt-5"><div className="text-sm text-muted-foreground">Shareholders</div><div className="text-2xl font-bold text-foreground mt-1">{capEntries.length}</div></CardContent></Card>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {pieData.length > 0 && (
              <Card><CardHeader><CardTitle className="text-base">Ownership Distribution</CardTitle></CardHeader>
                <CardContent><ResponsiveContainer width="100%" height={300}>
                  <PieChart><Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}%`}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie><Tooltip /><Legend /></PieChart>
                </ResponsiveContainer></CardContent></Card>
            )}
            <div>
              <div className="flex justify-end mb-4">
                <Dialog open={capOpen} onOpenChange={setCapOpen}>
                  <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Shareholder</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add Shareholder</DialogTitle></DialogHeader>
                    <form onSubmit={createCap} className="space-y-4 pt-2">
                      <div className="space-y-2"><Label>Name *</Label><Input value={capForm.shareholder_name} onChange={e => setCapForm(f => ({ ...f, shareholder_name: e.target.value }))} required /></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2"><Label>Type</Label><Select value={capForm.shareholder_type} onValueChange={v => setCapForm(f => ({ ...f, shareholder_type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="founder">Founder</SelectItem><SelectItem value="individual">Individual</SelectItem><SelectItem value="institution">Institution</SelectItem><SelectItem value="esop_pool">ESOP Pool</SelectItem><SelectItem value="government">Government</SelectItem></SelectContent></Select></div>
                        <div className="space-y-2"><Label>Share Type</Label><Select value={capForm.share_type} onValueChange={v => setCapForm(f => ({ ...f, share_type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="equity">Equity</SelectItem><SelectItem value="preference">Preference</SelectItem><SelectItem value="esop">ESOP</SelectItem><SelectItem value="convertible_note">Convertible Note</SelectItem></SelectContent></Select></div>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-2"><Label>Shares</Label><Input type="number" value={capForm.shares} onChange={e => setCapForm(f => ({ ...f, shares: e.target.value }))} /></div>
                        <div className="space-y-2"><Label>% Holding</Label><Input type="number" step="0.01" value={capForm.percentage} onChange={e => setCapForm(f => ({ ...f, percentage: e.target.value }))} /></div>
                        <div className="space-y-2"><Label>Investment (₹)</Label><Input type="number" value={capForm.investment_amount} onChange={e => setCapForm(f => ({ ...f, investment_amount: e.target.value }))} /></div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2"><Label>Round</Label><Select value={capForm.funding_round_id} onValueChange={v => setCapForm(f => ({ ...f, funding_round_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{rounds.map(r => <SelectItem key={r.id} value={r.id}>{r.round_name}</SelectItem>)}</SelectContent></Select></div>
                        <div className="space-y-2"><Label>Date</Label><Input type="date" value={capForm.date} onChange={e => setCapForm(f => ({ ...f, date: e.target.value }))} /></div>
                      </div>
                      <Button type="submit" className="w-full">Add</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              {capEntries.length === 0 ? <EmptyState icon={Users} title="No shareholders" description="Build your cap table." actionLabel="Add" onAction={() => setCapOpen(true)} /> : (
                <div className="data-table-wrapper"><Table><TableHeader><TableRow><TableHead>Shareholder</TableHead><TableHead>Type</TableHead><TableHead>Shares</TableHead><TableHead className="text-right">%</TableHead><TableHead className="text-right">Investment</TableHead></TableRow></TableHeader>
                  <TableBody>{capEntries.map(e => (<TableRow key={e.id}><TableCell className="font-medium">{e.shareholder_name}</TableCell><TableCell><Badge variant="outline" className="capitalize">{e.shareholder_type}</Badge></TableCell><TableCell className="font-mono">{Number(e.shares).toLocaleString()}</TableCell><TableCell className="text-right font-mono">{Number(e.percentage).toFixed(2)}%</TableCell><TableCell className="text-right font-mono">{fmt(Number(e.investment_amount))}</TableCell></TableRow>))}</TableBody></Table></div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* FUNDING ROUNDS */}
        <TabsContent value="rounds" className="mt-4">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">Equity & priced rounds only. For grants, use the Non-Dilutive Funding tab.</p>
            <Dialog open={roundOpen} onOpenChange={setRoundOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Round</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Funding Round</DialogTitle></DialogHeader>
                <form onSubmit={createRound} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Round Name *</Label><Input value={roundForm.round_name} onChange={e => setRoundForm(f => ({ ...f, round_name: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Type</Label><Select value={roundForm.round_type} onValueChange={v => setRoundForm(f => ({ ...f, round_type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pre_seed">Pre-Seed</SelectItem><SelectItem value="seed">Seed</SelectItem><SelectItem value="series_a">Series A</SelectItem><SelectItem value="series_b">Series B</SelectItem><SelectItem value="bridge">Bridge</SelectItem><SelectItem value="debt">Debt</SelectItem></SelectContent></Select></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Pre-Money (₹)</Label><Input type="number" value={roundForm.pre_money_valuation} onChange={e => setRoundForm(f => ({ ...f, pre_money_valuation: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Amount Raised (₹)</Label><Input type="number" value={roundForm.amount_raised} onChange={e => setRoundForm(f => ({ ...f, amount_raised: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Date</Label><Input type="date" value={roundForm.date} onChange={e => setRoundForm(f => ({ ...f, date: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full">Add Round</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {rounds.length === 0 ? <EmptyState icon={TrendingUp} title="No funding rounds" description="Track equity investment rounds." actionLabel="Add" onAction={() => setRoundOpen(true)} /> : (
            <div className="data-table-wrapper"><Table><TableHeader><TableRow><TableHead>Round</TableHead><TableHead>Type</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Pre-Money</TableHead><TableHead className="text-right">Raised</TableHead><TableHead className="text-right">Post-Money</TableHead></TableRow></TableHeader>
              <TableBody>{rounds.map(r => (<TableRow key={r.id}><TableCell className="font-medium">{r.round_name}</TableCell><TableCell><Badge variant="outline" className="capitalize">{r.round_type?.replace("_", " ")}</Badge></TableCell><TableCell>{r.date || "—"}</TableCell><TableCell className="text-right font-mono">{fmt(Number(r.pre_money_valuation))}</TableCell><TableCell className="text-right font-mono">{fmt(Number(r.amount_raised))}</TableCell><TableCell className="text-right font-mono">{fmt(Number(r.post_money_valuation))}</TableCell></TableRow>))}</TableBody></Table></div>
          )}
        </TabsContent>

        {/* NON-DILUTIVE FUNDING */}
        <TabsContent value="grants" className="mt-4">
          <NonDilutiveFundingTab />
        </TabsContent>

        {/* FOUNDER VESTING */}
        <TabsContent value="founders" className="mt-4">
          <div className="flex justify-end mb-4">
            <Dialog open={founderOpen} onOpenChange={setFounderOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Founder</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Founder Agreement</DialogTitle></DialogHeader>
                <form onSubmit={createFounder} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Founder Name *</Label><Input value={founderForm.founder_name} onChange={e => setFounderForm(f => ({ ...f, founder_name: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Role</Label><Input value={founderForm.role} onChange={e => setFounderForm(f => ({ ...f, role: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Equity %</Label><Input type="number" step="0.01" value={founderForm.equity_percent} onChange={e => setFounderForm(f => ({ ...f, equity_percent: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Total Shares</Label><Input type="number" value={founderForm.total_shares} onChange={e => setFounderForm(f => ({ ...f, total_shares: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Vesting Start</Label><Input type="date" value={founderForm.vesting_start} onChange={e => setFounderForm(f => ({ ...f, vesting_start: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Cliff (months)</Label><Input type="number" value={founderForm.cliff_months} onChange={e => setFounderForm(f => ({ ...f, cliff_months: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Vesting (months)</Label><Input type="number" value={founderForm.vesting_months} onChange={e => setFounderForm(f => ({ ...f, vesting_months: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full">Add Founder</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {founders.length === 0 ? <EmptyState icon={Award} title="No founder agreements" description="Track founder vesting." actionLabel="Add" onAction={() => setFounderOpen(true)} /> : (
            <div className="space-y-4">{founders.map(f => {
              const vested = calcVestedPercent(f.vesting_start, f.cliff_months, f.vesting_months);
              return (
                <Card key={f.id}><CardContent className="pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <div><div className="font-medium">{f.founder_name}</div><div className="text-sm text-muted-foreground">{f.role || "Founder"} • {Number(f.equity_percent).toFixed(2)}%</div></div>
                    <Badge variant={vested >= 100 ? "default" : "secondary"}>{vested.toFixed(0)}% Vested</Badge>
                  </div>
                  <Progress value={vested} className="h-2" />
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    <span>Cliff: {f.cliff_months}mo</span><span>Total: {f.vesting_months}mo</span>
                    <span>Schedule: {f.vesting_schedule}</span><span>Shares: {Number(f.total_shares).toLocaleString()}</span>
                  </div>
                </CardContent></Card>
              );
            })}</div>
          )}
        </TabsContent>

        {/* ESOP */}
        <TabsContent value="esop" className="mt-4">
          <div className="flex justify-end mb-4">
            <Dialog open={esopOpen} onOpenChange={setEsopOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Grant ESOP</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Grant ESOP</DialogTitle></DialogHeader>
                <form onSubmit={createEsop} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Employee Name *</Label><Input value={esopForm.employee_name} onChange={e => setEsopForm(f => ({ ...f, employee_name: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Grant Date *</Label><Input type="date" value={esopForm.grant_date} onChange={e => setEsopForm(f => ({ ...f, grant_date: e.target.value }))} required /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Options Granted *</Label><Input type="number" value={esopForm.options_granted} onChange={e => setEsopForm(f => ({ ...f, options_granted: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Strike Price (₹)</Label><Input type="number" value={esopForm.strike_price} onChange={e => setEsopForm(f => ({ ...f, strike_price: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Vesting Start</Label><Input type="date" value={esopForm.vesting_start} onChange={e => setEsopForm(f => ({ ...f, vesting_start: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Cliff (months)</Label><Input type="number" value={esopForm.cliff_months} onChange={e => setEsopForm(f => ({ ...f, cliff_months: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Vesting (months)</Label><Input type="number" value={esopForm.vesting_months} onChange={e => setEsopForm(f => ({ ...f, vesting_months: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full">Grant</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {esops.length === 0 ? <EmptyState icon={Award} title="No ESOP grants" description="Track employee stock options." actionLabel="Grant" onAction={() => setEsopOpen(true)} /> : (
            <div className="data-table-wrapper"><Table><TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Grant Date</TableHead><TableHead>Options</TableHead><TableHead>Strike Price</TableHead><TableHead>Vested</TableHead><TableHead>Exercised</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{esops.map(e => {
                const vested = calcVestedPercent(e.vesting_start, e.cliff_months, e.vesting_months);
                const vestedOptions = Math.floor(Number(e.options_granted) * vested / 100);
                return (
                  <TableRow key={e.id}><TableCell className="font-medium">{e.employee_name}</TableCell><TableCell>{e.grant_date}</TableCell><TableCell className="font-mono">{Number(e.options_granted).toLocaleString()}</TableCell><TableCell className="font-mono">{fmt(Number(e.strike_price))}</TableCell><TableCell><div className="flex items-center gap-2"><Progress value={vested} className="w-16 h-2" /><span className="text-xs">{vestedOptions.toLocaleString()}</span></div></TableCell><TableCell className="font-mono">{Number(e.exercised).toLocaleString()}</TableCell><TableCell><Badge variant="outline" className="capitalize">{e.status}</Badge></TableCell></TableRow>
                );
              })}</TableBody></Table></div>
          )}
        </TabsContent>

        {/* CONVERTIBLES */}
        <TabsContent value="convertibles" className="mt-4">
          <ConvertiblesTab instruments={instruments} capEntries={capEntries} rounds={rounds} onRefresh={fetchAll} />
        </TabsContent>

        {/* ADVISORS */}
        <TabsContent value="advisors" className="mt-4">
          <AdvisorsTab contributors={contributors} esopPoolShares={esopPoolShares} totalAdvisorEquity={totalAdvisorEquity} onRefresh={fetchAll} />
        </TabsContent>

      </Tabs>
    </div>
  );
}
