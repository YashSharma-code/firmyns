import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import RequiredFieldLabel from "@/components/shared/RequiredFieldLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  IndianRupee, TrendingUp, TrendingDown, Wallet, BookOpen, Plus, Landmark,
  ArrowUpRight, ArrowDownRight, CheckCircle2, Clock, AlertTriangle, Link2,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from "recharts";
import { useToast } from "@/hooks/use-toast";
import BankStatementUpload from "@/components/finance/BankStatementUpload";
import ExpenseAssignment from "@/components/finance/ExpenseAssignment";
import { totalDepreciationForAssets } from "@/lib/depreciation";
import type { Tables } from "@/integrations/supabase/types";

export default function Finance() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Tables<"chart_of_accounts">[]>([]);
  const [bankAccounts, setBankAccounts] = useState<Tables<"bank_accounts">[]>([]);
  const [bankTxns, setBankTxns] = useState<Tables<"bank_transactions">[]>([]);
  const [expenses, setExpenses] = useState<{ id: string; amount: number; paid_amount: number; expense_date: string; due_date: string | null; status: string; gst_amount: number; gst_rate: number; description: string; vendor_id: string | null; is_voided: boolean }[]>([]);
  const [invoices, setInvoices] = useState<{ id: string; total_amount: number; gst_amount: number; taxable_value: number; invoice_date: string; due_date: string | null; status: string; gst_type: string | null; place_of_supply: string | null; is_voided: boolean; paid_amount: number; invoice_number: string | null; customer_id: string | null }[]>([]);
  const [invoicePayments, setInvoicePayments] = useState<{ id: string; amount: number; payment_date: string; invoice_id: string }[]>([]);
  const [payslips, setPayslips] = useState<{ id: string; gross: number; deductions: number; net_pay: number }[]>([]);
  const [coaOpen, setCoaOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [assignTxn, setAssignTxn] = useState<Tables<"bank_transactions"> | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [coaForm, setCoaForm] = useState({ account_code: "", account_name: "", account_type: "expense", description: "" });
  const [bankForm, setBankForm] = useState({ account_name: "", bank_name: "", account_number: "", ifsc: "", opening_balance: "" });

  const fetchAll = async () => {
    if (!company) return;
    const [coa, ba, bt, exp, inv, ip, ps] = await Promise.all([
      supabase.from("chart_of_accounts").select("*").eq("company_id", company.id).order("account_code"),
      supabase.from("bank_accounts").select("*").eq("company_id", company.id),
      supabase.from("bank_transactions").select("*").eq("company_id", company.id).order("transaction_date", { ascending: false }).limit(100),
      supabase.from("expenses").select("id, amount, paid_amount, expense_date, due_date, status, gst_amount, gst_rate, description, vendor_id, is_voided").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("invoices").select("id, total_amount, gst_amount, taxable_value, invoice_date, due_date, status, gst_type, place_of_supply, is_voided, paid_amount, invoice_number, customer_id").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("invoice_payments").select("id, amount, payment_date, invoice_id").eq("company_id", company.id).eq("is_voided", false),
      supabase.from("payslips").select("id, gross, deductions, net_pay").eq("company_id", company.id),
    ]);
    setAccounts(coa.data ?? []);
    setBankAccounts(ba.data ?? []);
    setBankTxns(bt.data ?? []);
    setExpenses(exp.data ?? []);
    setInvoices(inv.data ?? []);
    setInvoicePayments((ip.data ?? []) as { id: string; amount: number; payment_date: string; invoice_id: string }[]);
    setPayslips(ps.data ?? []);
  };

  useEffect(() => { fetchAll(); }, [company]);
  useRefetchOnFocus(fetchAll);

  const handleCreateCOA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("chart_of_accounts").insert({
      company_id: company.id, ...coaForm,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Account added" });
    setCoaForm({ account_code: "", account_name: "", account_type: "expense", description: "" });
    setCoaOpen(false);
    fetchAll();
  };

  const handleCreateBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("bank_accounts").insert({
      company_id: company.id,
      account_name: bankForm.account_name,
      bank_name: bankForm.bank_name || null,
      account_number: bankForm.account_number || null,
      ifsc: bankForm.ifsc || null,
      opening_balance: Number(bankForm.opening_balance) || 0,
      current_balance: Number(bankForm.opening_balance) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Bank account added" });
    setBankForm({ account_name: "", bank_name: "", account_number: "", ifsc: "", opening_balance: "" });
    setBankOpen(false);
    fetchAll();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  // P&L — accrual basis (booked amounts, not paid) to match Reports page
  const totalRevenue = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const totalExpensesBooked = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalPayroll = payslips.reduce((s, p) => s + Number(p.gross || 0), 0);

  // Fetch assets for depreciation (lazy — inline query since Finance page doesn't fetch them)
  const [assets, setAssets] = useState<{ id: string; purchase_value: number | null; purchase_date: string | null; useful_life_years: number | null; salvage_value: number | null }[]>([]);
  useEffect(() => {
    if (!company) return;
    supabase.from("assets").select("id, purchase_value, purchase_date, useful_life_years, salvage_value").eq("company_id", company.id).then(({ data }) => setAssets(data ?? []));
  }, [company]);

  const totalDepreciation = totalDepreciationForAssets(assets);
  const netPL = totalRevenue - totalExpensesBooked - totalPayroll - totalDepreciation;

  // Cashflow from bank transactions (credits = inflows, debits = outflows)
  const totalInflows = bankTxns.reduce((s, t) => s + Number(t.credit || 0), 0);
  const totalOutflows = bankTxns.reduce((s, t) => s + Number(t.debit || 0), 0);
  const netCashflow = totalInflows - totalOutflows;

  // GST
  const outputGST = invoices.reduce((s, i) => s + Number(i.gst_amount || 0), 0);
  const inputGST = expenses.reduce((s, e) => s + Number(e.gst_amount || 0), 0);

  // Receivables aging
  const today = new Date();
  const agingBuckets = { "0-30": 0, "31-60": 0, "61-90": 0, "90+": 0 };
  invoices.filter(i => i.status !== "paid").forEach(inv => {
    const dueDate = inv.due_date ? new Date(inv.due_date) : new Date(inv.invoice_date);
    const days = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
    const outstanding = Number(inv.total_amount) - Number(inv.paid_amount || 0);
    if (outstanding <= 0) return;
    if (days <= 30) agingBuckets["0-30"] += outstanding;
    else if (days <= 60) agingBuckets["31-60"] += outstanding;
    else if (days <= 90) agingBuckets["61-90"] += outstanding;
    else agingBuckets["90+"] += outstanding;
  });

  const totalReceivable = invoices.reduce((s, i) => s + Math.max(0, Number(i.total_amount) - Number(i.paid_amount || 0)), 0);
  const overdueReceivable = agingBuckets["90+"] + agingBuckets["61-90"] + agingBuckets["31-60"];
  const recentCollections = invoicePayments.filter(p => {
    const d = new Date(p.payment_date);
    return d >= new Date(Date.now() - 30 * 86400000);
  }).reduce((s, p) => s + Number(p.amount || 0), 0);

  // Reconciliation stats
  const reconciledCount = bankTxns.filter(t => t.is_reconciled).length;
  const unreconciledCount = bankTxns.filter(t => !t.is_reconciled).length;

  const accountTypes = ["asset", "liability", "equity", "income", "expense"];

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Finance & Accounting"
        description="Chart of accounts, P&L, cashflow, bank reconciliation, GST reports"
        pageType="action"
        actions={
          <div className="flex gap-2">
            <BankStatementUpload bankAccounts={bankAccounts} onComplete={fetchAll} />
            <Dialog open={bankOpen} onOpenChange={setBankOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline"><Landmark className="mr-1.5 h-4 w-4" /> Add Bank</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Bank Account</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateBank} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Account Name *</Label><Input value={bankForm.account_name} onChange={e => setBankForm(f => ({ ...f, account_name: e.target.value }))} required placeholder="Operating Account" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Bank Name</Label><Input value={bankForm.bank_name} onChange={e => setBankForm(f => ({ ...f, bank_name: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Account #</Label><Input value={bankForm.account_number} onChange={e => setBankForm(f => ({ ...f, account_number: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>IFSC</Label><Input value={bankForm.ifsc} onChange={e => setBankForm(f => ({ ...f, ifsc: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Opening Balance (₹)</Label><Input type="number" value={bankForm.opening_balance} onChange={e => setBankForm(f => ({ ...f, opening_balance: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full">Add Bank Account</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={coaOpen} onOpenChange={setCoaOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Account</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Chart of Account</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateCOA} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Account Code *</Label><Input value={coaForm.account_code} onChange={e => setCoaForm(f => ({ ...f, account_code: e.target.value }))} required placeholder="4000" /></div>
                    <div className="space-y-2">
                      <Label>Type *</Label>
                      <Select value={coaForm.account_type} onValueChange={v => setCoaForm(f => ({ ...f, account_type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {accountTypes.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2"><Label>Account Name *</Label><Input value={coaForm.account_name} onChange={e => setCoaForm(f => ({ ...f, account_name: e.target.value }))} required placeholder="Office Expenses" /></div>
                  <div className="space-y-2"><Label>Description</Label><Input value={coaForm.description} onChange={e => setCoaForm(f => ({ ...f, description: e.target.value }))} /></div>
                  <Button type="submit" className="w-full">Add Account</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <ActionPageHint />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard title="Net P&L" value={fmt(netPL)} subtitle={netPL >= 0 ? "Profit" : "Loss"} icon={netPL >= 0 ? TrendingUp : TrendingDown} />
        <StatCard title="Net Cashflow" value={fmt(netCashflow)} subtitle={`${fmt(totalInflows)} in / ${fmt(totalOutflows)} out`} icon={Wallet} />
        <StatCard title="GST Liability" value={fmt(outputGST - inputGST)} subtitle={`Output: ${fmt(outputGST)} | Input: ${fmt(inputGST)}`} icon={IndianRupee} />
        <StatCard title="Receivables" value={fmt(totalReceivable)} subtitle={overdueReceivable > 0 ? `${fmt(overdueReceivable)} overdue` : "All current"} icon={Clock} />
      </div>

      <Tabs defaultValue="pnl">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="pnl">P&L Statement</TabsTrigger>
          <TabsTrigger value="cashflow">Cashflow</TabsTrigger>
          <TabsTrigger value="coa">Chart of Accounts ({accounts.length})</TabsTrigger>
          <TabsTrigger value="bank">Bank Reconciliation</TabsTrigger>
          <TabsTrigger value="aging">Receivables Aging</TabsTrigger>
          <TabsTrigger value="gst">GST Reports</TabsTrigger>
        </TabsList>

        {/* P&L */}
        <TabsContent value="pnl" className="mt-4 space-y-4">
          {/* Plain-language summary */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="py-4">
              <p className="text-sm text-foreground">
                Your company earned <span className="font-semibold text-chart-2">{fmt(totalRevenue)}</span> in revenue,
                spent <span className="font-semibold text-destructive">{fmt(totalExpensesBooked + totalPayroll + Math.round(totalDepreciation))}</span> on expenses (operations, payroll, depreciation),
                resulting in a net <span className={`font-semibold ${netPL >= 0 ? "text-chart-2" : "text-destructive"}`}>{netPL >= 0 ? "profit" : "loss"} of {fmt(Math.abs(netPL))}</span>.
              </p>
            </CardContent>
          </Card>

          {/* Monthly Trend Chart */}
          {(() => {
            // Build month-over-month P&L data from expenses and invoices
            const monthMap: Record<string, { revenue: number; expenses: number; payroll: number }> = {};
            invoices.forEach(inv => {
              const m = inv.invoice_date?.slice(0, 7);
              if (!m) return;
              if (!monthMap[m]) monthMap[m] = { revenue: 0, expenses: 0, payroll: 0 };
              monthMap[m].revenue += Number(inv.total_amount || 0);
            });
            expenses.forEach(exp => {
              const m = exp.expense_date?.slice(0, 7);
              if (!m) return;
              if (!monthMap[m]) monthMap[m] = { revenue: 0, expenses: 0, payroll: 0 };
              monthMap[m].expenses += Number(exp.amount || 0);
            });
            const trendData = Object.entries(monthMap)
              .sort(([a], [b]) => a.localeCompare(b))
              .slice(-6)
              .map(([month, d]) => ({
                month: month.slice(5) + "/" + month.slice(2, 4),
                Revenue: d.revenue,
                Expenses: d.expenses,
                "Net P&L": d.revenue - d.expenses,
              }));
            return trendData.length > 1 ? (
              <Card>
                <CardHeader><CardTitle className="text-base">Monthly P&L Trend</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis tickFormatter={v => `₹${(v / 100000).toFixed(0)}L`} className="text-xs" />
                      <RechartsTooltip formatter={(v: number) => fmt(v)} />
                      <Legend />
                      <Line type="monotone" dataKey="Revenue" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="Expenses" stroke="hsl(var(--destructive))" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="Net P&L" stroke="hsl(var(--primary))" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            ) : null;
          })()}

          <Card>
        <CardHeader><CardTitle className="text-base">Profit & Loss Statement</CardTitle><CardDescription>Revenue − Expenses − Payroll − Depreciation</CardDescription></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Particulars</TableHead><TableHead className="text-right">Amount (₹)</TableHead></TableRow></TableHeader>
                <TableBody>
                  <TableRow><TableCell className="font-medium">Revenue (Invoiced)</TableCell><TableCell className="text-right font-mono text-chart-2">{fmt(totalRevenue)}</TableCell></TableRow>
                  <TableRow className="bg-muted/30"><TableCell className="font-semibold">Total Income</TableCell><TableCell className="text-right font-mono font-semibold">{fmt(totalRevenue)}</TableCell></TableRow>
                  <TableRow><TableCell className="font-medium">Operating Expenses (Booked)</TableCell><TableCell className="text-right font-mono text-destructive">{fmt(totalExpensesBooked)}</TableCell></TableRow>
                  <TableRow><TableCell className="font-medium">Payroll Cost</TableCell><TableCell className="text-right font-mono text-destructive">{fmt(totalPayroll)}</TableCell></TableRow>
                  <TableRow><TableCell className="font-medium">Depreciation</TableCell><TableCell className="text-right font-mono text-destructive">{fmt(Math.round(totalDepreciation))}</TableCell></TableRow>
                  <TableRow className="bg-muted/30"><TableCell className="font-semibold">Total Expenses</TableCell><TableCell className="text-right font-mono font-semibold">{fmt(totalExpensesBooked + totalPayroll + Math.round(totalDepreciation))}</TableCell></TableRow>
                  <TableRow className="bg-primary/5 border-t-2"><TableCell className="font-bold text-lg">Net {netPL >= 0 ? "Profit" : "Loss"}</TableCell><TableCell className={`text-right font-mono font-bold text-lg ${netPL >= 0 ? "text-chart-2" : "text-destructive"}`}>{fmt(netPL)}</TableCell></TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cashflow — sourced from bank transactions */}
        <TabsContent value="cashflow" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><ArrowDownRight className="h-4 w-4 text-chart-2" /> Inflows (Bank Credits)</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow><TableCell>Bank Credits</TableCell><TableCell className="text-right font-mono">{fmt(totalInflows)}</TableCell></TableRow>
                    <TableRow className="bg-muted/30 font-semibold"><TableCell>Total Inflows</TableCell><TableCell className="text-right font-mono">{fmt(totalInflows)}</TableCell></TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><ArrowUpRight className="h-4 w-4 text-destructive" /> Outflows (Bank Debits)</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow><TableCell>Bank Debits</TableCell><TableCell className="text-right font-mono">{fmt(totalOutflows)}</TableCell></TableRow>
                    <TableRow className="bg-muted/30 font-semibold"><TableCell>Total Outflows</TableCell><TableCell className="text-right font-mono">{fmt(totalOutflows)}</TableCell></TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
          <Card className="mt-4">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-lg">Net Cashflow</span>
                <span className={`font-mono font-bold text-xl ${netCashflow >= 0 ? "text-chart-2" : "text-destructive"}`}>{fmt(netCashflow)}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Derived from bank statement transactions (credits − debits)</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Chart of Accounts */}
        <TabsContent value="coa" className="mt-4">
          {accounts.length === 0 ? (
            <EmptyState icon={BookOpen} title="No accounts" description="Set up your chart of accounts to categorize transactions." actionLabel="Add Account" onAction={() => setCoaOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Description</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {accounts.map(a => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono text-xs">{a.account_code}</TableCell>
                      <TableCell className="font-medium">{a.account_name}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{a.account_type}</Badge></TableCell>
                      <TableCell className="text-sm text-muted-foreground">{a.description || "—"}</TableCell>
                      <TableCell><Badge variant={a.is_active ? "default" : "secondary"}>{a.is_active ? "Active" : "Inactive"}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Bank Reconciliation */}
        <TabsContent value="bank" className="mt-4">
          {bankAccounts.length === 0 ? (
            <EmptyState icon={Landmark} title="No bank accounts" description="Add your bank accounts to start reconciliation." actionLabel="Add Bank" onAction={() => setBankOpen(true)} />
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                {bankAccounts.map(ba => (
                  <Card key={ba.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">{ba.account_name}</CardTitle>
                      <CardDescription>{ba.bank_name || "Bank"} • {ba.account_number ? `...${ba.account_number.slice(-4)}` : "—"}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xl font-mono font-semibold">{fmt(Number(ba.current_balance))}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Reconciliation Status</CardTitle>
                  <CardDescription>{reconciledCount} reconciled • {unreconciledCount} pending</CardDescription>
                </CardHeader>
                <CardContent>
                  {bankTxns.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No bank transactions yet. Import or add transactions to reconcile.</p>
                  ) : (
                    <Table>
                      <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Debit</TableHead><TableHead className="text-right">Credit</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
                      <TableBody>
                        {bankTxns.slice(0, 20).map(t => (
                          <TableRow key={t.id}>
                            <TableCell className="text-sm">{t.transaction_date}</TableCell>
                            <TableCell>{t.description || "—"}</TableCell>
                            <TableCell className="text-right font-mono">{Number(t.debit) > 0 ? fmt(Number(t.debit)) : "—"}</TableCell>
                            <TableCell className="text-right font-mono">{Number(t.credit) > 0 ? fmt(Number(t.credit)) : "—"}</TableCell>
                            <TableCell>
                              <Badge variant={t.is_reconciled ? "default" : "secondary"}>
                                {t.is_reconciled ? <><CheckCircle2 className="mr-1 h-3 w-3" /> Matched</> : "Pending"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button size="sm" variant="ghost" onClick={() => { setAssignTxn(t); setAssignOpen(true); }}>
                                <Link2 className="h-3.5 w-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Receivables Aging */}
        <TabsContent value="aging" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Receivables Aging Report</CardTitle><CardDescription>Outstanding invoice amounts by age bucket</CardDescription></CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4 mb-6">
                {Object.entries(agingBuckets).map(([bucket, amount]) => (
                  <div key={bucket} className="rounded-lg border p-4 text-center">
                    <p className="text-sm text-muted-foreground">{bucket} days</p>
                    <p className="text-xl font-mono font-semibold mt-1">{fmt(amount)}</p>
                    {bucket === "90+" && amount > 0 && <Badge variant="destructive" className="mt-2">Overdue</Badge>}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="rounded-lg border p-3 text-center bg-muted/30">
                  <p className="text-xs text-muted-foreground">Total Receivable</p>
                  <p className="text-lg font-mono font-semibold">{fmt(totalReceivable)}</p>
                </div>
                <div className="rounded-lg border p-3 text-center bg-destructive/5">
                  <p className="text-xs text-muted-foreground">Overdue</p>
                  <p className="text-lg font-mono font-semibold text-destructive">{fmt(overdueReceivable)}</p>
                </div>
                <div className="rounded-lg border p-3 text-center bg-chart-2/5">
                  <p className="text-xs text-muted-foreground">Collections (30d)</p>
                  <p className="text-lg font-mono font-semibold text-chart-2">{fmt(recentCollections)}</p>
                </div>
              </div>
              <Table>
                <TableHeader><TableRow><TableHead>Invoice #</TableHead><TableHead>Date</TableHead><TableHead>Due Date</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Paid</TableHead><TableHead className="text-right">Outstanding</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {invoices.filter(i => i.status !== "paid").slice(0, 20).map(inv => {
                    const outstanding = Number(inv.total_amount) - Number(inv.paid_amount || 0);
                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs">{inv.invoice_number || inv.id.slice(0, 8)}</TableCell>
                        <TableCell className="text-sm">{inv.invoice_date}</TableCell>
                        <TableCell className="text-sm">{inv.due_date || "—"}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Number(inv.total_amount))}</TableCell>
                        <TableCell className="text-right font-mono text-chart-2">{fmt(Number(inv.paid_amount || 0))}</TableCell>
                        <TableCell className="text-right font-mono font-medium">{fmt(outstanding)}</TableCell>
                        <TableCell><Badge variant={inv.status === "partial" ? "secondary" : "outline"} className="capitalize">{inv.status}</Badge></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* GST Reports */}
        <TabsContent value="gst" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">GSTR-1 Summary (Outward Supplies)</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow><TableHead>Type</TableHead><TableHead className="text-right">Taxable</TableHead><TableHead className="text-right">GST</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {["intra_state", "inter_state"].map(type => {
                      const filtered = invoices.filter(i => (i.gst_type || "intra_state") === type);
                      const taxable = filtered.reduce((s, i) => s + Number(i.taxable_value || 0), 0);
                      const gst = filtered.reduce((s, i) => s + Number(i.gst_amount || 0), 0);
                      return (
                        <TableRow key={type}>
                          <TableCell className="capitalize font-medium">{type.replace("_", " ")}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(taxable)}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(gst)}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(taxable + gst)}</TableCell>
                        </TableRow>
                      );
                    })}
                    <TableRow className="bg-muted/30 font-semibold">
                      <TableCell>Total</TableCell>
                      <TableCell className="text-right font-mono">{fmt(totalRevenue)}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(outputGST)}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(totalRevenue + outputGST)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">GSTR-3B Summary (Tax Liability)</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow><TableCell className="font-medium">Output Tax (on Sales)</TableCell><TableCell className="text-right font-mono">{fmt(outputGST)}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Input Tax Credit (on Purchases)</TableCell><TableCell className="text-right font-mono text-chart-2">{fmt(inputGST)}</TableCell></TableRow>
                    <TableRow className="bg-primary/5 border-t-2 font-bold">
                      <TableCell>Net Tax Payable</TableCell>
                      <TableCell className={`text-right font-mono ${outputGST - inputGST >= 0 ? "text-destructive" : "text-chart-2"}`}>{fmt(outputGST - inputGST)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <ExpenseAssignment
        transaction={assignTxn}
        open={assignOpen}
        onOpenChange={setAssignOpen}
        onReconciled={fetchAll}
      />
    </div>
  );
}
