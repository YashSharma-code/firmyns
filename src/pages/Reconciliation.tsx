import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CheckCircle2, Link2, ArrowRight, AlertTriangle, Landmark, Receipt, CreditCard, X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import BankStatementUpload from "@/components/finance/BankStatementUpload";
import type { BankTransaction, BankAccountDisplay } from "@/types/domain";

interface InvoiceSlim {
  id: string;
  invoice_number: string | null;
  total_amount: number;
  paid_amount: number;
  invoice_date: string;
  due_date: string | null;
  status: string;
  customer_id: string | null;
}

interface ExpensePaymentWithJoin {
  id: string;
  amount: number;
  payment_date: string;
  reference: string | null;
  expense?: { description: string; amount: number; vendor_id: string | null } | null;
}

interface ExpenseSlim {
  id: string;
  description: string | null;
  amount: number;
  paid_amount: number | null;
  expense_date: string;
  status: string;
  vendor_id: string | null;
  is_voided: boolean;
  is_deleted: boolean;
}

interface ScoredItem {
  _score: number;
  [key: string]: unknown;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function Reconciliation() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [bankTxns, setBankTxns] = useState<BankTransaction[]>([]);
  const [payments, setPayments] = useState<ExpensePaymentWithJoin[]>([]);
  const [expenses, setExpenses] = useState<ExpenseSlim[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccountDisplay[]>([]);
  const [selectedBank, setSelectedBank] = useState<string>("all");
  const [selectedBankTxn, setSelectedBankTxn] = useState<BankTransaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [invoices, setInvoices] = useState<InvoiceSlim[]>([]);

  const load = useCallback(async () => {
    if (!company) return;
    const [bt, ep, exp, ba, inv] = await Promise.all([
      supabase.from("bank_transactions").select("*").eq("company_id", company.id).order("transaction_date", { ascending: false }).limit(500),
      supabase.from("expense_payments").select("*, expense:expenses(description, amount, vendor_id)").eq("company_id", company.id).eq("is_voided", false).order("payment_date", { ascending: false }).limit(500),
      supabase.from("expenses").select("id, description, amount, paid_amount, expense_date, status, vendor_id, is_voided, is_deleted").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false).order("expense_date", { ascending: false }).limit(500),
      supabase.from("bank_accounts").select("id, account_name, bank_name").eq("company_id", company.id),
      supabase.from("invoices").select("id, invoice_number, total_amount, paid_amount, invoice_date, due_date, status, customer_id").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false).order("invoice_date", { ascending: false }).limit(500),
    ]);
    setBankTxns((bt.data ?? []) as BankTransaction[]);
    setPayments((ep.data ?? []) as unknown as ExpensePaymentWithJoin[]);
    setExpenses((exp.data ?? []) as unknown as ExpenseSlim[]);
    setBankAccounts((ba.data ?? []) as unknown as BankAccountDisplay[]);
    setInvoices((inv.data ?? []) as unknown as InvoiceSlim[]);
  }, [company]);

  useEffect(() => { load(); }, [load]);
  useRefetchOnFocus(load);

  const filteredBankTxns = useMemo(() => {
    if (selectedBank === "all") return bankTxns;
    return bankTxns.filter(t => t.bank_account_id === selectedBank);
  }, [bankTxns, selectedBank]);

  const unreconciledBank = filteredBankTxns.filter(t => !t.is_reconciled);
  const reconciledBank = filteredBankTxns.filter(t => t.is_reconciled);
  const unmatchedPayments = payments.filter(p => {
    return !bankTxns.some(t => t.reconciled_entity_id === p.id);
  });

  const getSuggestions = useCallback((txn: BankTransaction): { payments: (ExpensePaymentWithJoin & ScoredItem)[]; expenses: (ExpenseSlim & ScoredItem)[]; invoices: (InvoiceSlim & ScoredItem)[] } => {
    const txnAmount = Number(txn.debit) > 0 ? Number(txn.debit) : Number(txn.credit);
    const isCredit = Number(txn.credit) > 0;
    const txnDate = txn.transaction_date;
    const txnRef = (txn.reference || txn.description || "").toLowerCase();

    const scoredPayments = payments
      .filter(p => !bankTxns.some(t => t.reconciled_entity_id === p.id && t.is_reconciled))
      .map(p => {
        let score = 0;
        const pAmt = Number(p.amount);
        if (Math.abs(pAmt - txnAmount) < 1) score += 50;
        else if (Math.abs(pAmt - txnAmount) / Math.max(pAmt, txnAmount) < 0.05) score += 30;
        const daysDiff = Math.abs(new Date(p.payment_date).getTime() - new Date(txnDate).getTime()) / (1000 * 60 * 60 * 24);
        if (daysDiff === 0) score += 30;
        else if (daysDiff <= 3) score += 20;
        else if (daysDiff <= 7) score += 10;
        const pRef = (p.reference || "").toLowerCase();
        if (pRef && txnRef && (txnRef.includes(pRef) || pRef.includes(txnRef))) score += 20;
        return { ...p, _score: score } as ExpensePaymentWithJoin & ScoredItem;
      })
      .filter(p => p._score > 0)
      .sort((a, b) => b._score - a._score)
      .slice(0, 10);

    const scoredExpenses = expenses
      .filter(e => Number(e.amount) - Number(e.paid_amount || 0) > 0)
      .map(exp => {
        let score = 0;
        const eAmt = Number(exp.amount);
        const balance = eAmt - Number(exp.paid_amount || 0);
        if (Math.abs(balance - txnAmount) < 1) score += 50;
        else if (Math.abs(eAmt - txnAmount) < 1) score += 40;
        const daysDiff = Math.abs(new Date(exp.expense_date).getTime() - new Date(txnDate).getTime()) / (1000 * 60 * 60 * 24);
        if (daysDiff <= 7) score += 20;
        else if (daysDiff <= 30) score += 10;
        return { ...exp, _score: score } as ExpenseSlim & ScoredItem;
      })
      .filter(e => e._score > 0)
      .sort((a, b) => b._score - a._score)
      .slice(0, 10);

    // Invoice matching — match bank credits to outstanding invoices
    const scoredInvoices = isCredit ? invoices
      .filter(inv => !bankTxns.some(t => t.reconciled_entity_id === inv.id && t.is_reconciled))
      .filter(inv => Number(inv.total_amount) - Number(inv.paid_amount || 0) > 0)
      .map(inv => {
        let score = 0;
        const outstanding = Number(inv.total_amount) - Number(inv.paid_amount || 0);
        if (Math.abs(outstanding - txnAmount) < 1) score += 50;
        else if (Math.abs(Number(inv.total_amount) - txnAmount) < 1) score += 45;
        else if (outstanding > 0 && Math.abs(outstanding - txnAmount) / Math.max(outstanding, txnAmount) < 0.05) score += 30;
        const daysDiff = Math.abs(new Date(inv.invoice_date).getTime() - new Date(txnDate).getTime()) / (1000 * 60 * 60 * 24);
        if (daysDiff <= 7) score += 20;
        else if (daysDiff <= 30) score += 10;
        // Check if invoice number appears in bank description
        const invNum = (inv.invoice_number || "").toLowerCase();
        if (invNum && txnRef && (txnRef.includes(invNum) || invNum.includes(txnRef))) score += 25;
        return { ...inv, _score: score } as InvoiceSlim & ScoredItem;
      })
      .filter(inv => inv._score > 0)
      .sort((a, b) => b._score - a._score)
      .slice(0, 10) : [];

    return { payments: scoredPayments, expenses: scoredExpenses, invoices: scoredInvoices };
  }, [payments, expenses, invoices, bankTxns]);

  const handleReconcile = async (bankTxnId: string, entityId: string, entityType: string) => {
    setSaving(true);
    const { error } = await supabase.from("bank_transactions").update({
      is_reconciled: true,
      reconciled_entity_id: entityId,
      reconciled_entity_type: entityType,
    }).eq("id", bankTxnId);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Reconciled" });
    setSelectedBankTxn(null);
    load();
  };

  const handleUnreconcile = async (bankTxnId: string) => {
    setSaving(true);
    await supabase.from("bank_transactions").update({
      is_reconciled: false,
      reconciled_entity_id: null,
      reconciled_entity_type: null,
    }).eq("id", bankTxnId);
    setSaving(false);
    toast({ title: "Unreconciled" });
    load();
  };

  const totalBankDebits = filteredBankTxns.reduce((s, t) => s + Number(t.debit || 0), 0);
  const totalBankCredits = filteredBankTxns.reduce((s, t) => s + Number(t.credit || 0), 0);
  const totalRecordedPayments = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const difference = totalBankDebits - totalRecordedPayments;
  const reconPct = filteredBankTxns.length > 0 ? Math.round((reconciledBank.length / filteredBankTxns.length) * 100) : 100;

  const suggestions = selectedBankTxn ? getSuggestions(selectedBankTxn) : { payments: [], expenses: [], invoices: [] };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Smart Reconciliation"
        description="Match Bank Statements ↔ Payments ↔ Bills/Expenses ↔ Invoices"
        actions={
          <div className="flex gap-2">
            <Select value={selectedBank} onValueChange={setSelectedBank}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="All Banks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Bank Accounts</SelectItem>
                {bankAccounts.map(ba => (
                  <SelectItem key={ba.id} value={ba.id}>{ba.account_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <BankStatementUpload bankAccounts={bankAccounts} onComplete={load} />
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Reconciliation</p>
          <p className="text-2xl font-bold">{reconPct}%</p>
          <Progress value={reconPct} className="h-1.5 mt-2" />
          <p className="text-xs text-muted-foreground mt-1">{reconciledBank.length} / {filteredBankTxns.length} matched</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Bank Debits</p>
          <p className="text-lg font-bold font-mono">{fmt(totalBankDebits)}</p>
          <p className="text-xs text-muted-foreground">Credits: {fmt(totalBankCredits)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Recorded Payments</p>
          <p className="text-lg font-bold font-mono">{fmt(totalRecordedPayments)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Difference</p>
          <p className={`text-lg font-bold font-mono ${Math.abs(difference) > 0 ? "text-destructive" : "text-chart-2"}`}>
            {fmt(Math.abs(difference))}
          </p>
          <p className="text-xs text-muted-foreground">{unreconciledBank.length} unmatched txns</p>
        </Card>
      </div>

      {/* 3-Panel Layout */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* LEFT: Bank Statement Transactions */}
        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <Landmark className="h-4 w-4" /> Bank Transactions
            </CardTitle>
            <CardDescription className="text-xs">{unreconciledBank.length} unmatched</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-2 max-h-[500px] overflow-y-auto">
            {unreconciledBank.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">All matched ✓</p>
            ) : (
              <div className="space-y-1">
                {unreconciledBank.slice(0, 50).map(txn => {
                  const isDebit = Number(txn.debit) > 0;
                  const amt = isDebit ? Number(txn.debit) : Number(txn.credit);
                  const isSelected = selectedBankTxn?.id === txn.id;
                  return (
                    <div
                      key={txn.id}
                      onClick={() => setSelectedBankTxn(isSelected ? null : txn)}
                      className={`p-2 rounded-md cursor-pointer border text-xs transition-colors ${isSelected ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/50"}`}
                    >
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{txn.transaction_date}</span>
                        <span className={`font-mono font-medium ${isDebit ? "text-destructive" : "text-chart-2"}`}>
                          {isDebit ? "-" : "+"}{fmt(amt)}
                        </span>
                      </div>
                      <p className="truncate mt-0.5">{txn.description || "—"}</p>
                      {txn.reference && <p className="text-muted-foreground truncate">Ref: {txn.reference}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* MIDDLE: Matching Panel */}
        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <Link2 className="h-4 w-4" /> Smart Match
            </CardTitle>
            <CardDescription className="text-xs flex items-center gap-2">
              {selectedBankTxn ? "Select a payment, expense, or invoice to match" : "Click a bank transaction to start matching"}
              {!selectedBankTxn && unreconciledBank.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 text-[10px] ml-auto"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    let matched = 0;
                    for (const txn of unreconciledBank) {
                      const s = getSuggestions(txn);
                      const best = s.payments[0] || s.expenses[0] || s.invoices[0];
                      if (best && best._score >= 70) {
                        const entityType = s.payments[0]?._score >= 70 ? "payment" : s.expenses[0]?._score >= 70 ? "expense" : "invoice";
                        await supabase.from("bank_transactions").update({
                          is_reconciled: true,
                          reconciled_entity_id: best.id,
                          reconciled_entity_type: entityType,
                        }).eq("id", txn.id);
                        matched++;
                      }
                    }
                    setSaving(false);
                    toast({ title: `Auto-matched ${matched} transaction(s)`, description: matched === 0 ? "No high-confidence matches found. Try manual matching." : `${unreconciledBank.length - matched} still need review.` });
                    load();
                  }}
                >
                  ⚡ Auto-Reconcile
                </Button>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-2 max-h-[500px] overflow-y-auto">
            {!selectedBankTxn ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                <ArrowRight className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                Select a bank transaction from the left panel
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg border p-2 bg-primary/5">
                  <p className="text-xs font-medium">{selectedBankTxn.description || "Bank Transaction"}</p>
                  <p className="text-xs text-muted-foreground">{selectedBankTxn.transaction_date} • {fmt(Number(selectedBankTxn.debit) || Number(selectedBankTxn.credit))}</p>
                </div>

                {suggestions.payments.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground mb-1 px-1">Payments</p>
                    {suggestions.payments.map(p => (
                      <div key={p.id} className="flex items-center justify-between p-2 rounded-md border border-transparent hover:bg-muted/50 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <span className="truncate">{p.expense?.description || "Payment"}</span>
                            {p._score >= 50 && <Badge variant="outline" className="text-[9px] border-chart-2/30 text-chart-2">Match</Badge>}
                          </div>
                          <span className="text-muted-foreground">{p.payment_date} • {fmt(Number(p.amount))}</span>
                        </div>
                        <Button size="sm" variant="ghost" onClick={() => handleReconcile(selectedBankTxn.id, p.id, "payment")} disabled={saving}>
                          <Link2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {suggestions.expenses.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground mb-1 px-1">Expenses</p>
                    {suggestions.expenses.map(exp => (
                      <div key={exp.id} className="flex items-center justify-between p-2 rounded-md border border-transparent hover:bg-muted/50 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <span className="truncate">{exp.description || "Expense"}</span>
                            {exp._score >= 50 && <Badge variant="outline" className="text-[9px] border-chart-2/30 text-chart-2">Match</Badge>}
                          </div>
                          <span className="text-muted-foreground">{exp.expense_date} • {fmt(Number(exp.amount))} (bal: {fmt(Number(exp.amount) - Number(exp.paid_amount || 0))})</span>
                        </div>
                        <Button size="sm" variant="ghost" onClick={() => handleReconcile(selectedBankTxn.id, exp.id, "expense")} disabled={saving}>
                          <Link2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {suggestions.invoices.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground mb-1 px-1">Invoices (Money In)</p>
                    {suggestions.invoices.map(inv => (
                      <div key={inv.id} className="flex items-center justify-between p-2 rounded-md border border-transparent hover:bg-muted/50 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <span className="truncate font-mono">{inv.invoice_number || "Invoice"}</span>
                            {inv._score >= 50 && <Badge variant="outline" className="text-[9px] border-chart-2/30 text-chart-2">Match</Badge>}
                          </div>
                          <span className="text-muted-foreground">{inv.invoice_date} • {fmt(Number(inv.total_amount))} (due: {fmt(Number(inv.total_amount) - Number(inv.paid_amount || 0))})</span>
                        </div>
                        <Button size="sm" variant="ghost" onClick={() => handleReconcile(selectedBankTxn.id, inv.id, "invoice")} disabled={saving}>
                          <Link2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {suggestions.payments.length === 0 && suggestions.expenses.length === 0 && suggestions.invoices.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-4">No matching suggestions found</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* RIGHT: Reconciled Items */}
        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" /> Reconciled
            </CardTitle>
            <CardDescription className="text-xs">{reconciledBank.length} matched</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-2 max-h-[500px] overflow-y-auto">
            {reconciledBank.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No reconciled items yet</p>
            ) : (
              <div className="space-y-1">
                {reconciledBank.slice(0, 50).map(txn => {
                  const isDebit = Number(txn.debit) > 0;
                  const amt = isDebit ? Number(txn.debit) : Number(txn.credit);
                  return (
                    <div key={txn.id} className="flex items-center justify-between p-2 rounded-md text-xs border border-chart-2/10 bg-chart-2/5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{txn.description || "—"}</p>
                        <span className="text-muted-foreground">{txn.transaction_date} • {fmt(amt)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="outline" className="text-[9px]">{txn.reconciled_entity_type}</Badge>
                        <Button size="sm" variant="ghost" onClick={() => handleUnreconcile(txn.id)} disabled={saving}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
