import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, X, ArrowDownLeft, ArrowUpRight, Loader2, Sparkles } from "lucide-react";

const CATEGORIES = [
  "Office Supplies", "Software & Tools", "Professional Services", "Travel",
  "Rent & Utilities", "Salaries & Wages", "Marketing", "Equipment",
  "Maintenance", "Insurance", "Revenue", "Grant", "Refund", "Other",
];

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

interface PendingTx {
  id: string;
  transaction_date: string;
  amount: number;
  direction: string;
  counterparty: string;
  reference: string;
  description: string;
  source: string;
  is_recurring: boolean;
  recurring_label: string;
}

export default function TransactionConfirmation() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [pending, setPending] = useState<PendingTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [categories, setCategories] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!company) return;
    const { data } = await (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> })
      .from("pending_transactions")
      .select("*")
      .eq("company_id", company.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(20);
    setPending((data ?? []) as unknown as PendingTx[]);
    setLoading(false);
  }, [company]);

  useEffect(() => { load(); }, [load]);

  const confirm = async (tx: PendingTx) => {
    if (!company || !user) return;
    setConfirming(tx.id);
    const cat = categories[tx.id] || "Other";

    try {
      if (tx.direction === "out") {
        const { data: exp, error } = await supabase.from("expenses").insert([{
          company_id: company.id,
          project_id: "",
          description: tx.description || tx.counterparty || "Bank transaction",
          amount: Math.abs(tx.amount),
          expense_date: tx.transaction_date || new Date().toISOString().split("T")[0],
          status: "approved" as const,
          purpose_note: cat,
          created_by: user.id,
        }]).select("id").single();
        if (error) throw error;

        await (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> }).from("pending_transactions").update({
          status: "confirmed",
          confirmed_category: cat,
          linked_expense_id: exp?.id,
          confirmed_by: user.id,
          confirmed_at: new Date().toISOString(),
        }).eq("id", tx.id);
      } else {
        const { data: inv, error } = await supabase.from("invoices").insert([{
          company_id: company.id,
          project_id: "",
          invoice_number: `REC-${Date.now().toString(36).toUpperCase()}`,
          total_amount: Math.abs(tx.amount),
          taxable_value: Math.abs(tx.amount),
          invoice_date: tx.transaction_date || new Date().toISOString().split("T")[0],
          due_date: tx.transaction_date || new Date().toISOString().split("T")[0],
          status: "paid" as const,
          paid_amount: Math.abs(tx.amount),
          customer_id: "",
        }]).select("id").single();
        if (error) throw error;

        await (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> }).from("pending_transactions").update({
          status: "confirmed",
          confirmed_category: cat,
          linked_invoice_id: inv?.id,
          confirmed_by: user.id,
          confirmed_at: new Date().toISOString(),
        }).eq("id", tx.id);
      }

      toast({ title: "Transaction confirmed" });
      setPending(p => p.filter(t => t.id !== tx.id));
    } catch (err: unknown) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Unknown error", variant: "destructive" });
    } finally {
      setConfirming(null);
    }
  };

  const dismiss = async (txId: string) => {
    await (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> }).from("pending_transactions").update({ status: "dismissed" }).eq("id", txId);
    setPending(p => p.filter(t => t.id !== txId));
  };

  if (loading) return <p className="text-sm text-muted-foreground py-4 text-center">Loading…</p>;
  if (pending.length === 0) return null;

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-primary" />
          Confirm Transactions
          <Badge variant="secondary" className="ml-auto">{pending.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {pending.slice(0, 5).map(tx => (
          <div key={tx.id} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center gap-2">
              {tx.direction === "out" ? (
                <ArrowUpRight className="h-4 w-4 text-destructive shrink-0" />
              ) : (
                <ArrowDownLeft className="h-4 w-4 text-chart-2 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {fmt(Math.abs(tx.amount))} {tx.direction === "out" ? "paid to" : "received from"} {tx.counterparty || "Unknown"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tx.transaction_date} · {tx.source.replace("_", " ")}
                  {tx.is_recurring && tx.recurring_label && (
                    <Badge variant="outline" className="ml-1 text-[9px]">{tx.recurring_label}</Badge>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={categories[tx.id] || ""}
                onValueChange={v => setCategories(c => ({ ...c, [tx.id]: v }))}
              >
                <SelectTrigger className="h-8 text-xs flex-1">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button size="sm" className="h-8 text-xs" onClick={() => confirm(tx)} disabled={confirming === tx.id}>
                {confirming === tx.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3 mr-1" />}
                Confirm
              </Button>
              <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => dismiss(tx.id)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
        {pending.length > 5 && (
          <p className="text-xs text-muted-foreground text-center">+{pending.length - 5} more pending</p>
        )}
      </CardContent>
    </Card>
  );
}
