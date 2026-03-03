import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, Plus, FileText, Calculator, ArrowRightLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";
import type { ConvertibleInstrument, CapTableEntry } from "@/types/domain";

const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

interface FundingRound {
  id: string;
  round_name: string;
}

interface EnrichedInstrument extends ConvertibleInstrument {
  accrued_interest: number;
  total_owed: number;
  is_matured: boolean;
}

interface Props {
  instruments: ConvertibleInstrument[];
  capEntries: CapTableEntry[];
  rounds: FundingRound[];
  onRefresh: () => void;
}

export default function ConvertiblesTab({ instruments, capEntries, rounds, onRefresh }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const [form, setForm] = useState({
    instrument_type: "safe", investor_name: "", investment_amount: "",
    valuation_cap: "", discount_percentage: "", investment_date: "",
    interest_rate: "", maturity_date: "", notes: "",
  });
  const [convertForm, setConvertForm] = useState({ round_id: "", share_price: "" });
  const [simForm, setSimForm] = useState({ valuation: "", raise: "" });

  // Accrued interest calc for convertible notes
  const enriched: EnrichedInstrument[] = useMemo(() => instruments.map(inst => {
    if (inst.instrument_type === "convertible_note" && inst.status === "active") {
      const principal = Number(inst.investment_amount || 0);
      const rate = Number(inst.interest_rate || 0) / 100;
      const investDate = inst.investment_date ? new Date(inst.investment_date) : new Date(inst.created_at);
      const years = Math.max(0, (Date.now() - investDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
      const accrued = principal * rate * years;
      const totalOwed = principal + accrued;
      const isMatured = !!(inst.maturity_date && new Date(inst.maturity_date) < new Date());
      return { ...inst, accrued_interest: accrued, total_owed: totalOwed, is_matured: isMatured };
    }
    return { ...inst, accrued_interest: 0, total_owed: Number(inst.investment_amount || 0), is_matured: false };
  }), [instruments]);

  const activeSafes = enriched.filter(i => i.instrument_type === "safe" && i.status === "active");
  const activeNotes = enriched.filter(i => i.instrument_type === "convertible_note" && i.status === "active");
  const converted = enriched.filter(i => i.status === "converted");
  const totalActiveAmount = [...activeSafes, ...activeNotes].reduce((s, i) => s + Number(i.investment_amount || 0), 0);
  const totalOwed = enriched.filter(i => i.status === "active").reduce((s, i) => s + i.total_owed, 0);
  const totalShares = capEntries.reduce((s, e) => s + Number(e.shares), 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("convertible_instruments").insert({
      company_id: company.id,
      instrument_type: form.instrument_type,
      investor_name: form.investor_name,
      investment_amount: Number(form.investment_amount) || 0,
      valuation_cap: form.valuation_cap ? Number(form.valuation_cap) : null,
      discount_percentage: Number(form.discount_percentage) || 0,
      investment_date: form.investment_date || null,
      interest_rate: form.instrument_type === "convertible_note" ? (Number(form.interest_rate) || 0) : 0,
      maturity_date: form.instrument_type === "convertible_note" && form.maturity_date ? form.maturity_date : null,
      notes: form.notes || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: `${form.instrument_type === "safe" ? "SAFE" : "Convertible Note"} added` });
    setForm({ instrument_type: "safe", investor_name: "", investment_amount: "", valuation_cap: "", discount_percentage: "", investment_date: "", interest_rate: "", maturity_date: "", notes: "" });
    setCreateOpen(false);
    onRefresh();
  };

  // Conversion engine
  const computeConversion = (inst: EnrichedInstrument, sharePrice: number) => {
    const amount = inst.total_owed || Number(inst.investment_amount || 0);
    const cap = Number(inst.valuation_cap || 0);
    const discount = Number(inst.discount_percentage || 0) / 100;
    const discountedPrice = sharePrice * (1 - discount);
    const capPrice = cap > 0 && totalShares > 0 ? cap / totalShares : Infinity;
    const conversionPrice = Math.min(
      capPrice < Infinity ? capPrice : discountedPrice,
      discountedPrice > 0 ? discountedPrice : (capPrice < Infinity ? capPrice : sharePrice)
    );
    const effectivePrice = Math.max(conversionPrice, 0.01);
    const shares = Math.floor(amount / effectivePrice);
    return { conversionPrice: effectivePrice, shares, method: capPrice <= discountedPrice ? "valuation_cap" : "discount" };
  };

  const handleConvert = async () => {
    if (!company || !convertForm.round_id || !convertForm.share_price) return;
    const sharePrice = Number(convertForm.share_price);
    const activeInstruments = enriched.filter(i => i.status === "active");
    if (activeInstruments.length === 0) { toast({ title: "No active instruments to convert", variant: "destructive" }); return; }

    for (const inst of activeInstruments) {
      const { conversionPrice, shares } = computeConversion(inst, sharePrice);
      // Update instrument
      await supabase.from("convertible_instruments").update({
        status: "converted",
        converted_at: new Date().toISOString(),
        converted_round_id: convertForm.round_id,
        converted_shares: shares,
        converted_share_price: conversionPrice,
      }).eq("id", inst.id);
      // Add to cap table
      await supabase.from("cap_table_entries").insert({
        company_id: company.id,
        shareholder_name: inst.investor_name,
        shareholder_type: "individual",
        share_type: "equity",
        shares,
        percentage: totalShares > 0 ? Number(((shares / (totalShares + shares)) * 100).toFixed(2)) : 0,
        investment_amount: inst.total_owed,
        funding_round_id: convertForm.round_id,
        date: new Date().toISOString().split("T")[0],
      });
      // Record equity event
      await supabase.from("equity_events").insert({
        company_id: company.id,
        event_type: "convertible_conversion",
        event_date: new Date().toISOString().split("T")[0],
        stakeholder_name: inst.investor_name,
        stakeholder_type: "investor",
        shares_issued: shares,
        share_price: conversionPrice,
        notes: `Converted ${inst.instrument_type === "safe" ? "SAFE" : "Note"} of ${fmt(inst.total_owed)} at ${fmt(conversionPrice)}/share`,
      });
    }
    toast({ title: `${activeInstruments.length} instrument(s) converted` });
    setConvertOpen(false);
    setConvertForm({ round_id: "", share_price: "" });
    onRefresh();
  };

  // Scenario simulator
  const simResults = useMemo(() => {
    if (!simForm.valuation || !simForm.raise) return null;
    const preMoneyVal = Number(simForm.valuation);
    const raiseAmount = Number(simForm.raise);
    const postMoneyVal = preMoneyVal + raiseAmount;
    const newInvestorPct = (raiseAmount / postMoneyVal) * 100;
    const pricePerShare = totalShares > 0 ? preMoneyVal / totalShares : 1;

    const conversions = enriched.filter(i => i.status === "active").map(inst => {
      const { conversionPrice, shares, method } = computeConversion(inst, pricePerShare);
      return { name: inst.investor_name, type: inst.instrument_type, amount: inst.total_owed, conversionPrice, shares, method };
    });
    const totalConvertedShares = conversions.reduce((s, c) => s + c.shares, 0);
    const newRoundShares = Math.floor(raiseAmount / pricePerShare);
    const postTotalShares = totalShares + totalConvertedShares + newRoundShares;

    // Existing holders dilution
    const existingPct = (totalShares / postTotalShares) * 100;
    const convertiblePct = (totalConvertedShares / postTotalShares) * 100;
    const newRoundPct = (newRoundShares / postTotalShares) * 100;

    return {
      preMoneyVal, raiseAmount, postMoneyVal, pricePerShare,
      conversions, totalConvertedShares, newRoundShares, postTotalShares,
      existingPct, convertiblePct, newRoundPct,
    };
  }, [simForm, enriched, totalShares]);

  // Fully diluted view (if all convertibles converted at hypothetical price)
  const fullyDilutedWarning = activeSafes.length + activeNotes.length > 0;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Active SAFEs" value={String(activeSafes.length)} icon={FileText} />
        <StatCard title="Active Notes" value={String(activeNotes.length)} icon={FileText} />
        <StatCard title="Total Active Amount" value={fmt(totalActiveAmount)} icon={Calculator} />
        <StatCard title="Total Owed (incl. interest)" value={fmt(totalOwed)} icon={Calculator} />
      </div>

      {fullyDilutedWarning && (
        <Card className="border-warning/50 bg-warning/5">
          <CardContent className="pt-5 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
            <div>
              <div className="font-medium text-sm">Future dilution expected from convertibles</div>
              <div className="text-xs text-muted-foreground">
                {activeSafes.length} SAFE(s) and {activeNotes.length} convertible note(s) will convert to equity on the next priced round.
                Use the Scenario Simulator to preview impact.
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conversion Deadline Alerts */}
      {enriched.filter(i => i.status === "active" && i.maturity_date).map(inst => {
        const daysUntil = Math.ceil((new Date(inst.maturity_date!).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
        if (daysUntil > 90) return null;
        return (
          <Card key={inst.id} className={`${daysUntil <= 0 ? "border-destructive/50 bg-destructive/5" : daysUntil <= 30 ? "border-warning/50 bg-warning/5" : "border-muted"}`}>
            <CardContent className="pt-4 pb-3 flex items-center gap-3">
              <AlertTriangle className={`h-4 w-4 shrink-0 ${daysUntil <= 0 ? "text-destructive" : "text-warning"}`} />
              <div className="text-sm">
                <span className="font-medium">{inst.investor_name}</span>'s {inst.instrument_type === "safe" ? "SAFE" : "Convertible Note"} (
                {fmt(Number(inst.investment_amount))}) {daysUntil <= 0 ? (
                  <Badge variant="destructive" className="text-[10px] ml-1">Matured {Math.abs(daysUntil)} days ago</Badge>
                ) : (
                  <Badge variant="secondary" className="text-[10px] ml-1">Converts in {daysUntil} days ({inst.maturity_date})</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 justify-end">
        <Dialog open={simOpen} onOpenChange={setSimOpen}>
          <DialogTrigger asChild><Button size="sm" variant="outline"><Calculator className="mr-1.5 h-4 w-4" /> Scenario Simulator</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Funding Scenario Simulator</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Pre-Money Valuation (₹)</Label><Input type="number" value={simForm.valuation} onChange={e => setSimForm(f => ({ ...f, valuation: e.target.value }))} placeholder="e.g. 50000000" /></div>
                <div className="space-y-2"><Label>Raise Amount (₹)</Label><Input type="number" value={simForm.raise} onChange={e => setSimForm(f => ({ ...f, raise: e.target.value }))} placeholder="e.g. 10000000" /></div>
              </div>
              {simResults && (
                <div className="space-y-4">
                  <Separator />
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div><div className="text-xs text-muted-foreground">Price/Share</div><div className="font-mono font-medium">{fmt(simResults.pricePerShare)}</div></div>
                    <div><div className="text-xs text-muted-foreground">Post-Money</div><div className="font-mono font-medium">{fmt(simResults.postMoneyVal)}</div></div>
                    <div><div className="text-xs text-muted-foreground">Post-Total Shares</div><div className="font-mono font-medium">{simResults.postTotalShares.toLocaleString()}</div></div>
                  </div>
                  <Separator />
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span>Existing holders</span><span className="font-mono">{simResults.existingPct.toFixed(2)}%</span></div>
                    <div className="flex justify-between"><span>Convertible investors</span><span className="font-mono">{simResults.convertiblePct.toFixed(2)}%</span></div>
                    <div className="flex justify-between"><span>New round investors</span><span className="font-mono">{simResults.newRoundPct.toFixed(2)}%</span></div>
                  </div>
                  {simResults.conversions.length > 0 && (
                    <>
                      <Separator />
                      <div className="text-xs font-medium text-muted-foreground">Convertible Breakdown</div>
                      <Table>
                        <TableHeader><TableRow><TableHead>Investor</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Conv. Price</TableHead><TableHead className="text-right">Shares</TableHead><TableHead>Method</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {simResults.conversions.map((c, i) => (
                            <TableRow key={i}>
                              <TableCell className="font-medium">{c.name}</TableCell>
                              <TableCell><Badge variant="outline" className="text-[10px] uppercase">{c.type === "safe" ? "SAFE" : "Note"}</Badge></TableCell>
                              <TableCell className="text-right font-mono">{fmt(c.amount)}</TableCell>
                              <TableCell className="text-right font-mono">{fmt(c.conversionPrice)}</TableCell>
                              <TableCell className="text-right font-mono">{c.shares.toLocaleString()}</TableCell>
                              <TableCell><Badge variant="secondary" className="text-[10px]">{c.method === "valuation_cap" ? "Cap" : "Discount"}</Badge></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {enriched.some(i => i.status === "active") && (
          <Dialog open={convertOpen} onOpenChange={setConvertOpen}>
            <DialogTrigger asChild><Button size="sm" variant="outline"><ArrowRightLeft className="mr-1.5 h-4 w-4" /> Convert All</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Convert Instruments to Equity</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <p className="text-sm text-muted-foreground">Convert all active SAFEs and Convertible Notes to equity shares using a priced round.</p>
                <div className="space-y-2">
                  <Label>Funding Round</Label>
                  <Select value={convertForm.round_id} onValueChange={v => setConvertForm(f => ({ ...f, round_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select round" /></SelectTrigger>
                    <SelectContent>{rounds.map(r => <SelectItem key={r.id} value={r.id}>{r.round_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Share Price (₹)</Label><Input type="number" step="0.01" value={convertForm.share_price} onChange={e => setConvertForm(f => ({ ...f, share_price: e.target.value }))} /></div>
                {convertForm.share_price && (
                  <div className="border rounded p-3 space-y-1 text-sm">
                    <div className="font-medium text-xs text-muted-foreground mb-2">Preview</div>
                    {enriched.filter(i => i.status === "active").map(inst => {
                      const { conversionPrice, shares, method } = computeConversion(inst, Number(convertForm.share_price));
                      return (
                        <div key={inst.id} className="flex justify-between">
                          <span>{inst.investor_name} ({method === "valuation_cap" ? "Cap" : "Discount"})</span>
                          <span className="font-mono">{shares.toLocaleString()} shares @ {fmt(conversionPrice)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <Button onClick={handleConvert} className="w-full" disabled={!convertForm.round_id || !convertForm.share_price}>Convert All Instruments</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Instrument</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Add Convertible Instrument</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Type *</Label>
                  <Select value={form.instrument_type} onValueChange={v => setForm(f => ({ ...f, instrument_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="safe">SAFE</SelectItem>
                      <SelectItem value="convertible_note">Convertible Note</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Investor Name *</Label><Input value={form.investor_name} onChange={e => setForm(f => ({ ...f, investor_name: e.target.value }))} required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>{form.instrument_type === "convertible_note" ? "Principal Amount (₹)" : "Investment Amount (₹)"} *</Label><Input type="number" value={form.investment_amount} onChange={e => setForm(f => ({ ...f, investment_amount: e.target.value }))} required /></div>
                <div className="space-y-2"><Label>Investment Date</Label><Input type="date" value={form.investment_date} onChange={e => setForm(f => ({ ...f, investment_date: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Valuation Cap (₹)</Label><Input type="number" value={form.valuation_cap} onChange={e => setForm(f => ({ ...f, valuation_cap: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Discount %</Label><Input type="number" step="0.1" value={form.discount_percentage} onChange={e => setForm(f => ({ ...f, discount_percentage: e.target.value }))} /></div>
              </div>
              {form.instrument_type === "convertible_note" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Interest Rate (% p.a.)</Label><Input type="number" step="0.1" value={form.interest_rate} onChange={e => setForm(f => ({ ...f, interest_rate: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Maturity Date</Label><Input type="date" value={form.maturity_date} onChange={e => setForm(f => ({ ...f, maturity_date: e.target.value }))} /></div>
                </div>
              )}
              <div className="space-y-2"><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <Button type="submit" className="w-full">Add</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Instruments Table */}
      {instruments.length === 0 ? (
        <EmptyState icon={FileText} title="No convertible instruments" description="Add SAFEs or Convertible Notes to track pre-equity investments." actionLabel="Add" onAction={() => setCreateOpen(true)} />
      ) : (
        <Card>
          <CardHeader><CardTitle className="text-base">All Instruments</CardTitle></CardHeader>
          <CardContent>
            <div className="data-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Investor</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Cap</TableHead>
                    <TableHead className="text-right">Discount</TableHead>
                    <TableHead className="text-right">Interest</TableHead>
                    <TableHead className="text-right">Accrued</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Conv. Shares</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enriched.map(inst => (
                    <TableRow key={inst.id}>
                      <TableCell className="font-medium">{inst.investor_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {inst.instrument_type === "safe" ? "SAFE" : "Note"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(inst.investment_amount))}</TableCell>
                      <TableCell className="text-right font-mono">{inst.valuation_cap ? fmt(Number(inst.valuation_cap)) : "—"}</TableCell>
                      <TableCell className="text-right font-mono">{Number(inst.discount_percentage) > 0 ? `${inst.discount_percentage}%` : "—"}</TableCell>
                      <TableCell className="text-right font-mono">{Number(inst.interest_rate) > 0 ? `${inst.interest_rate}%` : "—"}</TableCell>
                      <TableCell className="text-right font-mono">{inst.accrued_interest > 0 ? fmt(inst.accrued_interest) : "—"}</TableCell>
                      <TableCell>
                        <Badge variant={inst.status === "active" ? "default" : inst.status === "converted" ? "secondary" : "destructive"} className="capitalize text-[10px]">
                          {inst.status}{inst.is_matured && inst.status === "active" ? " (matured)" : ""}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono">{inst.converted_shares && inst.converted_shares > 0 ? inst.converted_shares.toLocaleString() : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Converted History */}
      {converted.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Conversion History</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              {converted.map(inst => (
                <div key={inst.id} className="flex justify-between items-center border-b pb-2">
                  <div>
                    <span className="font-medium">{inst.investor_name}</span>
                    <span className="text-muted-foreground ml-2">
                      {inst.instrument_type === "safe" ? "SAFE" : "Note"} → {inst.converted_shares?.toLocaleString()} shares @ {inst.converted_share_price ? fmt(Number(inst.converted_share_price)) : "—"}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">{inst.converted_at ? new Date(inst.converted_at).toLocaleDateString() : ""}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
