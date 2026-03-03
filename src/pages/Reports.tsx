import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart3, IndianRupee, TrendingUp, Shield, Download,
  Receipt, Users, Wallet, Clock, PieChart, Flame, FileText,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend, BarChart, Bar } from "recharts";
import { totalDepreciationForAssets, netBookValue } from "@/lib/depreciation";

export default function Reports() {
  const { company } = useCompany();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [coa, setCoa] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [grants, setGrants] = useState<any[]>([]);
  const [budgetHeads, setBudgetHeads] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [bankTxns, setBankTxns] = useState<any[]>([]);

  const fetchAll = () => {
    if (!company) return;
    Promise.all([
      supabase.from("expenses").select("id, amount, paid_amount, expense_date, due_date, status, gst_amount, gst_rate, description, vendor_id, project_id, budget_head_id, is_voided").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("invoices").select("id, total_amount, gst_amount, taxable_value, invoice_date, due_date, status, gst_type, place_of_supply, customer_id, is_voided").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("payments").select("id, amount, payment_date, invoice_id").eq("company_id", company.id),
      supabase.from("payslips").select("id, gross, deductions, net_pay, employee_id, project_id").eq("company_id", company.id),
      supabase.from("chart_of_accounts").select("*").eq("company_id", company.id).order("account_code"),
      supabase.from("projects").select("id, name, budget_total").eq("company_id", company.id),
      supabase.from("grants").select("id, sanctioned_amount, project_id, grant_name").eq("company_id", company.id),
      supabase.from("project_budget_heads").select("*").eq("company_id", company.id),
      supabase.from("employees").select("id, name, monthly_salary, status").eq("company_id", company.id),
      supabase.from("assets").select("id, purchase_value, purchase_date, useful_life_years, salvage_value, depreciation_method").eq("company_id", company.id),
      supabase.from("bank_accounts").select("id, account_name, current_balance").eq("company_id", company.id),
      supabase.from("bank_transactions").select("id, credit, debit, transaction_date").eq("company_id", company.id),
    ]).then(([exp, inv, pay, ps, ca, prj, gr, bh, emp, ast, ba, bt]) => {
      setExpenses(exp.data ?? []);
      setInvoices(inv.data ?? []);
      setPayments(pay.data ?? []);
      setPayslips(ps.data ?? []);
      setCoa(ca.data ?? []);
      setProjects(prj.data ?? []);
      setGrants(gr.data ?? []);
      setBudgetHeads(bh.data ?? []);
      setEmployees(emp.data ?? []);
      setAssets(ast.data ?? []);
      setBankAccounts(ba.data ?? []);
      setBankTxns(bt.data ?? []);
    });
  };

  useEffect(() => { fetchAll(); }, [company]);
  useRefetchOnFocus(fetchAll);

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  // ====== P&L — accrual basis (booked amounts, not paid) ======
  const totalRevenue = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const totalExpensesBooked = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalExpensesPaid = expenses.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
  const totalPayroll = payslips.reduce((s, p) => s + Number(p.gross || 0), 0);
  const totalDepreciation = totalDepreciationForAssets(assets);
  const netPL = totalRevenue - totalExpensesBooked - totalPayroll - totalDepreciation;

  // ====== Balance Sheet ======
  const totalAssetValue = assets.reduce((s, a) => s + netBookValue(a), 0);
  const cashInBanks = bankAccounts.reduce((s, b) => s + Number(b.current_balance || 0), 0);
  const receivables = invoices.filter(i => i.status !== "paid").reduce((s, i) => s + Number(i.total_amount || 0), 0) - payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const payables = expenses.reduce((s, e) => s + (Number(e.amount) - Number(e.paid_amount || 0)), 0); // outstanding only

  // ====== Cash Flow (from bank transactions) ======
  const totalInflows = bankTxns.reduce((s, t) => s + Number(t.credit || 0), 0);
  const totalExpPaid = expenses.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
  const totalPayrollPaid = payslips.reduce((s, p) => s + Number(p.net_pay || 0), 0);
  const totalOutflows = bankTxns.reduce((s, t) => s + Number(t.debit || 0), 0);
  const netCashflow = totalInflows - totalOutflows;

  // ====== GST ======
  const outputGST = invoices.reduce((s, i) => s + Number(i.gst_amount || 0), 0);
  const inputGST = expenses.reduce((s, e) => s + Number(e.gst_amount || 0), 0);

  // ====== Receivables Aging ======
  const today = new Date();
  const agingBuckets = { current: 0, "1-30": 0, "31-60": 0, "61-90": 0, "90+": 0 };
  const paidInvIds = new Set(payments.filter(p => p.invoice_id).map(p => p.invoice_id));
  invoices.filter(i => i.status !== "paid").forEach(inv => {
    const dueDate = inv.due_date ? new Date(inv.due_date) : new Date(inv.invoice_date);
    const days = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
    const amt = Number(inv.total_amount);
    if (days <= 0) agingBuckets.current += amt;
    else if (days <= 30) agingBuckets["1-30"] += amt;
    else if (days <= 60) agingBuckets["31-60"] += amt;
    else if (days <= 90) agingBuckets["61-90"] += amt;
    else agingBuckets["90+"] += amt;
  });

  // ====== Payables Aging ======
  const payablesAging = { current: 0, "1-30": 0, "31-60": 0, "61-90": 0, "90+": 0 };
  expenses.filter(e => Number(e.amount) - Number(e.paid_amount || 0) > 0).forEach(exp => {
    const dueDate = exp.due_date ? new Date(exp.due_date) : new Date(exp.expense_date);
    const days = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
    const amt = Number(exp.amount) - Number(exp.paid_amount || 0);
    if (days <= 0) payablesAging.current += amt;
    else if (days <= 30) payablesAging["1-30"] += amt;
    else if (days <= 60) payablesAging["31-60"] += amt;
    else if (days <= 90) payablesAging["61-90"] += amt;
    else payablesAging["90+"] += amt;
  });

  // ====== Burn Rate & Runway ======
  const expByMonth = expenses.reduce((acc, e) => {
    const month = e.expense_date?.slice(0, 7);
    if (month) acc[month] = (acc[month] || 0) + Number(e.paid_amount || 0);
    return acc;
  }, {} as Record<string, number>);
  const payrollByMonth = payslips.reduce((acc, p) => {
    // approximate by distributing
    return acc;
  }, {} as Record<string, number>);
  const months = Object.keys(expByMonth).sort().slice(-3);
  const avgBurn = months.length > 0 ? months.reduce((s, m) => s + (expByMonth[m] || 0), 0) / months.length + totalPayrollPaid / Math.max(1, payslips.length) * employees.filter(e => e.status === "active").length : 0;
  const monthlyBurn = months.length > 0 ? months.reduce((s, m) => s + (expByMonth[m] || 0), 0) / months.length : totalExpPaid;
  const totalMonthlyBurn = monthlyBurn + (employees.filter(e => e.status === "active").reduce((s, e) => s + Number(e.monthly_salary || 0), 0));
  const runway = totalMonthlyBurn > 0 ? Math.round(cashInBanks / totalMonthlyBurn) : 0;

  // ====== Trial Balance (COA-based) ======
  const coaByType = coa.reduce((acc, a) => {
    acc[a.account_type] = (acc[a.account_type] || []);
    acc[a.account_type].push(a);
    return acc;
  }, {} as Record<string, any[]>);

  // ====== Project Utilization ======
  const projectUtil = projects.map(p => {
    const projExp = expenses.filter(e => e.project_id === p.id);
    const spent = projExp.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
    const committed = projExp.reduce((s, e) => s + (Number(e.amount) - Number(e.paid_amount || 0)), 0);
    return { ...p, spent, committed, utilPct: Number(p.budget_total) > 0 ? Math.round((spent / Number(p.budget_total)) * 100) : 0 };
  });

  // ====== Grant Utilization ======
  const grantUtil = grants.map(g => {
    const projExp = expenses.filter(e => e.project_id === g.project_id);
    const spent = projExp.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
    return { ...g, spent, utilPct: Number(g.sanctioned_amount) > 0 ? Math.round((spent / Number(g.sanctioned_amount)) * 100) : 0 };
  });

  const downloadCSV = (headers: string[], rows: string[][], filename: string) => {
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Reports" description="Financial, utilization, and investment readiness reports" pageType="insight" />

      <Tabs defaultValue="pnl">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="pnl">P&L Statement</TabsTrigger>
          <TabsTrigger value="balance-sheet">Balance Sheet</TabsTrigger>
          <TabsTrigger value="cashflow">Cash Flow</TabsTrigger>
          <TabsTrigger value="trial-balance">Trial Balance</TabsTrigger>
          <TabsTrigger value="receivables">Receivables Aging</TabsTrigger>
          <TabsTrigger value="payables">Payables Aging</TabsTrigger>
          <TabsTrigger value="gst">GST Reports</TabsTrigger>
          <TabsTrigger value="project-util">Project Utilization</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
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
                {totalMonthlyBurn > 0 && <> Your monthly burn is <span className="font-semibold">{fmt(Math.round(totalMonthlyBurn))}</span>{runway > 0 && <>, giving you approximately <span className="font-semibold">{runway} months</span> of runway</>}.</>}
              </p>
            </CardContent>
          </Card>

          {/* Monthly P&L Trend Chart */}
          {(() => {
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
              .slice(-12)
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
                  <ResponsiveContainer width="100%" height={280}>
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
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Profit & Loss Statement</CardTitle>
                <CardDescription>Revenue − Expenses − Payroll − Depreciation</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(
                ["Particulars", "Amount"],
                [
                  ["Revenue (Invoiced)", String(totalRevenue)],
                  ["Operating Expenses (Booked)", String(-totalExpensesBooked)],
                  ["Payroll Cost", String(-totalPayroll)],
                  ["Depreciation", String(-Math.round(totalDepreciation))],
                  ["Net " + (netPL >= 0 ? "Profit" : "Loss"), String(Math.round(netPL))],
                ],
                "pnl-report.csv"
              )}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
              </Button>
            </CardHeader>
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
                  <TableRow className="bg-primary/5 border-t-2"><TableCell className="font-bold text-lg">Net {netPL >= 0 ? "Profit" : "Loss"}</TableCell><TableCell className={`text-right font-mono font-bold text-lg ${netPL >= 0 ? "text-chart-2" : "text-destructive"}`}>{fmt(Math.round(netPL))}</TableCell></TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Balance Sheet */}
        <TabsContent value="balance-sheet" className="mt-4 space-y-4">
          {/* Plain-language summary */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="py-4">
              <p className="text-sm text-foreground">
                Your total assets are <span className="font-semibold">{fmt(Math.round(cashInBanks + Math.max(0, receivables) + totalAssetValue))}</span>,
                comprising <span className="font-semibold">{fmt(cashInBanks)}</span> in cash,
                <span className="font-semibold"> {fmt(Math.max(0, receivables))}</span> in receivables,
                and <span className="font-semibold">{fmt(Math.round(totalAssetValue))}</span> in fixed assets (net of depreciation).
                {payables > 0 && <> You owe <span className="font-semibold text-destructive">{fmt(payables)}</span> in payables.</>}
                {cashInBanks > 0 && payables > 0 && <> Your current ratio is <span className="font-semibold">{((cashInBanks + Math.max(0, receivables)) / payables).toFixed(2)}</span>.</>}
              </p>
            </CardContent>
          </Card>

          {/* Assets vs Liabilities Bar Chart */}
          {(() => {
            const totalAssets = cashInBanks + Math.max(0, receivables) + totalAssetValue;
            const totalLiab = payables + Math.max(0, outputGST - inputGST);
            const chartData = [
              { name: "Cash & Bank", value: Math.round(cashInBanks), type: "Assets" },
              { name: "Receivables", value: Math.round(Math.max(0, receivables)), type: "Assets" },
              { name: "Fixed Assets", value: Math.round(totalAssetValue), type: "Assets" },
              { name: "Payables", value: Math.round(payables), type: "Liabilities" },
              { name: "GST Payable", value: Math.round(Math.max(0, outputGST - inputGST)), type: "Liabilities" },
            ].filter(d => d.value > 0);
            return chartData.length > 0 ? (
              <Card>
                <CardHeader><CardTitle className="text-base">Balance Sheet Composition</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={chartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis type="number" tickFormatter={v => `₹${(v / 100000).toFixed(0)}L`} className="text-xs" />
                      <YAxis type="category" dataKey="name" width={100} className="text-xs" />
                      <RechartsTooltip formatter={(v: number) => fmt(v)} />
                      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            ) : null;
          })()}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Balance Sheet</CardTitle>
                <CardDescription>Assets = Liabilities + Equity</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(
                ["Category", "Particulars", "Amount"],
                [
                  ["Assets", "Cash in Bank", String(Math.round(cashInBanks))],
                  ["Assets", "Accounts Receivable", String(Math.round(Math.max(0, receivables)))],
                  ["Assets", "Fixed Assets (Net)", String(Math.round(totalAssetValue))],
                  ["Liabilities", "Accounts Payable", String(Math.round(payables))],
                  ["Equity", "Retained Earnings", String(Math.round(netPL))],
                ],
                "balance-sheet.csv"
              )}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="font-semibold text-sm text-muted-foreground mb-3 uppercase tracking-wider">Assets</h3>
                  <Table>
                    <TableBody>
                      <TableRow><TableCell className="font-medium">Cash & Bank</TableCell><TableCell className="text-right font-mono">{fmt(cashInBanks)}</TableCell></TableRow>
                      <TableRow><TableCell className="font-medium">Accounts Receivable</TableCell><TableCell className="text-right font-mono">{fmt(Math.max(0, receivables))}</TableCell></TableRow>
                      <TableRow><TableCell className="font-medium">Fixed Assets (Net of Depreciation)</TableCell><TableCell className="text-right font-mono">{fmt(Math.round(totalAssetValue))}</TableCell></TableRow>
                      <TableRow className="bg-primary/5 border-t-2"><TableCell className="font-bold">Total Assets</TableCell><TableCell className="text-right font-mono font-bold">{fmt(Math.round(cashInBanks + Math.max(0, receivables) + totalAssetValue))}</TableCell></TableRow>
                    </TableBody>
                  </Table>
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-muted-foreground mb-3 uppercase tracking-wider">Liabilities & Equity</h3>
                  <Table>
                    <TableBody>
                      <TableRow><TableCell className="font-medium">Accounts Payable</TableCell><TableCell className="text-right font-mono">{fmt(payables)}</TableCell></TableRow>
                      <TableRow><TableCell className="font-medium">GST Payable</TableCell><TableCell className="text-right font-mono">{fmt(Math.max(0, outputGST - inputGST))}</TableCell></TableRow>
                      <TableRow><TableCell className="font-medium">Retained Earnings</TableCell><TableCell className="text-right font-mono">{fmt(Math.round(netPL))}</TableCell></TableRow>
                      <TableRow className="bg-primary/5 border-t-2"><TableCell className="font-bold">Total Liabilities & Equity</TableCell><TableCell className="text-right font-mono font-bold">{fmt(Math.round(payables + Math.max(0, outputGST - inputGST) + netPL))}</TableCell></TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cash Flow */}
        <TabsContent value="cashflow" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Cash Flow Statement</CardTitle>
                <CardDescription>Derived from bank statement transactions</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(
                ["Category", "Amount"],
                [["Bank Credits (Inflows)", String(totalInflows)], ["Bank Debits (Outflows)", String(-totalOutflows)], ["Net Cash Flow", String(Math.round(netCashflow))]],
                "cashflow.csv"
              )}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Category</TableHead><TableHead className="text-right">Amount (₹)</TableHead></TableRow></TableHeader>
                <TableBody>
                  <TableRow className="bg-muted/20"><TableCell className="font-semibold" colSpan={2}>Inflows (Bank Credits)</TableCell></TableRow>
                  <TableRow><TableCell className="pl-6">Total Credits</TableCell><TableCell className="text-right font-mono text-chart-2">{fmt(totalInflows)}</TableCell></TableRow>
                  <TableRow className="bg-muted/20"><TableCell className="font-semibold" colSpan={2}>Outflows (Bank Debits)</TableCell></TableRow>
                  <TableRow><TableCell className="pl-6">Total Debits</TableCell><TableCell className="text-right font-mono text-destructive">{fmt(totalOutflows)}</TableCell></TableRow>
                  <TableRow className="bg-primary/5 border-t-2"><TableCell className="font-bold text-lg">Net Cash Flow</TableCell><TableCell className={`text-right font-mono font-bold text-lg ${netCashflow >= 0 ? "text-chart-2" : "text-destructive"}`}>{fmt(Math.round(netCashflow))}</TableCell></TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trial Balance */}
        <TabsContent value="trial-balance" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Trial Balance</CardTitle>
                <CardDescription>Chart of Accounts with debit/credit balances</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(
                ["Code", "Account Name", "Type", "Debit", "Credit"],
                coa.map(a => [a.account_code, a.account_name, a.account_type, "", ""]),
                "trial-balance.csv"
              )}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
              </Button>
            </CardHeader>
            <CardContent>
              {coa.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">Set up your Chart of Accounts in Finance to generate a trial balance.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Account</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Debit (₹)</TableHead>
                      <TableHead className="text-right">Credit (₹)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {["income", "expense", "asset", "liability", "equity"].map(type => {
                      const accts = coaByType[type] || [];
                      if (accts.length === 0) return null;
                      return (
                        <>{/* Group header */}
                          <TableRow key={`h-${type}`} className="bg-muted/30">
                            <TableCell colSpan={5} className="font-semibold capitalize">{type} Accounts</TableCell>
                          </TableRow>
                          {accts.map((a: any) => {
                            const isDebit = ["asset", "expense"].includes(type);
                            const bal = type === "income" ? totalRevenue / Math.max(1, (coaByType["income"] || []).length)
                              : type === "expense" ? totalExpensesPaid / Math.max(1, (coaByType["expense"] || []).length)
                              : 0;
                            return (
                              <TableRow key={a.id}>
                                <TableCell className="font-mono text-xs">{a.account_code}</TableCell>
                                <TableCell>{a.account_name}</TableCell>
                                <TableCell><Badge variant="outline" className="capitalize text-xs">{type}</Badge></TableCell>
                                <TableCell className="text-right font-mono">{isDebit && bal > 0 ? fmt(Math.round(bal)) : "—"}</TableCell>
                                <TableCell className="text-right font-mono">{!isDebit && bal > 0 ? fmt(Math.round(bal)) : "—"}</TableCell>
                              </TableRow>
                            );
                          })}
                        </>
                      );
                    })}
                    <TableRow className="bg-primary/5 border-t-2">
                      <TableCell colSpan={3} className="font-bold">Totals</TableCell>
                      <TableCell className="text-right font-mono font-bold">{fmt(totalExpensesPaid + Math.round(totalAssetValue))}</TableCell>
                      <TableCell className="text-right font-mono font-bold">{fmt(totalRevenue)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Receivables Aging */}
        <TabsContent value="receivables" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Receivables Aging</CardTitle>
                <CardDescription>Outstanding invoices by age bucket</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(
                ["Bucket", "Amount"],
                Object.entries(agingBuckets).map(([k, v]) => [k, String(Math.round(v))]),
                "receivables-aging.csv"
              )}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Age Bucket</TableHead><TableHead className="text-right">Outstanding (₹)</TableHead><TableHead className="text-right">% of Total</TableHead></TableRow></TableHeader>
                <TableBody>
                  {Object.entries(agingBuckets).map(([bucket, amount]) => {
                    const total = Object.values(agingBuckets).reduce((a, b) => a + b, 0);
                    const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
                    return (
                      <TableRow key={bucket}>
                        <TableCell className="font-medium capitalize">{bucket} days</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Math.round(amount))}</TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">{pct}%</TableCell>
                      </TableRow>
                    );
                  })}
                  <TableRow className="bg-muted/30 font-semibold">
                    <TableCell>Total</TableCell>
                    <TableCell className="text-right font-mono">{fmt(Math.round(Object.values(agingBuckets).reduce((a, b) => a + b, 0)))}</TableCell>
                    <TableCell className="text-right">100%</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payables Aging */}
        <TabsContent value="payables" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Payables Aging</CardTitle>
                <CardDescription>Outstanding expenses by age bucket</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(
                ["Bucket", "Amount"],
                Object.entries(payablesAging).map(([k, v]) => [k, String(Math.round(v))]),
                "payables-aging.csv"
              )}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Age Bucket</TableHead><TableHead className="text-right">Outstanding (₹)</TableHead><TableHead className="text-right">% of Total</TableHead></TableRow></TableHeader>
                <TableBody>
                  {Object.entries(payablesAging).map(([bucket, amount]) => {
                    const total = Object.values(payablesAging).reduce((a, b) => a + b, 0);
                    const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
                    return (
                      <TableRow key={bucket}>
                        <TableCell className="font-medium capitalize">{bucket} days</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Math.round(amount))}</TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">{pct}%</TableCell>
                      </TableRow>
                    );
                  })}
                  <TableRow className="bg-muted/30 font-semibold">
                    <TableCell>Total</TableCell>
                    <TableCell className="text-right font-mono">{fmt(Math.round(Object.values(payablesAging).reduce((a, b) => a + b, 0)))}</TableCell>
                    <TableCell className="text-right">100%</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* GST Reports */}
        <TabsContent value="gst" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">GSTR-1 (Outward Supplies)</CardTitle>
                <CardDescription>Tax collected on invoices</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow><TableHead>Category</TableHead><TableHead className="text-right">Taxable</TableHead><TableHead className="text-right">GST</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>B2B Supplies</TableCell>
                      <TableCell className="text-right font-mono">{fmt(invoices.filter(i => i.gst_type !== "export").reduce((s, i) => s + Number(i.taxable_value || 0), 0))}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(invoices.filter(i => i.gst_type !== "export").reduce((s, i) => s + Number(i.gst_amount || 0), 0))}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(invoices.filter(i => i.gst_type !== "export").reduce((s, i) => s + Number(i.total_amount || 0), 0))}</TableCell>
                    </TableRow>
                    <TableRow className="bg-muted/30 font-semibold">
                      <TableCell>Total Output Tax</TableCell>
                      <TableCell className="text-right font-mono">{fmt(totalRevenue)}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(outputGST)}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(totalRevenue + outputGST)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">GSTR-3B (Summary)</CardTitle>
                <CardDescription>Tax liability computation</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow><TableCell className="font-medium">Output Tax (Sales)</TableCell><TableCell className="text-right font-mono">{fmt(outputGST)}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Input Tax Credit (Purchases)</TableCell><TableCell className="text-right font-mono text-chart-2">{fmt(inputGST)}</TableCell></TableRow>
                    <TableRow className="bg-primary/5 border-t-2">
                      <TableCell className="font-bold">Net GST Liability</TableCell>
                      <TableCell className={`text-right font-mono font-bold ${(outputGST - inputGST) > 0 ? "text-destructive" : "text-chart-2"}`}>{fmt(Math.round(outputGST - inputGST))}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Project Utilization */}
        <TabsContent value="project-util" className="mt-4">
          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">Project-wise Utilization</CardTitle>
                  <CardDescription>Budget vs spent vs committed per project</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => downloadCSV(
                  ["Project", "Budget", "Spent", "Committed", "Utilization %"],
                  projectUtil.map(p => [p.name, String(p.budget_total), String(p.spent), String(p.committed), String(p.utilPct)]),
                  "project-utilization.csv"
                )}>
                  <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
                </Button>
              </CardHeader>
              <CardContent>
                {projectUtil.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No projects found.</p>
                ) : (
                  <Table>
                    <TableHeader><TableRow><TableHead>Project</TableHead><TableHead className="text-right">Budget</TableHead><TableHead className="text-right">Spent (Paid)</TableHead><TableHead className="text-right">Committed</TableHead><TableHead className="text-right">Utilization</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {projectUtil.map(p => (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(Number(p.budget_total))}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(p.spent)}</TableCell>
                          <TableCell className="text-right font-mono text-muted-foreground">{fmt(p.committed)}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant={p.utilPct > 90 ? "destructive" : p.utilPct > 70 ? "secondary" : "outline"}>{p.utilPct}%</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {grantUtil.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Grant-wise Utilization</CardTitle>
                  <CardDescription>Sanctioned vs utilized per grant</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow><TableHead>Grant</TableHead><TableHead className="text-right">Sanctioned</TableHead><TableHead className="text-right">Utilized</TableHead><TableHead className="text-right">%</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {grantUtil.map(g => (
                        <TableRow key={g.id}>
                          <TableCell className="font-medium">{g.grant_name}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(Number(g.sanctioned_amount))}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(g.spent)}</TableCell>
                          <TableCell className="text-right"><Badge variant="outline">{g.utilPct}%</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Analytics */}
        <TabsContent value="analytics" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Flame className="h-5 w-5 text-primary" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Monthly Burn</p>
                  <p className="text-lg font-semibold font-mono">{fmt(Math.round(totalMonthlyBurn))}</p>
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Clock className="h-5 w-5 text-primary" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Runway</p>
                  <p className="text-lg font-semibold">{runway > 0 ? `${runway} months` : "—"}</p>
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Users className="h-5 w-5 text-primary" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Team Size</p>
                  <p className="text-lg font-semibold">{employees.filter(e => e.status === "active").length}</p>
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Wallet className="h-5 w-5 text-primary" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Cash Position</p>
                  <p className="text-lg font-semibold font-mono">{fmt(Math.round(cashInBanks))}</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Financial Ratios</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow><TableCell className="font-medium">Current Ratio</TableCell><TableCell className="text-right font-mono">{payables > 0 ? ((cashInBanks + Math.max(0, receivables)) / payables).toFixed(2) : "∞"}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Gross Margin</TableCell><TableCell className="text-right font-mono">{totalRevenue > 0 ? `${Math.round(((totalRevenue - totalExpensesPaid) / totalRevenue) * 100)}%` : "—"}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Net Margin</TableCell><TableCell className="text-right font-mono">{totalRevenue > 0 ? `${Math.round((netPL / totalRevenue) * 100)}%` : "—"}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Employee Cost Ratio</TableCell><TableCell className="text-right font-mono">{totalRevenue > 0 ? `${Math.round((totalPayroll / totalRevenue) * 100)}%` : "—"}</TableCell></TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Key Metrics Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow><TableCell className="font-medium">Total Projects</TableCell><TableCell className="text-right font-mono">{projects.length}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Total Grants</TableCell><TableCell className="text-right font-mono">{grants.length}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Total Invoices</TableCell><TableCell className="text-right font-mono">{invoices.length}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Total Expenses</TableCell><TableCell className="text-right font-mono">{expenses.length}</TableCell></TableRow>
                    <TableRow><TableCell className="font-medium">Missing Receipts</TableCell><TableCell className="text-right font-mono">{expenses.length} (check Documents)</TableCell></TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
