import { useEffect, useState } from "react";
import LeasesTab from "@/components/leases/LeasesTab";
import PaymentRecorder from "@/components/finance/PaymentRecorder";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ShoppingCart, Plus, FileText, ClipboardList, FileCheck, ArrowRight, CheckCircle2, AlertTriangle, IndianRupee, XCircle, RotateCcw, Receipt } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generatePaymentAckPDF } from "@/lib/pdf-generator-ack";
import type { Database } from "@/integrations/supabase/types";

const QUOTE_THRESHOLD = 1000000; // ₹10L

export default function Procurement() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  type ExpenseRow = {
    id: string; expense_date: string; description: string | null; amount: number;
    paid_amount: number | null; due_date: string | null; status: string;
    vendor_id: string | null; budget_head_id: string | null; payment_date: string | null;
    payment_mode: string | null; transaction_ref: string | null; is_voided: boolean;
    is_deleted: boolean; invoice_number: string | null; gst_amount: number | null;
    gst_type: string | null; cgst_amount: number | null; sgst_amount: number | null;
    igst_amount: number | null; hsn_sac: string | null; eway_bill_number: string | null;
    project_id?: string | null;
    project?: { name: string } | null; vendor?: { name: string; gstin: string | null } | null;
    budget_head?: { head_name: string } | null;
  };
  type PRRow = {
    id: string; title: string; estimated_value: number; status: string;
    required_by: string | null; description: string | null; project_id?: string | null;
    project?: { name: string } | null;
  };
  type PORow = {
    id: string; po_number: string; po_date: string; total_amount: number; status: string;
    vendor?: { name: string } | null;
  };
  type VQRow = {
    id: string; purchase_request_id: string; vendor_id: string; amount: number;
    total_amount: number; quotation_ref: string | null; notes: string | null; status: string;
    vendor?: { name: string } | null; purchase_request?: { title: string } | null;
  };
  type CSRow = {
    id: string; purchase_request_id: string; required_quotes: number;
    policy_threshold: number; status: string; justification: string | null;
    purchase_request?: { title: string } | null;
  };
  type BudgetHeadRow = { id: string; head_name: string; project_id: string };
  type BankAccountRow = { id: string; account_name: string; bank_name: string | null };

  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidExpense, setVoidExpense] = useState<ExpenseRow | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [prs, setPrs] = useState<PRRow[]>([]);
  const [pos, setPos] = useState<PORow[]>([]);
  const [vqs, setVqs] = useState<VQRow[]>([]);
  const [css, setCss] = useState<CSRow[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [vendors, setVendors] = useState<{ id: string; name: string; gstin?: string | null }[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expOpen, setExpOpen] = useState(false);
  const [prOpen, setPrOpen] = useState(false);
  const [vqOpen, setVqOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [payExpense, setPayExpense] = useState<ExpenseRow | null>(null);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [selectedPR, setSelectedPR] = useState<PRRow | null>(null);
  const [budgetHeads, setBudgetHeads] = useState<BudgetHeadRow[]>([]);
  const [expForm, setExpForm] = useState({ project_id: "", description: "", amount: "", purpose_note: "", due_date: "", vendor_id: "", budget_head_id: "", gst_rate: "", expense_date: "", hsn_sac: "", place_of_supply: "", vendor_gstin: "", eway_bill_number: "", eway_bill_date: "" });
  const [prForm, setPrForm] = useState({ project_id: "", title: "", description: "", estimated_value: "", required_by: "" });
  const [vqForm, setVqForm] = useState({ purchase_request_id: "", vendor_id: "", amount: "", total_amount: "", quotation_ref: "", notes: "" });
  const [payForm, setPayForm] = useState({ payment_date: "", payment_mode: "", transaction_ref: "", bank_account_id: "", amount: "" }); // kept for compat

  const fetchAll = async () => {
    if (!company) return;
    const [exp, prj, prData, poData, vqData, csData, vendorData, bhData, baData] = await Promise.all([
      supabase.from("expenses").select("id, expense_date, description, amount, paid_amount, due_date, status, vendor_id, budget_head_id, payment_date, payment_mode, transaction_ref, is_voided, is_deleted, invoice_number, gst_amount, gst_type, cgst_amount, sgst_amount, igst_amount, hsn_sac, eway_bill_number, project:projects(name), vendor:contacts(name, gstin), budget_head:project_budget_heads(head_name)").eq("company_id", company.id).eq("is_deleted", false).order("expense_date", { ascending: false }).limit(200),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
      supabase.from("purchase_requests").select("id, title, estimated_value, status, required_by, description, project:projects(name)").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("purchase_orders").select("id, po_number, po_date, total_amount, status, vendor:contacts(name)").eq("company_id", company.id).order("po_date", { ascending: false }),
      supabase.from("vendor_quotations").select("*, vendor:contacts(name), purchase_request:purchase_requests(title)").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("comparative_statements").select("*, purchase_request:purchase_requests(title)").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("contacts").select("id, name, gstin").eq("company_id", company.id).eq("type", "vendor"),
      supabase.from("project_budget_heads").select("id, head_name, project_id").eq("company_id", company.id),
      supabase.from("bank_accounts").select("id, account_name, bank_name").eq("company_id", company.id),
    ]);
    setExpenses((exp.data ?? []) as unknown as ExpenseRow[]);
    setProjects(prj.data ?? []);
    setPrs((prData.data ?? []) as unknown as PRRow[]);
    setPos((poData.data ?? []) as unknown as PORow[]);
    setVqs((vqData.data ?? []) as unknown as VQRow[]);
    setCss((csData.data ?? []) as unknown as CSRow[]);
    setVendors(vendorData.data ?? []);
    setBudgetHeads((bhData.data ?? []) as unknown as BudgetHeadRow[]);
    setBankAccounts((baData.data ?? []) as unknown as BankAccountRow[]);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, [company]);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    const gstRate = Number(expForm.gst_rate) || 0;
    const amount = Number(expForm.amount);
    const gstAmount = gstRate > 0 ? Math.round(amount * gstRate / 100) : 0;
    const intra = expForm.place_of_supply && company.gstin ? expForm.place_of_supply === company.gstin.slice(0, 2) : true;
    const { error } = await supabase.from("expenses").insert({
      company_id: company.id, project_id: expForm.project_id, description: expForm.description,
      amount, purpose_note: expForm.purpose_note || null,
      due_date: expForm.due_date || null, created_by: user.id,
      vendor_id: expForm.vendor_id || null,
      budget_head_id: expForm.budget_head_id || null,
      gst_rate: gstRate, gst_amount: gstAmount,
      expense_date: expForm.expense_date || new Date().toISOString().split("T")[0],
      hsn_sac: expForm.hsn_sac || null,
      place_of_supply: expForm.place_of_supply || null,
      vendor_gstin: expForm.vendor_gstin || null,
      gst_type: intra ? "intra" : "inter",
      cgst_amount: intra ? gstAmount / 2 : 0,
      sgst_amount: intra ? gstAmount / 2 : 0,
      igst_amount: intra ? 0 : gstAmount,
      eway_bill_number: expForm.eway_bill_number || null,
      eway_bill_date: expForm.eway_bill_date || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Expense recorded", description: "This expense is now reflected across all modules." });
    setExpForm({ project_id: "", description: "", amount: "", purpose_note: "", due_date: "", vendor_id: "", budget_head_id: "", gst_rate: "", expense_date: "", hsn_sac: "", place_of_supply: "", vendor_gstin: "", eway_bill_number: "", eway_bill_date: "" });
    setExpOpen(false);
    fetchAll();
  };

  const handleCreatePR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    const { error } = await supabase.from("purchase_requests").insert({
      company_id: company.id, project_id: prForm.project_id, title: prForm.title,
      description: prForm.description || null, estimated_value: Number(prForm.estimated_value) || 0,
      required_by: prForm.required_by || null, created_by: user.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Purchase request created" });
    setPrForm({ project_id: "", title: "", description: "", estimated_value: "", required_by: "" });
    setPrOpen(false);
    fetchAll();
  };

  const handleAddQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("vendor_quotations").insert({
      company_id: company.id, purchase_request_id: vqForm.purchase_request_id,
      vendor_id: vqForm.vendor_id, amount: Number(vqForm.amount) || 0,
      total_amount: Number(vqForm.total_amount) || Number(vqForm.amount) || 0,
      quotation_ref: vqForm.quotation_ref || null, notes: vqForm.notes || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    // Update PR status
    await supabase.from("purchase_requests").update({ status: "quotations_open" }).eq("id", vqForm.purchase_request_id);
    toast({ title: "Vendor quotation added" });
    setVqForm({ purchase_request_id: "", vendor_id: "", amount: "", total_amount: "", quotation_ref: "", notes: "" });
    setVqOpen(false);
    fetchAll();
  };

  const generateCS = async (prId: string) => {
    if (!company) return;
    const prQuotes = vqs.filter(v => v.purchase_request_id === prId);
    const pr = prs.find(p => p.id === prId);
    const needsQuotes = Number(pr?.estimated_value || 0) >= QUOTE_THRESHOLD;
    if (needsQuotes && prQuotes.length < 3) {
      toast({ title: "Insufficient quotations", description: `Need at least 3 quotations for purchases ≥₹10L. Currently have ${prQuotes.length}.`, variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("comparative_statements").insert({
      company_id: company.id, purchase_request_id: prId,
      required_quotes: needsQuotes ? 3 : 1,
      policy_threshold: QUOTE_THRESHOLD,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Comparative Statement generated" });
    fetchAll();
  };

  const approveCS = async (csId: string, prId: string) => {
    if (!company || !user) return;
    await Promise.all([
      supabase.from("comparative_statements").update({ status: "approved", approved_by: user.id, approved_at: new Date().toISOString() }).eq("id", csId),
      supabase.from("purchase_requests").update({ status: "approved" }).eq("id", prId),
    ]);
    toast({ title: "Comparative Statement approved" });
    fetchAll();
  };

  const createPOFromPR = async (prId: string) => {
    if (!company || !user) return;
    const prQuotes = vqs.filter(v => v.purchase_request_id === prId);
    const selected = prQuotes.find(v => v.status === "selected") || prQuotes.sort((a, b) => Number(a.total_amount) - Number(b.total_amount))[0];
    if (!selected) { toast({ title: "No quotation to create PO from", variant: "destructive" }); return; }
    const pr = prs.find(p => p.id === prId);
    const poNum = `PO-${Date.now().toString(36).toUpperCase()}`;
    const { error } = await supabase.from("purchase_orders").insert({
      company_id: company.id, project_id: pr?.project_id || projects[0]?.id,
      vendor_id: selected.vendor_id, po_number: poNum, total_amount: Number(selected.total_amount),
      purchase_request_id: prId,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await supabase.from("purchase_requests").update({ status: "po_created" }).eq("id", prId);
    await supabase.from("vendor_quotations").update({ status: "selected" }).eq("id", selected.id);
    toast({ title: `PO ${poNum} created` });
    fetchAll();
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    // Now handled by PaymentRecorder component
    setPayOpen(false);
    setPayExpense(null);
    fetchAll();
  };

  const openPayDialog = (exp: ExpenseRow) => {
    setPayExpense(exp);
    setPayOpen(true);
  };

  const handleVoidExpense = async () => {
    if (!voidExpense || !user || !company) return;
    const { error } = await supabase.from("expenses").update({
      is_voided: true,
      voided_at: new Date().toISOString(),
      voided_by: user.id,
      void_reason: voidReason || "Voided by user",
    }).eq("id", voidExpense.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    // Audit log
    await supabase.from("audit_log").insert({
      company_id: company.id,
      actor_user_id: user.id,
      action: "voided",
      entity_type: "expense",
      entity_id: voidExpense.id,
      metadata: { reason: voidReason, amount: voidExpense.amount, description: voidExpense.description },
    });
    toast({ title: "Expense voided", description: "This entry is excluded from all totals and reports." });
    setVoidOpen(false);
    setVoidExpense(null);
    setVoidReason("");
    fetchAll();
  };

  const handleReverseExpense = async (exp: ExpenseRow) => {
    if (!company || !user) return;
    const { error } = await supabase.from("expenses").insert({
      company_id: company.id,
      project_id: exp.project_id || null,
      description: `[REVERSAL] ${exp.description || "Expense"}`,
      amount: -Number(exp.amount),
      paid_amount: -Number(exp.paid_amount || 0),
      vendor_id: exp.vendor_id || null,
      budget_head_id: exp.budget_head_id || null,
      expense_date: new Date().toISOString().split("T")[0],
      created_by: user.id,
      reversal_of_id: exp.id,
      status: "paid" as Database["public"]["Enums"]["expense_status"],
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await supabase.from("audit_log").insert({
      company_id: company.id,
      actor_user_id: user.id,
      action: "reversed",
      entity_type: "expense",
      entity_id: exp.id,
      metadata: { amount: exp.amount, description: exp.description },
    });
    toast({ title: "Reversal entry created", description: "An equal and opposite adjustment has been recorded." });
    fetchAll();
  };

  const generateAckFromExpense = async (exp: ExpenseRow) => {
    if (!company) return;
    const vendor = vendors.find(v => v.id === exp.vendor_id);
    const paidAmount = Number(exp.paid_amount || 0);
    if (paidAmount <= 0) { toast({ title: "No payments recorded for this expense", variant: "destructive" }); return; }

    // Generate PDF immediately
    generatePaymentAckPDF({
      companyName: company.name || "",
      companyAddress: company.address || "",
      vendorName: vendor?.name || (exp.vendor as { name?: string } | null)?.name || "—",
      vendorGstin: vendor?.gstin || (exp.vendor as { gstin?: string } | null)?.gstin || "",
      invoiceNumber: exp.invoice_number || "",
      invoiceDate: exp.expense_date || "",
      poReference: "",
      paymentAmount: paidAmount,
      paymentDate: exp.payment_date || exp.expense_date || new Date().toISOString().split("T")[0],
      paymentMode: exp.payment_mode || "",
      bankReference: exp.transaction_ref || "",
      projectName: (exp.project as { name?: string } | null)?.name || "",
      grantName: "",
      trancheName: "",
      status: "recorded",
    });
    toast({ title: "Payment receipt generated", description: "PDF opened in a new tab for printing." });
  };

  const checkPaymentDuplicate = async (ref: string, amount: number, date: string): Promise<boolean> => {
    if (!company || !ref) return false;
    const { data } = await supabase.from("expenses")
      .select("id")
      .eq("company_id", company.id)
      .eq("transaction_ref", ref)
      .eq("is_deleted", false)
      .eq("is_voided", false)
      .limit(1);
    return (data ?? []).length > 0;
  };
  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    committed: "outline", booked: "outline", draft: "secondary", submitted: "outline", approved: "default", paid: "default", rejected: "destructive",
    quotations_open: "outline", po_created: "default", closed: "secondary", pending: "secondary", selected: "default",
  };

  const getPRQuoteCount = (prId: string) => vqs.filter(v => v.purchase_request_id === prId).length;
  const getPRCS = (prId: string) => css.find(c => c.purchase_request_id === prId);

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <Button size="sm" variant="outline" onClick={() => setAdvanceOpen(true)}>
          <IndianRupee className="mr-1.5 h-4 w-4" /> Record Advance
        </Button>
        <Dialog open={vqOpen} onOpenChange={setVqOpen}>
          <DialogTrigger asChild><Button size="sm" variant="outline"><FileCheck className="mr-1.5 h-4 w-4" /> Add Quotation</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Vendor Quotation</DialogTitle></DialogHeader>
            <form onSubmit={handleAddQuotation} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Purchase Request *</Label>
                <Select value={vqForm.purchase_request_id} onValueChange={v => setVqForm(f => ({ ...f, purchase_request_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select PR" /></SelectTrigger>
                  <SelectContent>{prs.filter(p => p.status !== "po_created" && p.status !== "closed").map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Vendor *</Label>
                <Select value={vqForm.vendor_id} onValueChange={v => setVqForm(f => ({ ...f, vendor_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
                  <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Amount (₹)</Label><Input type="number" value={vqForm.amount} onChange={e => setVqForm(f => ({ ...f, amount: e.target.value }))} required /></div>
                <div className="space-y-2"><Label>Total incl. GST (₹)</Label><Input type="number" value={vqForm.total_amount} onChange={e => setVqForm(f => ({ ...f, total_amount: e.target.value }))} /></div>
              </div>
              <div className="space-y-2"><Label>Quotation Ref</Label><Input value={vqForm.quotation_ref} onChange={e => setVqForm(f => ({ ...f, quotation_ref: e.target.value }))} placeholder="VQ/2026/001" /></div>
              <div className="space-y-2"><Label>Notes</Label><Textarea value={vqForm.notes} onChange={e => setVqForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <Button type="submit" className="w-full" disabled={!vqForm.purchase_request_id || !vqForm.vendor_id}>Add Quotation</Button>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog open={prOpen} onOpenChange={setPrOpen}>
          <DialogTrigger asChild><Button size="sm" variant="outline"><ClipboardList className="mr-1.5 h-4 w-4" /> New PR</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Purchase Request</DialogTitle></DialogHeader>
            <form onSubmit={handleCreatePR} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Project *</Label>
                <Select value={prForm.project_id} onValueChange={v => setPrForm(f => ({ ...f, project_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Title *</Label><Input value={prForm.title} onChange={e => setPrForm(f => ({ ...f, title: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Description</Label><Input value={prForm.description} onChange={e => setPrForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Estimated Value (₹)</Label><Input type="number" value={prForm.estimated_value} onChange={e => setPrForm(f => ({ ...f, estimated_value: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Required By</Label><Input type="date" value={prForm.required_by} onChange={e => setPrForm(f => ({ ...f, required_by: e.target.value }))} /></div>
              </div>
              {Number(prForm.estimated_value) >= QUOTE_THRESHOLD && (
                <div className="flex items-center gap-2 text-sm text-warning bg-warning/10 px-3 py-2 rounded-md">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Value ≥₹10L — minimum 3 vendor quotations required before PO can be issued.</span>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={!prForm.project_id || !prForm.title}>Create PR</Button>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog open={expOpen} onOpenChange={setExpOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Record Expense</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Record Expense</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateExpense} className="space-y-4 pt-2 max-h-[70vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Project *</Label>
                  <Select value={expForm.project_id} onValueChange={v => setExpForm(f => ({ ...f, project_id: v, budget_head_id: "" }))}>
                    <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                    <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Budget Head</Label>
                  <Select value={expForm.budget_head_id} onValueChange={v => setExpForm(f => ({ ...f, budget_head_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select head" /></SelectTrigger>
                    <SelectContent>
                      {budgetHeads.filter(bh => !expForm.project_id || bh.project_id === expForm.project_id).map(bh => (
                        <SelectItem key={bh.id} value={bh.id}>{bh.head_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>Description *</Label><Input value={expForm.description} onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} required placeholder="e.g. Lab equipment purchase" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Amount (₹) *</Label><Input type="number" step="0.01" value={expForm.amount} onChange={e => setExpForm(f => ({ ...f, amount: e.target.value }))} required /></div>
                <div className="space-y-2">
                  <Label>GST Rate (%)</Label>
                  <Select value={expForm.gst_rate} onValueChange={v => setExpForm(f => ({ ...f, gst_rate: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">0% (Exempt)</SelectItem>
                      <SelectItem value="5">5%</SelectItem>
                      <SelectItem value="12">12%</SelectItem>
                      <SelectItem value="18">18%</SelectItem>
                      <SelectItem value="28">28%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Expense Date</Label><Input type="date" value={expForm.expense_date} onChange={e => setExpForm(f => ({ ...f, expense_date: e.target.value }))} /></div>
              </div>

              {Number(expForm.gst_rate) > 0 && Number(expForm.amount) > 0 && (() => {
                const amt = Number(expForm.amount);
                const rate = Number(expForm.gst_rate);
                const gst = Math.round(amt * rate / 100);
                const intra = expForm.place_of_supply && company?.gstin ? expForm.place_of_supply === company.gstin.slice(0, 2) : true;
                return (
                  <div className="rounded-md bg-muted/50 px-3 py-2 text-xs space-y-1">
                    <div className="flex justify-between font-medium"><span>GST Breakdown</span><span className="font-mono">₹{gst.toLocaleString("en-IN")}</span></div>
                    {intra ? (
                      <>
                        <div className="flex justify-between text-muted-foreground"><span>CGST ({rate / 2}%)</span><span className="font-mono">₹{(gst / 2).toLocaleString("en-IN")}</span></div>
                        <div className="flex justify-between text-muted-foreground"><span>SGST ({rate / 2}%)</span><span className="font-mono">₹{(gst / 2).toLocaleString("en-IN")}</span></div>
                      </>
                    ) : (
                      <div className="flex justify-between text-muted-foreground"><span>IGST ({rate}%)</span><span className="font-mono">₹{gst.toLocaleString("en-IN")}</span></div>
                    )}
                    <div className="flex justify-between font-semibold border-t pt-1 mt-1"><span>Total incl. GST</span><span className="font-mono">₹{(amt + gst).toLocaleString("en-IN")}</span></div>
                    <Badge variant="outline" className="text-[10px] mt-1">{intra ? "Intra-State (CGST+SGST)" : "Inter-State (IGST)"}</Badge>
                  </div>
                );
              })()}

              <div className="rounded-md border border-dashed p-3 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">GST Compliance Fields</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2"><Label>HSN/SAC Code</Label><Input value={expForm.hsn_sac} onChange={e => setExpForm(f => ({ ...f, hsn_sac: e.target.value }))} placeholder="e.g. 8471" /></div>
                  <div className="space-y-2">
                    <Label>Place of Supply</Label>
                    <Select value={expForm.place_of_supply} onValueChange={v => setExpForm(f => ({ ...f, place_of_supply: v }))}>
                      <SelectTrigger><SelectValue placeholder="State code" /></SelectTrigger>
                      <SelectContent>
                        {[
                          { code: "01", name: "Jammu & Kashmir" }, { code: "02", name: "Himachal Pradesh" },
                          { code: "03", name: "Punjab" }, { code: "04", name: "Chandigarh" },
                          { code: "05", name: "Uttarakhand" }, { code: "06", name: "Haryana" },
                          { code: "07", name: "Delhi" }, { code: "08", name: "Rajasthan" },
                          { code: "09", name: "Uttar Pradesh" }, { code: "10", name: "Bihar" },
                          { code: "11", name: "Sikkim" }, { code: "12", name: "Arunachal Pradesh" },
                          { code: "13", name: "Nagaland" }, { code: "14", name: "Manipur" },
                          { code: "15", name: "Mizoram" }, { code: "16", name: "Tripura" },
                          { code: "17", name: "Meghalaya" }, { code: "18", name: "Assam" },
                          { code: "19", name: "West Bengal" }, { code: "20", name: "Jharkhand" },
                          { code: "21", name: "Odisha" }, { code: "22", name: "Chhattisgarh" },
                          { code: "23", name: "Madhya Pradesh" }, { code: "24", name: "Gujarat" },
                          { code: "27", name: "Maharashtra" }, { code: "29", name: "Karnataka" },
                          { code: "30", name: "Goa" }, { code: "32", name: "Kerala" },
                          { code: "33", name: "Tamil Nadu" }, { code: "36", name: "Telangana" },
                          { code: "37", name: "Andhra Pradesh" },
                        ].map(s => <SelectItem key={s.code} value={s.code}>{s.code} – {s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Vendor GSTIN</Label><Input value={expForm.vendor_gstin} onChange={e => setExpForm(f => ({ ...f, vendor_gstin: e.target.value }))} placeholder="22AAAAA0000A1Z5" /></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Vendor</Label>
                  <Select value={expForm.vendor_id} onValueChange={v => {
                    setExpForm(f => ({ ...f, vendor_id: v }));
                    const vendor = vendors.find(vn => vn.id === v);
                    if (vendor?.gstin) setExpForm(f => ({ ...f, vendor_gstin: vendor.gstin }));
                  }}>
                    <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
                    <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Due Date</Label><Input type="date" value={expForm.due_date} onChange={e => setExpForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              </div>

              <div className="rounded-md border border-dashed p-3 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">E-way Bill (if applicable)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>E-way Bill Number</Label><Input value={expForm.eway_bill_number} onChange={e => setExpForm(f => ({ ...f, eway_bill_number: e.target.value }))} placeholder="Optional" /></div>
                  <div className="space-y-2"><Label>E-way Bill Date</Label><Input type="date" value={expForm.eway_bill_date} onChange={e => setExpForm(f => ({ ...f, eway_bill_date: e.target.value }))} /></div>
                </div>
              </div>

              <div className="space-y-2"><Label>Purpose Note</Label><Input value={expForm.purpose_note} onChange={e => setExpForm(f => ({ ...f, purpose_note: e.target.value }))} placeholder="Justification or notes" /></div>

              <Button type="submit" className="w-full" disabled={!expForm.project_id}>Record Expense</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="purchase-requests">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="purchase-requests">PRs ({prs.length})</TabsTrigger>
          <TabsTrigger value="quotations">Quotations ({vqs.length})</TabsTrigger>
          <TabsTrigger value="comparative">CS ({css.length})</TabsTrigger>
          <TabsTrigger value="purchase-orders">POs ({pos.length})</TabsTrigger>
          <TabsTrigger value="expenses">Expense Register ({expenses.length})</TabsTrigger>
          <TabsTrigger value="leases">Rentals & Leases</TabsTrigger>
        </TabsList>

        {/* Purchase Requests */}
        <TabsContent value="purchase-requests" className="mt-4">
          {prs.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No purchase requests" description="Create a PR to start the procurement workflow." actionLabel="New PR" onAction={() => setPrOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Title</TableHead><TableHead>Project</TableHead><TableHead className="text-right">Est. Value</TableHead>
                  <TableHead>Quotes</TableHead><TableHead>Required By</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {prs.map(pr => {
                    const quoteCount = getPRQuoteCount(pr.id);
                    const cs = getPRCS(pr.id);
                    const needsQuotes = Number(pr.estimated_value) >= QUOTE_THRESHOLD;
                    const canGenerateCS = !cs && quoteCount > 0 && (!needsQuotes || quoteCount >= 3);
                    const canCreatePO = cs?.status === "approved";
                    return (
                      <TableRow key={pr.id}>
                        <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => setSelectedPR(pr)}>{pr.title}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{pr.project?.name || "—"}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Number(pr.estimated_value))}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Badge variant={quoteCount >= 3 ? "default" : quoteCount > 0 ? "outline" : "secondary"}>{quoteCount}</Badge>
                            {needsQuotes && quoteCount < 3 && <AlertTriangle className="h-3 w-3 text-warning" />}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{pr.required_by || "—"}</TableCell>
                        <TableCell><Badge variant={statusColors[pr.status] || "secondary"} className="capitalize">{pr.status.replace("_", " ")}</Badge></TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {canGenerateCS && <Button size="sm" variant="outline" onClick={() => generateCS(pr.id)}>Generate CS</Button>}
                            {cs && cs.status === "pending" && <Button size="sm" variant="outline" onClick={() => approveCS(cs.id, pr.id)}>Approve CS</Button>}
                            {canCreatePO && pr.status !== "po_created" && <Button size="sm" onClick={() => createPOFromPR(pr.id)}><ArrowRight className="h-3.5 w-3.5 mr-1" /> Create PO</Button>}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Quotations */}
        <TabsContent value="quotations" className="mt-4">
          {vqs.length === 0 ? (
            <EmptyState icon={FileCheck} title="No vendor quotations" description="Add quotations from vendors against purchase requests." actionLabel="Add Quotation" onAction={() => setVqOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>PR</TableHead><TableHead>Vendor</TableHead><TableHead>Ref</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {vqs.map(vq => (
                    <TableRow key={vq.id}>
                      <TableCell className="text-sm">{vq.purchase_request?.title || "—"}</TableCell>
                      <TableCell className="font-medium">{vq.vendor?.name || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{vq.quotation_ref || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(vq.amount))}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(vq.total_amount))}</TableCell>
                      <TableCell><Badge variant={statusColors[vq.status] || "secondary"} className="capitalize">{vq.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Comparative Statements */}
        <TabsContent value="comparative" className="mt-4">
          {css.length === 0 ? (
            <EmptyState icon={FileText} title="No comparative statements" description="Generate a CS from a PR with enough vendor quotations." />
          ) : (
            <div className="space-y-3">
              {css.map(cs => {
                const csQuotes = vqs.filter(v => v.purchase_request_id === cs.purchase_request_id);
                const lowestQuote = csQuotes.length > 0 ? csQuotes.reduce((min, q) => Number(q.total_amount) < Number(min.total_amount) ? q : min) : null;
                return (
                  <Card key={cs.id}>
                    <CardHeader className="py-3 px-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-sm">{cs.purchase_request?.title || "PR"}</CardTitle>
                          <p className="text-xs text-muted-foreground">{csQuotes.length} quotations · Policy threshold: {fmt(cs.policy_threshold)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={cs.status === "approved" ? "default" : "secondary"} className="capitalize">{cs.status}</Badge>
                          {cs.status === "pending" && <Button size="sm" onClick={() => approveCS(cs.id, cs.purchase_request_id)}>Approve</Button>}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 pt-0">
                      <Table>
                        <TableHeader><TableRow><TableHead>Vendor</TableHead><TableHead>Ref</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Total</TableHead><TableHead>L1?</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {csQuotes.map(q => (
                            <TableRow key={q.id} className={lowestQuote?.id === q.id ? "bg-chart-2/5" : ""}>
                              <TableCell>{q.vendor?.name || "—"}</TableCell>
                              <TableCell className="font-mono text-xs">{q.quotation_ref || "—"}</TableCell>
                              <TableCell className="text-right font-mono">{fmt(Number(q.amount))}</TableCell>
                              <TableCell className="text-right font-mono">{fmt(Number(q.total_amount))}</TableCell>
                              <TableCell>{lowestQuote?.id === q.id && <CheckCircle2 className="h-4 w-4 text-chart-2" />}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Purchase Orders */}
        <TabsContent value="purchase-orders" className="mt-4">
          {pos.length === 0 ? (
            <EmptyState icon={FileText} title="No purchase orders" description="POs are created from approved purchase requests." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>PO #</TableHead><TableHead>Vendor</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {pos.map(po => (
                    <TableRow key={po.id}>
                      <TableCell className="font-mono text-xs">{po.po_number}</TableCell>
                      <TableCell>{po.vendor?.name || "—"}</TableCell>
                      <TableCell className="text-sm">{po.po_date}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(po.total_amount))}</TableCell>
                      <TableCell><Badge variant={statusColors[po.status] || "secondary"} className="capitalize">{po.status.replace("_", " ")}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Expense Register (Central) */}
        <TabsContent value="expenses" className="mt-4">
          <div className="mb-3 rounded-md bg-muted/50 px-4 py-2 text-sm text-muted-foreground">
            📌 <strong>This is the central expense register.</strong> All expenses recorded here automatically update Project Dashboards, Budget Utilization, P&L, Vendor summaries, and Reports.
          </div>
          {!loading && expenses.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="No expenses yet" description="Record your first expense linked to a project." actionLabel="Record Expense" onAction={() => setExpOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead>Project</TableHead><TableHead>Vendor</TableHead><TableHead>Budget Head</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">GST</TableHead><TableHead className="text-right">Paid</TableHead><TableHead className="text-right">Balance</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {expenses.filter(e => !e.is_voided).map(exp => {
                    const balance = Number(exp.amount) - Number(exp.paid_amount || 0);
                    return (
                      <TableRow key={exp.id}>
                        <TableCell className="text-sm">{exp.expense_date}</TableCell>
                        <TableCell className="font-medium">{exp.description || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{exp.project?.name || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{exp.vendor?.name || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{exp.budget_head?.head_name || "—"}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Number(exp.amount))}</TableCell>
                        <TableCell className="text-right">
                          {Number(exp.gst_amount) > 0 ? (
                            <div className="text-xs font-mono">
                              <span>{fmt(Number(exp.gst_amount))}</span>
                              <span className="block text-[10px] text-muted-foreground">{exp.gst_type === "inter" ? "IGST" : "CGST+SGST"}</span>
                            </div>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-muted-foreground">{fmt(Number(exp.paid_amount || 0))}</TableCell>
                        <TableCell className="text-right font-mono">{balance > 0 ? fmt(balance) : "—"}</TableCell>
                        <TableCell><Badge variant={statusColors[exp.status] || "secondary"} className="capitalize">{exp.status}</Badge></TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {exp.status !== "paid" && balance > 0 && (
                              <Button size="sm" variant="outline" onClick={() => openPayDialog(exp)}>
                                <IndianRupee className="h-3 w-3 mr-1" /> Pay
                              </Button>
                            )}
                            {exp.status === "paid" && exp.payment_date && (
                              <span className="text-xs text-muted-foreground">{exp.payment_mode || ""} {exp.payment_date}</span>
                            )}
                            {exp.vendor_id && Number(exp.paid_amount || 0) > 0 && (
                              <Button size="sm" variant="ghost" onClick={() => generateAckFromExpense(exp)} title="Generate Receipt">
                                <Receipt className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => { setVoidExpense(exp); setVoidOpen(true); }} title="Void">
                              <XCircle className="h-3.5 w-3.5" />
                            </Button>
                            {exp.status === "paid" && (
                              <Button size="sm" variant="ghost" onClick={() => handleReverseExpense(exp)} title="Create reversal entry">
                                <RotateCcw className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Leases */}
        <TabsContent value="leases" className="mt-4">
          <LeasesTab />
        </TabsContent>
      </Tabs>

      {/* PR Detail Sheet */}
      <Sheet open={!!selectedPR} onOpenChange={() => setSelectedPR(null)}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          {selectedPR && (() => {
            const prQuotes = vqs.filter(v => v.purchase_request_id === selectedPR.id);
            const cs = getPRCS(selectedPR.id);
            const needsQuotes = Number(selectedPR.estimated_value) >= QUOTE_THRESHOLD;
            return (
              <>
                <SheetHeader><SheetTitle>{selectedPR.title}</SheetTitle></SheetHeader>
                <div className="space-y-4 mt-4">
                  <div className="text-sm space-y-1">
                    <p><span className="text-muted-foreground">Estimated Value:</span> {fmt(Number(selectedPR.estimated_value))}</p>
                    <p><span className="text-muted-foreground">Status:</span> <Badge variant={statusColors[selectedPR.status] || "secondary"} className="capitalize">{selectedPR.status.replace("_", " ")}</Badge></p>
                    {selectedPR.description && <p><span className="text-muted-foreground">Description:</span> {selectedPR.description}</p>}
                  </div>

                  {/* Workflow Progress */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Workflow Progress</CardTitle></CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-2 text-xs">
                        {["PR Created", "Quotations", "CS", "Approved", "PO Created"].map((step, i) => {
                          const steps = ["draft", "quotations_open", "quotations_open", "approved", "po_created"];
                          const idx = steps.indexOf(selectedPR.status);
                          const active = i <= Math.max(idx, 0);
                          return (
                            <div key={step} className="flex items-center gap-1">
                              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-medium ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                              <span className={active ? "text-foreground" : "text-muted-foreground"}>{step}</span>
                              {i < 4 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Quotations for this PR */}
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">Vendor Quotations ({prQuotes.length})</CardTitle>
                        {needsQuotes && prQuotes.length < 3 && (
                          <Badge variant="destructive" className="text-xs">Need {3 - prQuotes.length} more</Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      {prQuotes.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No quotations yet. Add vendor quotations from the main screen.</p>
                      ) : (
                        <div className="space-y-2">
                          {prQuotes.map(q => (
                            <div key={q.id} className="flex items-center justify-between text-sm bg-muted rounded-md px-3 py-2">
                              <div>
                                <p className="font-medium">{q.vendor?.name}</p>
                                <p className="text-xs text-muted-foreground">{q.quotation_ref || "No ref"}</p>
                              </div>
                              <span className="font-mono">{fmt(Number(q.total_amount))}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* CS Status */}
                  {cs && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm">Comparative Statement</CardTitle></CardHeader>
                      <CardContent>
                        <Badge variant={cs.status === "approved" ? "default" : "secondary"} className="capitalize">{cs.status}</Badge>
                        {cs.justification && <p className="text-sm mt-2">{cs.justification}</p>}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>

      {/* Record Payment Dialog - uses PaymentRecorder */}
      <PaymentRecorder
        expense={payExpense}
        open={payOpen}
        onOpenChange={(v) => { setPayOpen(v); if (!v) setPayExpense(null); }}
        onComplete={fetchAll}
        bankAccounts={bankAccounts}
        vendors={vendors}
        projects={projects}
        budgetHeads={budgetHeads}
        mode="bill"
      />

      {/* Record Advance Dialog */}
      <PaymentRecorder
        open={advanceOpen}
        onOpenChange={setAdvanceOpen}
        onComplete={fetchAll}
        bankAccounts={bankAccounts}
        vendors={vendors}
        projects={projects}
        budgetHeads={budgetHeads}
        mode="advance"
      />

      {/* Void Expense Dialog */}
      <Dialog open={voidOpen} onOpenChange={(v) => { setVoidOpen(v); if (!v) { setVoidExpense(null); setVoidReason(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Void Expense</DialogTitle>
            {voidExpense && (
              <p className="text-sm text-muted-foreground">
                {voidExpense.description} — {fmt(Number(voidExpense.amount))}
              </p>
            )}
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <strong>Warning:</strong> Voiding this entry will exclude it from all totals, reports, and utilization calculations. This action is logged in the audit trail.
            </div>
            <div className="space-y-2">
              <Label>Reason for voiding *</Label>
              <Textarea value={voidReason} onChange={e => setVoidReason(e.target.value)} placeholder="e.g. Duplicate entry, incorrect amount, cancelled order" required />
            </div>
            <Button variant="destructive" className="w-full" onClick={handleVoidExpense} disabled={!voidReason.trim()}>
              Void This Entry
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
