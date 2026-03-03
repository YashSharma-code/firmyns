import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Slider } from "@/components/ui/slider";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Plus, Clock, History } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import type { Tables } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";
import EmptyState from "@/components/shared/EmptyState";

const COLORS = ["hsl(221,83%,53%)", "hsl(142,71%,45%)", "hsl(38,92%,50%)", "hsl(262,83%,58%)", "hsl(0,84%,60%)", "hsl(200,70%,50%)", "hsl(320,70%,50%)", "hsl(180,60%,45%)"];
const EVENT_TYPES = [
  { value: "incorporation", label: "Incorporation" },
  { value: "founder_shares", label: "Founder Shares" },
  { value: "esop_pool_creation", label: "ESOP Pool Creation" },
  { value: "esop_grant", label: "ESOP Grant" },
  { value: "advisor_grant", label: "Advisor Grant" },
  { value: "vesting", label: "Vesting" },
  { value: "transfer", label: "Transfer" },
  { value: "funding_round", label: "Funding Round" },
  { value: "convertible_conversion", label: "Convertible Conversion" },
  { value: "buyback", label: "Buyback" },
];
const STAKEHOLDER_TYPES = [
  { value: "founder", label: "Founder" },
  { value: "investor", label: "Investor" },
  { value: "employee", label: "Employee" },
  { value: "advisor", label: "Advisor" },
  { value: "esop_pool", label: "ESOP Pool" },
  { value: "institution", label: "Institution" },
];

interface Props {
  events: Tables<"equity_events">[];
  onRefresh: () => void;
}

export default function OwnershipTimeline({ events, onRefresh }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    event_type: "founder_shares", event_date: "", stakeholder_name: "",
    stakeholder_type: "founder", shares_issued: "", shares_cancelled: "",
    share_price: "", percentage_change: "", notes: "",
  });

  // Date slider state
  const sortedEvents = useMemo(() => [...events].sort((a, b) => a.event_date.localeCompare(b.event_date)), [events]);
  const dates = useMemo(() => [...new Set(sortedEvents.map(e => e.event_date))].sort(), [sortedEvents]);
  const [dateIndex, setDateIndex] = useState<number>(dates.length - 1);
  const selectedDate = dates[Math.max(0, Math.min(dateIndex, dates.length - 1))] || new Date().toISOString().split("T")[0];

  // Calculate ownership at selected date
  const ownershipAtDate = useMemo(() => {
    const filtered = sortedEvents.filter(e => e.event_date <= selectedDate);
    const holders: Record<string, { shares: number; type: string }> = {};
    filtered.forEach(e => {
      if (!holders[e.stakeholder_name]) holders[e.stakeholder_name] = { shares: 0, type: e.stakeholder_type || "other" };
      holders[e.stakeholder_name].shares += (e.shares_issued || 0) - (e.shares_cancelled || 0);
    });
    const total = Object.values(holders).reduce((s, h) => s + Math.max(0, h.shares), 0);
    return Object.entries(holders)
      .filter(([, h]) => h.shares > 0)
      .map(([name, h]) => ({
        name,
        shares: h.shares,
        type: h.type,
        percentage: total > 0 ? Number(((h.shares / total) * 100).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.shares - a.shares);
  }, [sortedEvents, selectedDate]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("equity_events").insert({
      company_id: company.id,
      event_type: form.event_type,
      event_date: form.event_date,
      stakeholder_name: form.stakeholder_name,
      stakeholder_type: form.stakeholder_type,
      shares_issued: Number(form.shares_issued) || 0,
      shares_cancelled: Number(form.shares_cancelled) || 0,
      share_price: form.share_price ? Number(form.share_price) : null,
      percentage_change: form.percentage_change ? Number(form.percentage_change) : null,
      notes: form.notes || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Equity event recorded" });
    setForm({ event_type: "founder_shares", event_date: "", stakeholder_name: "", stakeholder_type: "founder", shares_issued: "", shares_cancelled: "", share_price: "", percentage_change: "", notes: "" });
    setOpen(false);
    onRefresh();
  };

  const eventBadgeColor = (type: string) => {
    const map: Record<string, string> = {
      incorporation: "bg-primary text-primary-foreground",
      founder_shares: "bg-chart-2 text-white",
      esop_pool_creation: "bg-chart-4 text-white",
      esop_grant: "bg-chart-5 text-white",
      advisor_grant: "bg-warning text-warning-foreground",
      funding_round: "bg-chart-1 text-white",
      buyback: "bg-destructive text-destructive-foreground",
    };
    return map[type] || "bg-secondary text-secondary-foreground";
  };

  const pieData = ownershipAtDate.map(h => ({ name: h.name, value: h.percentage }));

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <History className="h-4 w-4" />
          Event-driven equity ledger — ownership recalculated dynamically
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Record Event</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Record Equity Event</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Event Type *</Label>
                  <Select value={form.event_type} onValueChange={v => setForm(f => ({ ...f, event_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{EVENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Date *</Label><Input type="date" value={form.event_date} onChange={e => setForm(f => ({ ...f, event_date: e.target.value }))} required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Stakeholder Name *</Label><Input value={form.stakeholder_name} onChange={e => setForm(f => ({ ...f, stakeholder_name: e.target.value }))} required /></div>
                <div className="space-y-2">
                  <Label>Stakeholder Type</Label>
                  <Select value={form.stakeholder_type} onValueChange={v => setForm(f => ({ ...f, stakeholder_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STAKEHOLDER_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Shares Issued</Label><Input type="number" value={form.shares_issued} onChange={e => setForm(f => ({ ...f, shares_issued: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Shares Cancelled</Label><Input type="number" value={form.shares_cancelled} onChange={e => setForm(f => ({ ...f, shares_cancelled: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Share Price (₹)</Label><Input type="number" step="0.01" value={form.share_price} onChange={e => setForm(f => ({ ...f, share_price: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>% Change</Label><Input type="number" step="0.01" value={form.percentage_change} onChange={e => setForm(f => ({ ...f, percentage_change: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              </div>
              <Button type="submit" className="w-full">Record Event</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {events.length === 0 ? (
        <EmptyState icon={Clock} title="No equity events" description="Record incorporation, share issuance, funding rounds, and other events to build your ownership timeline." actionLabel="Record Event" onAction={() => setOpen(true)} />
      ) : (
        <>
          {/* Date Slider */}
          {dates.length > 1 && (
            <Card>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-medium">View ownership as of:</Label>
                  <Badge variant="outline" className="font-mono">{selectedDate}</Badge>
                </div>
                <Slider
                  value={[dateIndex >= 0 ? dateIndex : dates.length - 1]}
                  onValueChange={([v]) => setDateIndex(v)}
                  min={0}
                  max={dates.length - 1}
                  step={1}
                  className="mt-2"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                  <span>{dates[0]}</span>
                  <span>{dates[dates.length - 1]}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pie + Table side by side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {pieData.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Ownership at {selectedDate}</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}%`}>
                        {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip /><Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardHeader><CardTitle className="text-base">Shareholders at {selectedDate}</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow><TableHead>Stakeholder</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Shares</TableHead><TableHead className="text-right">%</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {ownershipAtDate.map(h => (
                      <TableRow key={h.name}>
                        <TableCell className="font-medium">{h.name}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize">{h.type}</Badge></TableCell>
                        <TableCell className="text-right font-mono">{h.shares.toLocaleString()}</TableCell>
                        <TableCell className="text-right font-mono">{h.percentage}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Chronological Event Log */}
          <Card>
            <CardHeader><CardTitle className="text-base">Equity Event Log</CardTitle></CardHeader>
            <CardContent>
              <div className="data-table-wrapper">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Event</TableHead>
                      <TableHead>Stakeholder</TableHead>
                      <TableHead className="text-right">Issued</TableHead>
                      <TableHead className="text-right">Cancelled</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedEvents.map(ev => (
                      <TableRow key={ev.id}>
                        <TableCell className="font-mono text-sm">{ev.event_date}</TableCell>
                        <TableCell><Badge className={eventBadgeColor(ev.event_type) + " text-[10px]"}>{ev.event_type.replace(/_/g, " ")}</Badge></TableCell>
                        <TableCell className="font-medium">{ev.stakeholder_name}</TableCell>
                        <TableCell className="text-right font-mono">{ev.shares_issued > 0 ? `+${ev.shares_issued.toLocaleString()}` : "—"}</TableCell>
                        <TableCell className="text-right font-mono">{ev.shares_cancelled > 0 ? `-${ev.shares_cancelled.toLocaleString()}` : "—"}</TableCell>
                        <TableCell className="text-right font-mono">{ev.share_price ? `₹${Number(ev.share_price).toLocaleString()}` : "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{ev.notes || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
