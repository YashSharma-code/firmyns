import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link2, CheckCircle2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { BankTransaction } from "@/types/domain";

interface ExpenseSlim {
  id: string;
  description: string | null;
  amount: number;
  paid_amount: number | null;
  expense_date: string;
  status: string;
}

interface InvoiceSlim {
  id: string;
  invoice_number: string | null;
  total_amount: number;
  invoice_date: string;
  status: string;
}

interface Props {
  transaction: BankTransaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReconciled: () => void;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function ExpenseAssignment({ transaction, open, onOpenChange, onReconciled }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [expenses, setExpenses] = useState<ExpenseSlim[]>([]);
  const [invoices, setInvoices] = useState<InvoiceSlim[]>([]);
  const [entityType, setEntityType] = useState<string>("expense");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!company || !open) return;
    const load = async () => {
      const [exp, inv] = await Promise.all([
        supabase
          .from("expenses")
          .select("id, description, amount, paid_amount, expense_date, status")
          .eq("company_id", company.id)
          .order("expense_date", { ascending: false })
          .limit(200),
        supabase
          .from("invoices")
          .select("id, invoice_number, total_amount, invoice_date, status")
          .eq("company_id", company.id)
          .order("invoice_date", { ascending: false })
          .limit(200),
      ]);
      setExpenses((exp.data ?? []) as unknown as ExpenseSlim[]);
      setInvoices((inv.data ?? []) as unknown as InvoiceSlim[]);
    };
    load();
  }, [company, open]);

  const handleAssign = async (entityId: string, type: string) => {
    if (!transaction) return;
    setSaving(true);
    const { error } = await supabase
      .from("bank_transactions")
      .update({
        is_reconciled: true,
        reconciled_entity_type: type,
        reconciled_entity_id: entityId,
      })
      .eq("id", transaction.id);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Transaction reconciled" });
    onReconciled();
    onOpenChange(false);
  };

  const handleUnassign = async () => {
    if (!transaction) return;
    setSaving(true);
    const { error } = await supabase
      .from("bank_transactions")
      .update({
        is_reconciled: false,
        reconciled_entity_type: null,
        reconciled_entity_id: null,
      })
      .eq("id", transaction.id);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Assignment removed" });
    onReconciled();
    onOpenChange(false);
  };

  if (!transaction) return null;

  const txnAmount = Number(transaction.debit) > 0 ? Number(transaction.debit) : Number(transaction.credit);
  const isDebit = Number(transaction.debit) > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" /> Assign Transaction
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border p-3 bg-muted/30">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium">{transaction.description || "No description"}</p>
                <p className="text-xs text-muted-foreground">{transaction.transaction_date}</p>
              </div>
              <div className="text-right">
                <p className={`font-mono font-semibold ${isDebit ? "text-destructive" : "text-chart-2"}`}>
                  {isDebit ? "-" : "+"}{fmt(txnAmount)}
                </p>
                <Badge variant="outline" className="text-xs">{isDebit ? "Debit" : "Credit"}</Badge>
              </div>
            </div>
          </div>

          {transaction.is_reconciled && (
            <div className="flex items-center justify-between rounded-lg border border-chart-2/20 bg-chart-2/5 p-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-chart-2" />
                <span className="text-sm">Assigned to {transaction.reconciled_entity_type}: {transaction.reconciled_entity_id?.slice(0, 8)}</span>
              </div>
              <Button size="sm" variant="ghost" onClick={handleUnassign} disabled={saving}>
                <X className="h-4 w-4 mr-1" /> Remove
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <Select value={entityType} onValueChange={setEntityType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">Match to Expense (Debit)</SelectItem>
                <SelectItem value="invoice">Match to Invoice (Credit)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {entityType === "expense" ? (
            <div className="border rounded-md overflow-auto max-h-[350px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground text-sm py-4">
                        No expenses found
                      </TableCell>
                    </TableRow>
                  ) : (
                    expenses.map(exp => {
                      const amtMatch = Math.abs(Number(exp.amount) - txnAmount) < 1;
                      return (
                        <TableRow key={exp.id} className={amtMatch ? "bg-chart-2/5" : ""}>
                          <TableCell className="text-sm">{exp.expense_date}</TableCell>
                          <TableCell className="text-sm max-w-[150px] truncate">
                            {exp.description || "—"}
                            {amtMatch && <Badge variant="outline" className="ml-2 text-xs text-chart-2 border-chart-2/30">Amount match</Badge>}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm">{fmt(Number(exp.amount))}</TableCell>
                          <TableCell><Badge variant="secondary" className="capitalize text-xs">{exp.status}</Badge></TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleAssign(exp.id, "expense")}
                              disabled={saving}
                            >
                              <Link2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="border rounded-md overflow-auto max-h-[350px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Invoice #</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground text-sm py-4">
                        No invoices found
                      </TableCell>
                    </TableRow>
                  ) : (
                    invoices.map(inv => {
                      const amtMatch = Math.abs(Number(inv.total_amount) - txnAmount) < 1;
                      return (
                        <TableRow key={inv.id} className={amtMatch ? "bg-chart-2/5" : ""}>
                          <TableCell className="text-sm">{inv.invoice_date}</TableCell>
                          <TableCell className="text-sm">
                            {inv.invoice_number}
                            {amtMatch && <Badge variant="outline" className="ml-2 text-xs text-chart-2 border-chart-2/30">Amount match</Badge>}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm">{fmt(Number(inv.total_amount))}</TableCell>
                          <TableCell><Badge variant="secondary" className="capitalize text-xs">{inv.status}</Badge></TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleAssign(inv.id, "invoice")}
                              disabled={saving}
                            >
                              <Link2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
