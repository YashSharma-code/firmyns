import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Plus, UserCog, Users2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";

const TYPES = [
  { value: "advisor", label: "Advisor" },
  { value: "mentor", label: "Mentor" },
  { value: "scientific_advisor", label: "Scientific Advisor" },
  { value: "board_observer", label: "Board Observer" },
];

interface ContributorRow {
  id: string; contributor_type: string; name: string; email: string | null;
  role_description: string | null; start_date: string | null; end_date: string | null;
  equity_percentage_promised: number | null; vesting_duration_months: number | null;
  vesting_frequency: string | null; cliff_months: number | null;
  vesting_start_date: string | null; is_active: boolean; notes: string | null;
}

interface Props {
  contributors: ContributorRow[];
  esopPoolShares: number;
  totalAdvisorEquity: number;
  onRefresh: () => void;
}

export default function AdvisorsTab({ contributors, esopPoolShares, totalAdvisorEquity, onRefresh }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    contributor_type: "advisor", name: "", email: "", role_description: "",
    start_date: "", end_date: "", equity_percentage_promised: "",
    vesting_duration_months: "24", vesting_frequency: "monthly",
    cliff_months: "0", vesting_start_date: "", notes: "",
  });

  const calcVesting = (c: ContributorRow) => {
    if (!c.vesting_start_date || !c.is_active) return { vestedPct: c.is_active ? 0 : 0, vestedEquity: 0, unvestedEquity: Number(c.equity_percentage_promised || 0) };
    const start = new Date(c.vesting_start_date).getTime();
    const now = c.is_active ? Date.now() : (c.end_date ? new Date(c.end_date).getTime() : Date.now());
    const months = Math.max(0, (now - start) / (30.44 * 24 * 60 * 60 * 1000));
    const cliff = Number(c.cliff_months || 0);
    const total = Number(c.vesting_duration_months || 24);
    if (months < cliff) return { vestedPct: 0, vestedEquity: 0, unvestedEquity: Number(c.equity_percentage_promised || 0) };
    const pct = Math.min((months / total) * 100, 100);
    const promised = Number(c.equity_percentage_promised || 0);
    return { vestedPct: pct, vestedEquity: (promised * pct) / 100, unvestedEquity: promised - (promised * pct) / 100 };
  };

  const enriched = useMemo(() => contributors.map(c => ({ ...c, ...calcVesting(c) })), [contributors]);
  const totalVested = enriched.reduce((s, c) => s + c.vestedEquity, 0);
  const totalUnvested = enriched.reduce((s, c) => s + c.unvestedEquity, 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("external_contributors").insert({
      company_id: company.id,
      contributor_type: form.contributor_type,
      name: form.name,
      email: form.email || null,
      role_description: form.role_description || null,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      equity_percentage_promised: Number(form.equity_percentage_promised) || 0,
      vesting_duration_months: Number(form.vesting_duration_months) || 24,
      vesting_frequency: form.vesting_frequency,
      cliff_months: Number(form.cliff_months) || 0,
      vesting_start_date: form.vesting_start_date || null,
      notes: form.notes || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Contributor added" });
    setForm({ contributor_type: "advisor", name: "", email: "", role_description: "", start_date: "", end_date: "", equity_percentage_promised: "", vesting_duration_months: "24", vesting_frequency: "monthly", cliff_months: "0", vesting_start_date: "", notes: "" });
    setOpen(false);
    onRefresh();
  };

  const toggleActive = async (id: string, current: boolean) => {
    const updates: Record<string, unknown> = { is_active: !current };
    if (current) updates.end_date = new Date().toISOString().split("T")[0];
    await supabase.from("external_contributors").update(updates).eq("id", id);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Advisors" value={String(contributors.length)} icon={Users2} />
        <StatCard title="Equity Granted" value={`${totalAdvisorEquity.toFixed(2)}%`} icon={UserCog} />
        <StatCard title="Vested" value={`${totalVested.toFixed(2)}%`} icon={UserCog} />
        <StatCard title="Unvested" value={`${totalUnvested.toFixed(2)}%`} icon={UserCog} />
      </div>

      {/* ESOP Pool Impact */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Advisor equity is allocated from the ESOP pool. Total advisor equity granted reduces available ESOP pool.</span>
            <Badge variant="outline">ESOP Pool: {esopPoolShares.toLocaleString()} shares</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Action */}
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Contributor</Button></DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Add External Contributor</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Type *</Label>
                  <Select value={form.contributor_type} onValueChange={v => setForm(f => ({ ...f, contributor_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Name *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Role Description</Label><Input value={form.role_description} onChange={e => setForm(f => ({ ...f, role_description: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Equity % Promised</Label><Input type="number" step="0.01" value={form.equity_percentage_promised} onChange={e => setForm(f => ({ ...f, equity_percentage_promised: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Vesting Start</Label><Input type="date" value={form.vesting_start_date} onChange={e => setForm(f => ({ ...f, vesting_start_date: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Cliff (months)</Label><Input type="number" value={form.cliff_months} onChange={e => setForm(f => ({ ...f, cliff_months: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Vesting (months)</Label><Input type="number" value={form.vesting_duration_months} onChange={e => setForm(f => ({ ...f, vesting_duration_months: e.target.value }))} /></div>
              </div>
              <div className="space-y-2"><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <Button type="submit" className="w-full">Add</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Table */}
      {contributors.length === 0 ? (
        <EmptyState icon={UserCog} title="No external contributors" description="Add advisors, mentors, scientific advisors, or board observers." actionLabel="Add" onAction={() => setOpen(true)} />
      ) : (
        <div className="space-y-4">
          {enriched.map(c => (
            <Card key={c.id}>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-sm text-muted-foreground">
                      <Badge variant="outline" className="capitalize mr-2">{c.contributor_type.replace(/_/g, " ")}</Badge>
                      {c.role_description && <span>{c.role_description} • </span>}
                      {c.email && <span>{c.email} • </span>}
                      {Number(c.equity_percentage_promised) > 0 && <span>{Number(c.equity_percentage_promised).toFixed(2)}% equity</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={c.is_active ? "default" : "secondary"}>{c.is_active ? "Active" : "Inactive"}</Badge>
                    <Switch checked={c.is_active} onCheckedChange={() => toggleActive(c.id, c.is_active)} />
                  </div>
                </div>
                {Number(c.equity_percentage_promised) > 0 && (
                  <>
                    <Progress value={c.vestedPct} className="h-2 mb-2" />
                    <div className="flex gap-4 text-xs text-muted-foreground">
                      <span>Vested: {c.vestedEquity.toFixed(3)}%</span>
                      <span>Unvested: {c.unvestedEquity.toFixed(3)}%</span>
                      {c.cliff_months > 0 && <span>Cliff: {c.cliff_months}mo</span>}
                      <span>Duration: {c.vesting_duration_months}mo</span>
                      <span>{c.vesting_frequency}</span>
                      {!c.is_active && <span className="text-destructive">Vesting stopped</span>}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
