import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  AlertTriangle, FileWarning, Link2Off, Receipt, Tag,
  FolderKanban, CheckCircle2, XCircle, Ban,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface HealthItem {
  id: string;
  label: string;
  detail: string;
  type: "missing_receipt" | "unlinked_payment" | "no_budget_head" | "no_project" | "duplicate_warning" | "bill_no_payment" | "voided";
}

export default function ReconciliationHealth() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [items, setItems] = useState<HealthItem[]>([]);
  const [stats, setStats] = useState({ total: 0, clean: 0, issues: 0, voided: 0 });

  const load = useCallback(async () => {
    if (!company) return;
    const [{ data: expenses }, { data: docs }, { data: bankTxns }] = await Promise.all([
      supabase.from("expenses").select("id, description, amount, paid_amount, status, vendor_id, budget_head_id, project_id, is_voided, is_deleted, invoice_number, payment_bank_account_id, transaction_ref, payment_date").eq("company_id", company.id).eq("is_deleted", false),
      supabase.from("documents").select("entity_id").eq("company_id", company.id).eq("entity_type", "expense"),
      supabase.from("bank_transactions").select("id, description, debit, credit, is_reconciled").eq("company_id", company.id).eq("is_reconciled", false),
    ]);

    const allExp = expenses ?? [];
    const docIds = new Set((docs ?? []).map(d => d.entity_id));
    const healthItems: HealthItem[] = [];
    let voidedCount = 0;

    allExp.forEach(e => {
      if (e.is_voided) { voidedCount++; return; }

      // Missing receipts
      if (!docIds.has(e.id) && Number(e.amount) > 0) {
        healthItems.push({ id: e.id, label: e.description || "Expense", detail: `₹${Number(e.amount).toLocaleString("en-IN")} — no receipt uploaded`, type: "missing_receipt" });
      }
      // Bills without payment
      if (e.status !== "paid" && Number(e.amount) - Number(e.paid_amount || 0) > 0) {
        healthItems.push({ id: e.id, label: e.description || "Expense", detail: `Outstanding: ₹${(Number(e.amount) - Number(e.paid_amount || 0)).toLocaleString("en-IN")}`, type: "bill_no_payment" });
      }
      // Missing budget head
      if (!e.budget_head_id) {
        healthItems.push({ id: e.id, label: e.description || "Expense", detail: "No budget head assigned", type: "no_budget_head" });
      }
      // Missing project (shouldn't happen but check)
      if (!e.project_id) {
        healthItems.push({ id: e.id, label: e.description || "Expense", detail: "No project tag", type: "no_project" });
      }
    });

    // Check for potential duplicate invoices
    const invoiceMap: Record<string, any[]> = {};
    allExp.filter(e => e.invoice_number && e.vendor_id && !e.is_voided).forEach(e => {
      const key = `${e.vendor_id}-${e.invoice_number}`;
      if (!invoiceMap[key]) invoiceMap[key] = [];
      invoiceMap[key].push(e);
    });
    Object.values(invoiceMap).filter(arr => arr.length > 1).forEach(arr => {
      arr.forEach(e => {
        healthItems.push({ id: e.id, label: e.description || "Expense", detail: `Duplicate invoice: ${e.invoice_number}`, type: "duplicate_warning" });
      });
    });

    // Unreconciled bank transactions
    (bankTxns ?? []).forEach(t => {
      healthItems.push({ id: t.id, label: t.description || "Bank Transaction", detail: `₹${(Number(t.debit) || Number(t.credit)).toLocaleString("en-IN")} — not reconciled`, type: "unlinked_payment" });
    });

    const activeExp = allExp.filter(e => !e.is_voided);
    const cleanCount = activeExp.filter(e => docIds.has(e.id) && e.budget_head_id && e.project_id).length;

    setItems(healthItems);
    setStats({
      total: activeExp.length,
      clean: cleanCount,
      issues: healthItems.length,
      voided: voidedCount,
    });
  }, [company]);

  useEffect(() => { load(); }, [load]);
  useRefetchOnFocus(load);

  const typeIcon: Record<string, any> = {
    missing_receipt: FileWarning,
    unlinked_payment: Link2Off,
    no_budget_head: Tag,
    no_project: FolderKanban,
    duplicate_warning: AlertTriangle,
    bill_no_payment: Receipt,
    voided: Ban,
  };
  const typeLabel: Record<string, string> = {
    missing_receipt: "Missing Receipt",
    unlinked_payment: "Unreconciled",
    no_budget_head: "No Budget Head",
    no_project: "No Project",
    duplicate_warning: "Possible Duplicate",
    bill_no_payment: "Unpaid Bill",
    voided: "Voided",
  };
  const typeColor: Record<string, "destructive" | "secondary" | "outline"> = {
    missing_receipt: "destructive",
    duplicate_warning: "destructive",
    unlinked_payment: "secondary",
    no_budget_head: "outline",
    no_project: "outline",
    bill_no_payment: "secondary",
    voided: "secondary",
  };

  const grouped = items.reduce((acc, item) => {
    if (!acc[item.type]) acc[item.type] = [];
    acc[item.type].push(item);
    return acc;
  }, {} as Record<string, HealthItem[]>);

  const healthPct = stats.total > 0 ? Math.round((stats.clean / stats.total) * 100) : 100;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Reconciliation & Data Quality" description="Identify and fix data integrity issues across financial records" pageType="insight" />

      {/* Health Score */}
      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${healthPct >= 80 ? "bg-chart-2/10" : healthPct >= 50 ? "bg-warning/10" : "bg-destructive/10"}`}>
              <CheckCircle2 className={`h-5 w-5 ${healthPct >= 80 ? "text-chart-2" : healthPct >= 50 ? "text-warning" : "text-destructive"}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Data Health</p>
              <p className="text-2xl font-bold">{healthPct}%</p>
            </div>
          </div>
          <Progress value={healthPct} className="h-1.5 mt-2" />
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Total Issues</p>
          <p className="text-2xl font-bold text-destructive">{stats.issues}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Clean Records</p>
          <p className="text-2xl font-bold text-chart-2">{stats.clean} / {stats.total}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Voided Entries</p>
          <p className="text-2xl font-bold">{stats.voided}</p>
        </Card>
      </div>

      {/* Issues by Category */}
      {Object.keys(grouped).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-chart-2 mx-auto mb-3" />
            <p className="text-lg font-semibold text-foreground">All Clear</p>
            <p className="text-sm text-muted-foreground">No data quality issues detected. Your financial records are consistent.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([type, typeItems]) => {
            const Icon = typeIcon[type] || AlertTriangle;
            return (
              <Card key={type}>
                <CardHeader className="py-3 px-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-sm">{typeLabel[type] || type}</CardTitle>
                      <Badge variant={typeColor[type] || "secondary"}>{typeItems.length}</Badge>
                    </div>
                    {type === "missing_receipt" && (
                      <Button size="sm" variant="outline" onClick={() => navigate("/documents")}>Upload Receipts →</Button>
                    )}
                    {type === "bill_no_payment" && (
                      <Button size="sm" variant="outline" onClick={() => navigate("/money")}>Record Payment →</Button>
                    )}
                    {type === "no_budget_head" && (
                      <Button size="sm" variant="outline" onClick={() => navigate("/procurement")}>Assign Budget Head →</Button>
                    )}
                    {type === "no_project" && (
                      <Button size="sm" variant="outline" onClick={() => navigate("/procurement")}>Tag to Project →</Button>
                    )}
                    {type === "unlinked_payment" && (
                      <Button size="sm" variant="outline" onClick={() => navigate("/finance")}>Reconcile →</Button>
                    )}
                    {type === "duplicate_warning" && (
                      <Button size="sm" variant="outline" onClick={() => navigate("/procurement")}>Review Duplicates →</Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>Issue</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {typeItems.slice(0, 20).map(item => (
                        <TableRow key={`${type}-${item.id}`}>
                          <TableCell className="font-medium text-sm">{item.label}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{item.detail}</TableCell>
                        </TableRow>
                      ))}
                      {typeItems.length > 20 && (
                        <TableRow>
                          <TableCell colSpan={2} className="text-center text-sm text-muted-foreground">
                            ...and {typeItems.length - 20} more
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
