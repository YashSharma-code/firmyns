import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, CreditCard, Plus, FileCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";
import type { ExpensePayment } from "@/types/domain";

interface Props {
  expense?: any; // null for standalone advance
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
  bankAccounts: any[];
  vendors?: any[];
  projects?: any[];
  budgetHeads?: any[];
  mode?: "bill" | "advance"; // default bill
}

const PAYMENT_TYPES = [
  { value: "advance", label: "Advance" },
  { value: "part_payment", label: "Part Payment" },
  { value: "final_payment", label: "Final Payment" },
  { value: "retention_held", label: "Retention Held" },
  { value: "retention_released", label: "Retention Released" },
];

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function PaymentRecorder({
  expense, open, onOpenChange, onComplete,
  bankAccounts, vendors, projects, budgetHeads,
  mode = "bill",
}: Props) {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [payments, setPayments] = useState<ExpensePayment[]>([]);
  const [dupWarning, setDupWarning] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    payment_type: mode === "advance" ? "advance" : "part_payment",
    amount: "",
    payment_date: new Date().toISOString().split("T")[0],
    bank_account_id: "",
    payment_mode: "",
    reference: "",
    notes: "",
    vendor_id: "",
    project_id: "",
    budget_head_id: "",
  });

  // Load existing payments for this expense
  useEffect(() => {
    if (!company || !open) return;
    if (expense?.id) {
      supabase
        .from("expense_payments")
        .select("*")
        .eq("expense_id", expense.id)
        .eq("is_voided", false)
        .order("payment_date")
        .then(({ data }) => setPayments(data ?? []));
    } else {
      setPayments([]);
    }
  }, [company, open, expense?.id]);

  // Reset form when opening
  useEffect(() => {
    if (open) {
      const balance = expense ? Number(expense.amount) - Number(expense.paid_amount || 0) : 0;
      setForm({
        payment_type: mode === "advance" ? "advance" : "part_payment",
        amount: balance > 0 ? String(balance) : "",
        payment_date: new Date().toISOString().split("T")[0],
        bank_account_id: "",
        payment_mode: "",
        reference: "",
        notes: "",
        vendor_id: expense?.vendor_id || "",
        project_id: expense?.project_id || "",
        budget_head_id: expense?.budget_head_id || "",
      });
      setDupWarning("");
    }
  }, [open, expense, mode]);

  // Duplicate check on reference change
  useEffect(() => {
    if (!form.reference || !company) { setDupWarning(""); return; }
    const check = async () => {
      const { data } = await supabase
        .from("expense_payments")
        .select("id, amount, payment_date")
        .eq("company_id", company.id)
        .eq("reference", form.reference)
        .eq("is_voided", false)
        .limit(1);
      if (data && data.length > 0) {
        setDupWarning(`Possible duplicate: payment with ref "${form.reference}" already exists (${fmt(Number(data[0].amount))} on ${data[0].payment_date})`);
      } else {
        setDupWarning("");
      }
    };
    const timeout = setTimeout(check, 500);
    return () => clearTimeout(timeout);
  }, [form.reference, company]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    setSaving(true);

    const record: Database["public"]["Tables"]["expense_payments"]["Insert"] = {
      company_id: company.id,
      expense_id: expense?.id || null,
      amount: Number(form.amount),
      payment_date: form.payment_date,
      payment_type: form.payment_type,
      bank_account_id: form.bank_account_id || null,
      method: form.payment_mode || null,
      reference: form.reference || null,
      notes: form.notes || null,
    };

    // For advances without a bill, store vendor/project/budget_head
    if (!expense?.id) {
      record.vendor_id = form.vendor_id || null;
      record.project_id = form.project_id || null;
      record.budget_head_id = form.budget_head_id || null;
    }

    const { error } = await supabase.from("expense_payments").insert(record);
    setSaving(false);

    if (error) {
      if (error.message.includes("idx_payment_dedup")) {
        toast({ title: "Duplicate payment detected", description: "A payment with the same bank account, reference, amount, and date already exists.", variant: "destructive" });
      } else {
        toast({ title: "Error", description: error.message, variant: "destructive" });
      }
      return;
    }

    // Update expense status based on payment
    if (expense?.id) {
      const newPaid = Number(expense.paid_amount || 0) + Number(form.amount);
      const newStatus = newPaid >= Number(expense.amount) ? "paid" : "approved";
      await supabase.from("expenses").update({
        paid_amount: newPaid,
        payment_date: form.payment_date,
        payment_mode: form.payment_mode || null,
        transaction_ref: form.reference || null,
        payment_bank_account_id: form.bank_account_id || null,
        status: newStatus as Database["public"]["Enums"]["expense_status"],
      }).eq("id", expense.id);
    }

    // Audit log
    await supabase.from("audit_log").insert({
      company_id: company.id,
      actor_user_id: user.id,
      action: `payment_${form.payment_type}`,
      entity_type: expense?.id ? "expense" : "advance",
      entity_id: expense?.id || null,
      metadata: { amount: Number(form.amount), reference: form.reference, payment_type: form.payment_type },
    });

    // Auto-create payment acknowledgement record
    try {
      // Get the latest payment id
      const { data: latestPayment } = await supabase
        .from("expense_payments")
        .select("id")
        .eq("company_id", company.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (latestPayment) {
        await supabase.from("payment_acknowledgements").insert({
          company_id: company.id,
          expense_payment_id: latestPayment.id,
          vendor_id: expense?.vendor_id || form.vendor_id || null,
          expense_id: expense?.id || null,
          project_id: expense?.project_id || form.project_id || null,
          invoice_number: expense?.invoice_number || null,
          invoice_date: expense?.expense_date || null,
          payment_amount: Number(form.amount),
          payment_date: form.payment_date,
          payment_mode: form.payment_mode || null,
          bank_reference: form.reference || null,
          status: "recorded",
        });
      }
    } catch {
      // Non-critical — don't block payment flow
    }

    toast({ title: "Payment recorded", description: `${PAYMENT_TYPES.find(t => t.value === form.payment_type)?.label} of ${fmt(Number(form.amount))} recorded.` });
    onComplete();
    onOpenChange(false);
  };

  const balance = expense ? Number(expense.amount) - Number(expense.paid_amount || 0) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            {mode === "advance" ? "Record Advance Payment" : "Record Payment"}
          </DialogTitle>
        </DialogHeader>

        {/* Bill summary */}
        {expense && (
          <div className="rounded-lg border p-3 bg-muted/30">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{expense.description || "Expense"}</span>
              <span className="font-mono">{fmt(Number(expense.amount))}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>Paid: {fmt(Number(expense.paid_amount || 0))}</span>
              <span>Balance: {fmt(balance)}</span>
            </div>
          </div>
        )}

        {/* Previous payments */}
        {payments.length > 0 && (
          <div className="border rounded-md overflow-auto max-h-[150px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Date</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                  <TableHead className="text-xs">Ref</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs">{p.payment_date}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{p.payment_type?.replace("_", " ")}</Badge></TableCell>
                    <TableCell className="text-right font-mono text-xs">{fmt(Number(p.amount))}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.reference || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {dupWarning && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs">{dupWarning}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Payment Type *</Label>
              <Select value={form.payment_type} onValueChange={v => setForm(f => ({ ...f, payment_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Amount (₹) *</Label>
              <Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Payment Date *</Label>
              <Input type="date" value={form.payment_date} onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Payment Mode</Label>
              <Select value={form.payment_mode} onValueChange={v => setForm(f => ({ ...f, payment_mode: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {["NEFT", "RTGS", "IMPS", "UPI", "Cheque", "Cash", "DD"].map(m => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Bank Account</Label>
              <Select value={form.bank_account_id} onValueChange={v => setForm(f => ({ ...f, bank_account_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {bankAccounts.map(ba => (
                    <SelectItem key={ba.id} value={ba.id}>{ba.account_name} {ba.bank_name ? `(${ba.bank_name})` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Transaction Ref</Label>
              <Input value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} placeholder="UTR / Cheque #" />
            </div>
          </div>

          {/* Advance-specific fields */}
          {mode === "advance" && !expense && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Vendor *</Label>
                  <Select value={form.vendor_id} onValueChange={v => setForm(f => ({ ...f, vendor_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {(vendors ?? []).map(v => (
                        <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Project *</Label>
                  <Select value={form.project_id} onValueChange={v => setForm(f => ({ ...f, project_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {(projects ?? []).map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Budget Head</Label>
                <Select value={form.budget_head_id} onValueChange={v => setForm(f => ({ ...f, budget_head_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {(budgetHeads ?? []).filter(bh => !form.project_id || bh.project_id === form.project_id).map(bh => (
                      <SelectItem key={bh.id} value={bh.id}>{bh.head_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>

          <Button type="submit" className="w-full" disabled={saving || !form.amount}>
            {saving ? "Recording…" : `Record ${PAYMENT_TYPES.find(t => t.value === form.payment_type)?.label || "Payment"}`}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
