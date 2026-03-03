import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IndianRupee, Shield, CheckCircle2, Clock, AlertTriangle, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type TdsLedgerRow = Database["public"]["Tables"]["tds_ledger"]["Row"];
interface TdsLedgerWithVendor extends TdsLedgerRow {
  vendor?: { name: string } | null;
}

export default function TDSTracker() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [ledger, setLedger] = useState<TdsLedgerWithVendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterQuarter, setFilterQuarter] = useState("all");
  const [filterSection, setFilterSection] = useState("all");

  const load = useCallback(async () => {
    if (!company) return;
    const { data } = await supabase
      .from("tds_ledger")
      .select("*, vendor:contacts(name)")
      .eq("company_id", company.id)
      .order("payment_date", { ascending: false });
    setLedger((data ?? []) as TdsLedgerWithVendor[]);
    setLoading(false);
  }, [company]);

  useEffect(() => { load(); }, [load]);
  useRefetchOnFocus(load);

  const markDeposited = async (id: string) => {
    const { error } = await supabase.from("tds_ledger").update({
      deposited: true,
      deposited_date: new Date().toISOString().split("T")[0],
    }).eq("id", id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Marked as deposited" });
    load();
  };

  const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

  let filtered = ledger;
  if (filterQuarter !== "all") filtered = filtered.filter(l => l.quarter === filterQuarter);
  if (filterSection !== "all") filtered = filtered.filter(l => l.tds_section === filterSection);

  const totalDeducted = filtered.reduce((s, l) => s + Number(l.tds_amount || 0), 0);
  const totalDeposited = filtered.filter(l => l.deposited).reduce((s, l) => s + Number(l.tds_amount || 0), 0);
  const totalPending = totalDeducted - totalDeposited;
  const uniqueSections = [...new Set(ledger.map(l => l.tds_section))];
  const uniqueQuarters = [...new Set(ledger.map(l => l.quarter).filter(Boolean))];

  const pending = filtered.filter(l => !l.deposited);
  const deposited = filtered.filter(l => l.deposited);

  return (
    <div className="animate-fade-in">
      <PageHeader title="TDS Tracker" description="Auto-calculated TDS deductions from vendor payments" pageType="insight" />

      {/* Plain-language TDS summary */}
      {totalPending > 0 && (
        <Card className="mb-6 border-warning/30 bg-warning/5">
          <CardContent className="py-4 flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/10 shrink-0">
              <AlertTriangle className="h-5 w-5 text-warning" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">
                You owe {fmt(totalPending)} in TDS this quarter
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {pending.length} deduction(s) pending deposit. Late payment attracts 1.5%/month interest u/s 201(1A).
              </p>
            </div>
            <Button size="sm" variant="default" onClick={() => {
              const el = document.getElementById("pending-tds-tab");
              el?.click();
            }}>
              See Breakdown
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard title="Total TDS Deducted" value={fmt(totalDeducted)} icon={IndianRupee} />
        <StatCard title="TDS Deposited" value={fmt(totalDeposited)} icon={CheckCircle2} />
        <StatCard title="TDS Pending Deposit" value={fmt(totalPending)} icon={Clock} />
        <StatCard title="Entries" value={String(filtered.length)} icon={Shield} />
      </div>

      <Card className="mb-4">
        <CardContent className="py-3 flex flex-wrap items-center gap-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterSection} onValueChange={setFilterSection}>
            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Section" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sections</SelectItem>
              {uniqueSections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterQuarter} onValueChange={setFilterQuarter}>
            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Quarter" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Quarters</SelectItem>
              {uniqueQuarters.map(q => <SelectItem key={q!} value={q!}>{q}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : ledger.length === 0 ? (
        <EmptyState icon={Shield} title="No TDS entries yet" description="TDS is auto-calculated when payments are made to vendors with TDS applicable." />
      ) : (
        <Tabs defaultValue="pending">
          <TabsList>
            <TabsTrigger value="pending" id="pending-tds-tab">Pending Deposit ({pending.length})</TabsTrigger>
            <TabsTrigger value="deposited">Deposited ({deposited.length})</TabsTrigger>
          </TabsList>

          {[
            { key: "pending", data: pending },
            { key: "deposited", data: deposited },
          ].map(tab => (
            <TabsContent key={tab.key} value={tab.key} className="mt-4">
              {tab.data.length === 0 ? (
                <EmptyState icon={CheckCircle2} title={tab.key === "pending" ? "All TDS deposited!" : "No deposited entries"} description="" />
              ) : (
                <div className="data-table-wrapper">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Vendor</TableHead>
                        <TableHead>Section</TableHead>
                        <TableHead>Rate</TableHead>
                        <TableHead>Base Amount</TableHead>
                        <TableHead>TDS Amount</TableHead>
                        <TableHead>Payment Date</TableHead>
                        <TableHead>FY / Quarter</TableHead>
                        {tab.key === "pending" && <TableHead>Action</TableHead>}
                        {tab.key === "deposited" && <TableHead>Challan</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tab.data.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="font-medium">{entry.vendor?.name || "—"}</TableCell>
                          <TableCell><Badge variant="outline">{entry.tds_section}</Badge></TableCell>
                          <TableCell>{entry.tds_rate}%</TableCell>
                          <TableCell>{fmt(entry.base_amount)}</TableCell>
                          <TableCell className="font-medium">{fmt(entry.tds_amount)}</TableCell>
                          <TableCell>{entry.payment_date}</TableCell>
                          <TableCell className="text-xs">{entry.financial_year} · {entry.quarter}</TableCell>
                          {tab.key === "pending" && (
                            <TableCell>
                              <Button variant="ghost" size="sm" onClick={() => markDeposited(entry.id)}>
                                <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Deposit
                              </Button>
                            </TableCell>
                          )}
                          {tab.key === "deposited" && (
                            <TableCell className="text-xs text-muted-foreground">{entry.challan_number || "—"}</TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}