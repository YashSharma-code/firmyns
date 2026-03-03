import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import EmptyState from "@/components/shared/EmptyState";
import { Receipt, Users, Package } from "lucide-react";

interface Props { projectId: string; }

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

import type { Database } from "@/integrations/supabase/types";

type ExpenseRow = Database["public"]["Tables"]["expenses"]["Row"];
type PayslipRow = Database["public"]["Tables"]["payslips"]["Row"];
type StockMoveRow = Database["public"]["Tables"]["stock_moves"]["Row"];
type BudgetHeadRow = Database["public"]["Tables"]["project_budget_heads"]["Row"];

interface PayslipWithEmployee extends PayslipRow {
  employees?: { name: string } | null;
}
interface StockMoveWithItem extends StockMoveRow {
  items?: { name: string } | null;
}

export default function TransactionsTab({ projectId }: Props) {
  const { company } = useCompany();
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [payslips, setPayslips] = useState<PayslipWithEmployee[]>([]);
  const [stockMoves, setStockMoves] = useState<StockMoveWithItem[]>([]);
  const [budgetHeads, setBudgetHeads] = useState<BudgetHeadRow[]>([]);

  useEffect(() => {
    if (!company) return;
    Promise.all([
      supabase.from("expenses").select("*").eq("project_id", projectId).eq("company_id", company.id).order("expense_date", { ascending: false }),
      supabase.from("payslips").select("*, employees(name)").eq("project_id", projectId).eq("company_id", company.id),
      supabase.from("stock_moves").select("*, items(name)").eq("project_id", projectId).eq("company_id", company.id).order("move_date", { ascending: false }),
      supabase.from("project_budget_heads").select("*").eq("project_id", projectId).eq("company_id", company.id),
    ]).then(([{ data: exp }, { data: pay }, { data: stk }, { data: bh }]) => {
      setExpenses(exp ?? []);
      setPayslips(pay ?? []);
      setStockMoves(stk ?? []);
      setBudgetHeads(bh ?? []);
    });
  }, [company, projectId]);

  // Budget head breakdown
  const budgetBreakdown = useMemo(() => {
    if (budgetHeads.length === 0) return [];
    return budgetHeads.map((bh: any) => {
      const spent = expenses
        .filter(e => e.budget_head_id === bh.id)
        .reduce((s, e) => s + Number(e.amount), 0);
      const budget = Number(bh.budget_amount) || 0;
      return { name: bh.head_name, budget, spent, pct: budget > 0 ? (spent / budget) * 100 : 0 };
    }).sort((a, b) => b.spent - a.spent);
  }, [budgetHeads, expenses]);

  return (
    <div className="pt-4 space-y-4">
      {/* Budget Head Breakdown Chart */}
      {budgetBreakdown.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Budget Head Breakdown</h3>
          <div className="space-y-2">
            {budgetBreakdown.map(bh => (
              <div key={bh.name} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium truncate max-w-[200px]">{bh.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {fmt(bh.spent)} / {fmt(bh.budget)} ({Math.round(bh.pct)}%)
                  </span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      bh.pct > 100 ? "bg-destructive" : bh.pct > 80 ? "bg-warning" : "bg-primary"
                    }`}
                    style={{ width: `${Math.min(bh.pct, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Tabs defaultValue="expenses">
        <TabsList>
          <TabsTrigger value="expenses">Expenses ({expenses.length})</TabsTrigger>
          <TabsTrigger value="payroll">Payroll ({payslips.length})</TabsTrigger>
          <TabsTrigger value="inventory">Inventory ({stockMoves.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="expenses" className="mt-4">
          {expenses.length === 0 ? (
            <EmptyState icon={Receipt} title="No expenses" description="Expenses linked to this project appear here." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Paid</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {expenses.map(e => (
                    <TableRow key={e.id}>
                      <TableCell className="text-sm">{e.expense_date}</TableCell>
                      <TableCell className="font-medium truncate max-w-[200px]">{e.description || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(e.amount))}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(e.paid_amount))}</TableCell>
                      <TableCell><Badge variant={e.status === "approved" ? "default" : "secondary"} className="capitalize">{e.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="payroll" className="mt-4">
          {payslips.length === 0 ? (
            <EmptyState icon={Users} title="No payroll allocations" description="Payslips allocated to this project appear here." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead className="text-right">Gross</TableHead><TableHead className="text-right">Deductions</TableHead><TableHead className="text-right">Net Pay</TableHead></TableRow></TableHeader>
                <TableBody>
                  {payslips.map(p => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.employees?.name || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(p.gross))}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(p.deductions))}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(p.net_pay))}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="inventory" className="mt-4">
          {stockMoves.length === 0 ? (
            <EmptyState icon={Package} title="No inventory issues" description="Stock movements for this project appear here." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Item</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Unit Cost</TableHead></TableRow></TableHeader>
                <TableBody>
                  {stockMoves.map(s => (
                    <TableRow key={s.id}>
                      <TableCell className="text-sm">{s.move_date}</TableCell>
                      <TableCell className="font-medium">{s.items?.name || "—"}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{s.move_type}</Badge></TableCell>
                      <TableCell className="text-right font-mono">{s.quantity}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(s.unit_cost))}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
