import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Receipt, Plus, FileText, IndianRupee, TrendingUp, Users, Trash2, Download, CreditCard, Clock, AlertTriangle, Truck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generateInvoicePDF, type InvoicePDFData } from "@/lib/pdf-generator";
import UPIPaymentLink from "@/components/finance/UPIPaymentLink";

interface InvoiceLineItem {
  description: string;
  hsn_sac: string;
  quantity: string;
  rate: string;
  gst_rate: string;
}

const emptyLine = (): InvoiceLineItem => ({ description: "", hsn_sac: "", quantity: "1", rate: "", gst_rate: "18" });

const TDS_SECTIONS = [
  { value: "194C", label: "194C – Contractor (1%/2%)" },
  { value: "194J", label: "194J – Professional (10%)" },
  { value: "194H", label: "194H – Commission (5%)" },
  { value: "194I", label: "194I – Rent (10%)" },
  { value: "194Q", label: "194Q – Purchase (0.1%)" },
];

const TDS_RATES: Record<string, number> = {
  "194C": 2, "194J": 10, "194H": 5, "194I": 10, "194Q": 0.1,
};

export default function Sales() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [invoices, setInvoices] = useState<(Tables<"invoices"> & { customer?: { name: string } | null; tds_section?: string | null; tds_rate?: number | null; tds_amount?: number | null })[]>([]);
  const [quotations, setQuotations] = useState<(Tables<"sales_quotations"> & { customer?: { name: string } | null })[]>([]);
  const [contacts, setContacts] = useState<Tables<"contacts">[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [invoicePayments, setInvoicePayments] = useState<Tables<"invoice_payments">[]>([]);
  const [bankAccounts, setBankAccounts] = useState<{ id: string; account_name: string; bank_name: string | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);
  const [payInvoiceId, setPayInvoiceId] = useState("");
  const [qOpen, setQOpen] = useState(false);
  const [invOpen, setInvOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [ewayOpen, setEwayOpen] = useState(false);
  const [ewayInvoiceId, setEwayInvoiceId] = useState("");

  // Quotation form
  const [qForm, setQForm] = useState({ project_id: "", customer_id: "", quotation_number: "", valid_until: "", notes: "", taxable_value: "", gst_amount: "", total_amount: "" });

  // Invoice form
  const [invForm, setInvForm] = useState({ project_id: "", customer_id: "", invoice_number: "", place_of_supply: "", due_date: "", tds_applicable: false, tds_section: "", tds_rate: "" });
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([emptyLine()]);

  // Contact form
  const [contactForm, setContactForm] = useState({ name: "", email: "", phone: "", gstin: "", pan: "", address: "" });

  // E-way bill form
  const [ewayForm, setEwayForm] = useState({ eway_bill_number: "", eway_bill_date: "", eway_bill_validity: "", vehicle_number: "", distance_km: "", transporter_id: "" });

  const [payForm, setPayForm] = useState({ amount: "", payment_date: new Date().toISOString().split("T")[0], payment_mode: "", reference: "", bank_account_id: "" });

  const fetchAll = async () => {
    if (!company) return;
    const [inv, con, quot, prj, ip, ba] = await Promise.all([
      supabase.from("invoices").select("*, customer:contacts(name)").eq("company_id", company.id).order("invoice_date", { ascending: false }),
      supabase.from("contacts").select("*").eq("company_id", company.id).eq("type", "customer"),
      supabase.from("sales_quotations").select("*, customer:contacts(name)").eq("company_id", company.id).order("quotation_date", { ascending: false }),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
      supabase.from("invoice_payments").select("*").eq("company_id", company.id).eq("is_voided", false).order("payment_date", { ascending: false }),
      supabase.from("bank_accounts").select("id, account_name, bank_name").eq("company_id", company.id),
    ]);
    setInvoices(inv.data ?? []);
    setContacts(con.data ?? []);
    setQuotations(quot.data ?? []);
    setProjects(prj.data ?? []);
    setInvoicePayments(ip.data ?? []);
    setBankAccounts(ba.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, [company]);
  useRefetchOnFocus(fetchAll);

  const addLine = () => setLineItems([...lineItems, emptyLine()]);
  const removeLine = (idx: number) => setLineItems(lineItems.filter((_, i) => i !== idx));
  const updateLine = (idx: number, field: keyof InvoiceLineItem, value: string) => {
    setLineItems(lineItems.map((l, i) => i === idx ? { ...l, [field]: value } : l));
  };

  const calcLineTotals = () => {
    let taxable = 0, gst = 0;
    lineItems.forEach(l => {
      const qty = Number(l.quantity) || 0;
      const rate = Number(l.rate) || 0;
      const gstRate = Number(l.gst_rate) || 0;
      const lineVal = qty * rate;
      const lineGst = lineVal * gstRate / 100;
      taxable += lineVal;
      gst += lineGst;
    });
    const tdsRate = invForm.tds_applicable ? (Number(invForm.tds_rate) || 0) : 0;
    const tdsAmount = taxable * tdsRate / 100;
    return { taxable, gst, tds: tdsAmount, total: taxable + gst - tdsAmount };
  };

  const isIntraState = () => {
    if (!company?.gstin || !invForm.place_of_supply) return true;
    const companyState = company.gstin.slice(0, 2);
    return invForm.place_of_supply === companyState;
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const totals = calcLineTotals();
    const intra = isIntraState();
    const gstType = intra ? "intra" : "inter";

    const cgst = intra ? totals.gst / 2 : 0;
    const sgst = intra ? totals.gst / 2 : 0;
    const igst = intra ? 0 : totals.gst;

    const { data: inv, error: invErr } = await supabase.from("invoices").insert({
      company_id: company.id,
      project_id: invForm.project_id,
      customer_id: invForm.customer_id,
      invoice_number: invForm.invoice_number,
      place_of_supply: invForm.place_of_supply || null,
      due_date: invForm.due_date || null,
      gst_type: gstType,
      taxable_value: totals.taxable,
      gst_amount: totals.gst,
      total_amount: totals.total,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      seller_gstin: company.gstin || null,
      tds_section: invForm.tds_applicable ? invForm.tds_section : null,
      tds_rate: invForm.tds_applicable ? Number(invForm.tds_rate) : null,
      tds_amount: invForm.tds_applicable ? totals.tds : null,
    }).select().single();

    if (invErr || !inv) { toast({ title: "Error", description: invErr?.message, variant: "destructive" }); return; }

    // Insert line items
    const items = lineItems.filter(l => l.description && Number(l.rate) > 0).map(l => {
      const qty = Number(l.quantity) || 1;
      const rate = Number(l.rate) || 0;
      const gstRate = Number(l.gst_rate) || 0;
      const taxableValue = qty * rate;
      const gstAmount = taxableValue * gstRate / 100;
      return {
        company_id: company.id,
        invoice_id: inv.id,
        description: l.description,
        hsn_sac: l.hsn_sac || null,
        quantity: qty,
        rate,
        gst_rate: gstRate,
        taxable_value: taxableValue,
        gst_amount: gstAmount,
        line_total: taxableValue + gstAmount,
      };
    });

    if (items.length > 0) {
      await supabase.from("invoice_items").insert(items);
    }

    toast({ title: "Invoice created successfully" });
    setInvForm({ project_id: "", customer_id: "", invoice_number: "", place_of_supply: "", due_date: "", tds_applicable: false, tds_section: "", tds_rate: "" });
    setLineItems([emptyLine()]);
    setInvOpen(false);
    fetchAll();
  };

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("sales_quotations").insert({
      company_id: company.id, project_id: qForm.project_id, customer_id: qForm.customer_id,
      quotation_number: qForm.quotation_number, valid_until: qForm.valid_until || null,
      notes: qForm.notes || null, taxable_value: Number(qForm.taxable_value) || 0,
      gst_amount: Number(qForm.gst_amount) || 0,
      total_amount: Number(qForm.total_amount) || Number(qForm.taxable_value) + Number(qForm.gst_amount) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Quotation created" });
    setQForm({ project_id: "", customer_id: "", quotation_number: "", valid_until: "", notes: "", taxable_value: "", gst_amount: "", total_amount: "" });
    setQOpen(false);
    fetchAll();
  };

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("contacts").insert({
      company_id: company.id, type: "customer" as Database["public"]["Enums"]["contact_type"], name: contactForm.name,
      email: contactForm.email || null, phone: contactForm.phone || null,
      gstin: contactForm.gstin || null, pan: contactForm.pan || null, address: contactForm.address || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Customer added" });
    setContactForm({ name: "", email: "", phone: "", gstin: "", pan: "", address: "" });
    setContactOpen(false);
    fetchAll();
  };

  const handleSaveEwayBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ewayInvoiceId) return;
    const { error } = await supabase.from("invoices").update({
      eway_bill_number: ewayForm.eway_bill_number || null,
      eway_bill_date: ewayForm.eway_bill_date || null,
      eway_bill_validity: ewayForm.eway_bill_validity || null,
      vehicle_number: ewayForm.vehicle_number || null,
      distance_km: ewayForm.distance_km ? Number(ewayForm.distance_km) : null,
      transporter_id: ewayForm.transporter_id || null,
      eway_bill_status: ewayForm.eway_bill_number ? "generated" : "not_required",
    }).eq("id", ewayInvoiceId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "E-way Bill details saved" });
    setEwayOpen(false);
    setEwayInvoiceId("");
    setEwayForm({ eway_bill_number: "", eway_bill_date: "", eway_bill_validity: "", vehicle_number: "", distance_km: "", transporter_id: "" });
    fetchAll();
  };

  const openEwayBill = (inv: (typeof invoices)[number]) => {
    setEwayInvoiceId(inv.id);
    setEwayForm({
      eway_bill_number: inv.eway_bill_number || "",
      eway_bill_date: inv.eway_bill_date || "",
      eway_bill_validity: inv.eway_bill_validity || "",
      vehicle_number: inv.vehicle_number || "",
      distance_km: inv.distance_km ? String(inv.distance_km) : "",
      transporter_id: inv.transporter_id || "",
    });
    setEwayOpen(true);
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const totals = calcLineTotals();
  const totalInvoiced = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const totalPaid = invoicePayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalReceivable = totalInvoiced - totalPaid;
  const conversionRate = quotations.length > 0 ? Math.round((quotations.filter(q => q.status === "accepted" || q.converted_invoice_id).length / quotations.length) * 100) : 0;

  const overdueInvoices = invoices.filter(i => (i.status === "unpaid" || i.status === "partial") && i.due_date && i.due_date < new Date().toISOString().split("T")[0]);
  const recentCollections = invoicePayments.filter(p => {
    const d = new Date(p.payment_date);
    return d >= new Date(Date.now() - 30 * 86400000);
  }).reduce((s, p) => s + Number(p.amount || 0), 0);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !payInvoiceId) return;
    const { error } = await supabase.from("invoice_payments").insert({
      company_id: company.id,
      invoice_id: payInvoiceId,
      amount: Number(payForm.amount) || 0,
      payment_date: payForm.payment_date,
      payment_mode: payForm.payment_mode || null,
      reference: payForm.reference || null,
      bank_account_id: payForm.bank_account_id || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Payment recorded" });
    setPayForm({ amount: "", payment_date: new Date().toISOString().split("T")[0], payment_mode: "", reference: "", bank_account_id: "" });
    setPayOpen(false);
    setPayInvoiceId("");
    fetchAll();
  };

  const quotationStatusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    draft: "secondary", sent: "outline", accepted: "default", rejected: "destructive", expired: "secondary",
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Sales"
        description="Quotations, GST invoices, customers, and payments"
        actions={
          <div className="flex gap-2 flex-wrap">
            <Dialog open={contactOpen} onOpenChange={setContactOpen}>
              <DialogTrigger asChild><Button size="sm" variant="outline"><Users className="mr-1.5 h-4 w-4" /> Add Customer</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Customer</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateContact} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Name *</Label><Input value={contactForm.name} onChange={e => setContactForm(f => ({ ...f, name: e.target.value }))} required /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Email</Label><Input type="email" value={contactForm.email} onChange={e => setContactForm(f => ({ ...f, email: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Phone</Label><Input value={contactForm.phone} onChange={e => setContactForm(f => ({ ...f, phone: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>GSTIN</Label><Input value={contactForm.gstin} onChange={e => setContactForm(f => ({ ...f, gstin: e.target.value }))} placeholder="22AAAAA0000A1Z5" /></div>
                    <div className="space-y-2"><Label>PAN</Label><Input value={contactForm.pan} onChange={e => setContactForm(f => ({ ...f, pan: e.target.value }))} /></div>
                  </div>
                  <div className="space-y-2"><Label>Address</Label><Input value={contactForm.address} onChange={e => setContactForm(f => ({ ...f, address: e.target.value }))} /></div>
                  <Button type="submit" className="w-full">Add Customer</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={qOpen} onOpenChange={setQOpen}>
              <DialogTrigger asChild><Button size="sm" variant="outline"><FileText className="mr-1.5 h-4 w-4" /> New Quotation</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Quotation</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateQuotation} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Project *</Label>
                      <Select value={qForm.project_id} onValueChange={v => setQForm(f => ({ ...f, project_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Customer *</Label>
                      <Select value={qForm.customer_id} onValueChange={v => setQForm(f => ({ ...f, customer_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{contacts.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Quotation # *</Label><Input value={qForm.quotation_number} onChange={e => setQForm(f => ({ ...f, quotation_number: e.target.value }))} required placeholder="QT-001" /></div>
                    <div className="space-y-2"><Label>Valid Until</Label><Input type="date" value={qForm.valid_until} onChange={e => setQForm(f => ({ ...f, valid_until: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Taxable (₹)</Label><Input type="number" value={qForm.taxable_value} onChange={e => setQForm(f => ({ ...f, taxable_value: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>GST (₹)</Label><Input type="number" value={qForm.gst_amount} onChange={e => setQForm(f => ({ ...f, gst_amount: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Total (₹)</Label><Input type="number" value={qForm.total_amount || String(Number(qForm.taxable_value || 0) + Number(qForm.gst_amount || 0))} onChange={e => setQForm(f => ({ ...f, total_amount: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full" disabled={!qForm.project_id || !qForm.customer_id || !qForm.quotation_number}>Create Quotation</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={invOpen} onOpenChange={setInvOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Create Invoice</Button></DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Create GST Invoice</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateInvoice} className="space-y-4 pt-2">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label>Project *</Label>
                      <Select value={invForm.project_id} onValueChange={v => setInvForm(f => ({ ...f, project_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Customer *</Label>
                      <Select value={invForm.customer_id} onValueChange={v => setInvForm(f => ({ ...f, customer_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{contacts.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
                    </div>
                    <div className="space-y-2"><Label>Invoice # *</Label><Input value={invForm.invoice_number} onChange={e => setInvForm(f => ({ ...f, invoice_number: e.target.value }))} required placeholder="INV-001" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Place of Supply (State Code)</Label><Input value={invForm.place_of_supply} onChange={e => setInvForm(f => ({ ...f, place_of_supply: e.target.value }))} placeholder="29 for Karnataka" /></div>
                    <div className="space-y-2"><Label>Due Date</Label><Input type="date" value={invForm.due_date} onChange={e => setInvForm(f => ({ ...f, due_date: e.target.value }))} /></div>
                  </div>

                  {/* TDS Section */}
                  <Card className="border-dashed">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">TDS Applicable</Label>
                        <Switch checked={invForm.tds_applicable} onCheckedChange={v => {
                          setInvForm(f => ({ ...f, tds_applicable: v, tds_section: v ? "194C" : "", tds_rate: v ? "2" : "" }));
                        }} />
                      </div>
                      {invForm.tds_applicable && (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs">TDS Section</Label>
                            <Select value={invForm.tds_section} onValueChange={v => setInvForm(f => ({ ...f, tds_section: v, tds_rate: String(TDS_RATES[v] || 0) }))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {TDS_SECTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">TDS Rate (%)</Label>
                            <Input type="number" step="0.1" value={invForm.tds_rate} onChange={e => setInvForm(f => ({ ...f, tds_rate: e.target.value }))} />
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Line Items */}
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">Line Items</CardTitle>
                        <Badge variant="outline">{isIntraState() ? "CGST + SGST" : "IGST"}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {lineItems.map((line, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                          <div className="col-span-3 space-y-1">
                            {idx === 0 && <Label className="text-xs">Description</Label>}
                            <Input value={line.description} onChange={e => updateLine(idx, "description", e.target.value)} placeholder="Item" />
                          </div>
                          <div className="col-span-2 space-y-1">
                            {idx === 0 && <Label className="text-xs">HSN/SAC</Label>}
                            <Input value={line.hsn_sac} onChange={e => updateLine(idx, "hsn_sac", e.target.value)} placeholder="9988" />
                          </div>
                          <div className="col-span-1 space-y-1">
                            {idx === 0 && <Label className="text-xs">Qty</Label>}
                            <Input type="number" value={line.quantity} onChange={e => updateLine(idx, "quantity", e.target.value)} />
                          </div>
                          <div className="col-span-2 space-y-1">
                            {idx === 0 && <Label className="text-xs">Rate (₹)</Label>}
                            <Input type="number" value={line.rate} onChange={e => updateLine(idx, "rate", e.target.value)} />
                          </div>
                          <div className="col-span-1 space-y-1">
                            {idx === 0 && <Label className="text-xs">GST%</Label>}
                            <Input type="number" value={line.gst_rate} onChange={e => updateLine(idx, "gst_rate", e.target.value)} />
                          </div>
                          <div className="col-span-2 space-y-1">
                            {idx === 0 && <Label className="text-xs">Total</Label>}
                            <div className="text-sm font-mono py-2 text-right">{fmt(Number(line.quantity || 0) * Number(line.rate || 0) * (1 + Number(line.gst_rate || 0) / 100))}</div>
                          </div>
                          <div className="col-span-1">
                            {lineItems.length > 1 && (
                              <Button type="button" variant="ghost" size="sm" onClick={() => removeLine(idx)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                            )}
                          </div>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={addLine}><Plus className="mr-1 h-3.5 w-3.5" /> Add Line</Button>
                    </CardContent>
                  </Card>

                  {/* Totals */}
                  <div className="flex justify-end">
                    <div className="w-72 space-y-1 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Taxable Value</span><span className="font-mono">{fmt(totals.taxable)}</span></div>
                      {isIntraState() ? (
                        <>
                          <div className="flex justify-between"><span className="text-muted-foreground">CGST</span><span className="font-mono">{fmt(totals.gst / 2)}</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">SGST</span><span className="font-mono">{fmt(totals.gst / 2)}</span></div>
                        </>
                      ) : (
                        <div className="flex justify-between"><span className="text-muted-foreground">IGST</span><span className="font-mono">{fmt(totals.gst)}</span></div>
                      )}
                      {invForm.tds_applicable && totals.tds > 0 && (
                        <div className="flex justify-between text-destructive"><span>TDS ({invForm.tds_section} @ {invForm.tds_rate}%)</span><span className="font-mono">−{fmt(totals.tds)}</span></div>
                      )}
                      <div className="flex justify-between border-t pt-1 font-semibold"><span>Net Payable</span><span className="font-mono">{fmt(totals.total)}</span></div>
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={!invForm.project_id || !invForm.customer_id || !invForm.invoice_number || lineItems.every(l => !l.description)}>Create Invoice</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5 mb-5">
        <StatCard title="Total Invoiced" value={fmt(totalInvoiced)} icon={IndianRupee} />
        <StatCard title="Payments Received" value={fmt(totalPaid)} icon={TrendingUp} />
        <StatCard title="Outstanding" value={fmt(Math.max(0, totalReceivable))} icon={Receipt} />
        <StatCard title="Overdue" value={fmt(overdueInvoices.reduce((s, i) => s + Number(i.total_amount || 0) - Number(i.paid_amount || 0), 0))} subtitle={`${overdueInvoices.length} invoices`} icon={AlertTriangle} />
        <StatCard title="Recent Collections (30d)" value={fmt(recentCollections)} icon={CreditCard} />
      </div>

      <Tabs defaultValue="invoices">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="invoices">Invoices ({invoices.length})</TabsTrigger>
          <TabsTrigger value="receivables">Receivables</TabsTrigger>
          <TabsTrigger value="quotations">Quotations ({quotations.length})</TabsTrigger>
          <TabsTrigger value="customers">Customers ({contacts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="mt-4">
          {invoices.length === 0 ? (
            <EmptyState icon={Receipt} title="No invoices" description="Create your first GST-ready invoice." actionLabel="Create Invoice" onAction={() => setInvOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Invoice #</TableHead><TableHead>Customer</TableHead><TableHead>Date</TableHead>
                  <TableHead>GST</TableHead><TableHead className="text-right">Total</TableHead>
                  <TableHead>TDS</TableHead><TableHead>E-way</TableHead>
                  <TableHead>Status</TableHead><TableHead>UPI</TableHead><TableHead>PDF</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {invoices.map(inv => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs">{inv.invoice_number}</TableCell>
                      <TableCell>{inv.customer?.name || "—"}</TableCell>
                      <TableCell className="text-sm">{inv.invoice_date}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs uppercase">{inv.gst_type || "—"}</Badge></TableCell>
                      <TableCell className="text-right font-mono font-medium">{fmt(Number(inv.total_amount))}</TableCell>
                      <TableCell>
                        {inv.tds_section ? (
                          <Badge variant="secondary" className="text-[10px]">{inv.tds_section} @ {inv.tds_rate}%</Badge>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => openEwayBill(inv)}>
                          <Truck className="h-3 w-3" />
                          {inv.eway_bill_number ? (
                            <span className="font-mono">{inv.eway_bill_number.slice(0, 8)}…</span>
                          ) : "Add"}
                        </Button>
                      </TableCell>
                      <TableCell><Badge variant={inv.status === "paid" ? "default" : "secondary"} className="capitalize">{inv.status}</Badge></TableCell>
                      <TableCell>
                        {Number(inv.total_amount) - Number(inv.paid_amount || 0) > 0 && (
                          <UPIPaymentLink
                            invoiceNumber={inv.invoice_number}
                            amount={Number(inv.total_amount) - Number(inv.paid_amount || 0)}
                            customerName={inv.customer?.name || "Customer"}
                            companyName={company?.name || ""}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={async (e) => {
                          e.stopPropagation();
                          const { data: items } = await supabase.from("invoice_items").select("*").eq("invoice_id", inv.id);
                          const customer = contacts.find(c => c.id === inv.customer_id);
                          generateInvoicePDF({
                            companyName: company?.name || "",
                            companyGstin: company?.gstin || undefined,
                            companyAddress: company?.address || undefined,
                            customerName: customer?.name || inv.customer?.name || "",
                            customerGstin: customer?.gstin || undefined,
                            invoiceNumber: inv.invoice_number,
                            invoiceDate: inv.invoice_date,
                            dueDate: inv.due_date || undefined,
                            placeOfSupply: inv.place_of_supply || undefined,
                            gstType: inv.gst_type || "intra",
                            items: (items ?? []).map((it) => ({
                              description: it.description, hsnSac: it.hsn_sac, qty: it.quantity, rate: it.rate,
                              gstRate: it.gst_rate, taxableValue: it.taxable_value, gstAmount: it.gst_amount, lineTotal: it.line_total,
                            })),
                            taxableValue: Number(inv.taxable_value),
                            gstAmount: Number(inv.gst_amount),
                            totalAmount: Number(inv.total_amount),
                          });
                        }}><Download className="h-3.5 w-3.5" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Receivables */}
        <TabsContent value="receivables" className="mt-4">
          {invoices.length === 0 ? (
            <EmptyState icon={Clock} title="No receivables" description="Create invoices to track receivables." />
          ) : (
            <div className="space-y-4">
              <div className="data-table-wrapper">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead><TableHead>Customer</TableHead><TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Total</TableHead><TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Outstanding</TableHead><TableHead>Status</TableHead><TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map(inv => {
                      const paid = Number(inv.paid_amount || 0);
                      const total = Number(inv.total_amount || 0);
                      const outstanding = total - paid;
                      const isOverdue = inv.due_date && inv.due_date < new Date().toISOString().split("T")[0] && outstanding > 0;
                      return (
                        <TableRow key={inv.id} className={isOverdue ? "bg-destructive/5" : ""}>
                          <TableCell className="font-mono text-xs">{inv.invoice_number}</TableCell>
                          <TableCell>{inv.customer?.name || "—"}</TableCell>
                          <TableCell className={`text-sm ${isOverdue ? "text-destructive font-medium" : ""}`}>{inv.due_date || "—"}</TableCell>
                          <TableCell className="text-right font-mono">{fmt(total)}</TableCell>
                          <TableCell className="text-right font-mono text-chart-2">{fmt(paid)}</TableCell>
                          <TableCell className="text-right font-mono font-medium">{fmt(outstanding)}</TableCell>
                          <TableCell>
                            <Badge variant={inv.status === "paid" ? "default" : inv.status === "partial" ? "secondary" : isOverdue ? "destructive" : "outline"} className="capitalize text-xs">
                              {inv.status === "paid" ? "Paid" : inv.status === "partial" ? "Partial" : isOverdue ? "Overdue" : "Unpaid"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {outstanding > 0 && (
                              <Button variant="ghost" size="sm" onClick={() => {
                                setPayInvoiceId(inv.id);
                                setPayForm(f => ({ ...f, amount: String(outstanding) }));
                                setPayOpen(true);
                              }}>
                                <CreditCard className="h-3.5 w-3.5 mr-1" /> Pay
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {invoicePayments.length > 0 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Recent Collections</CardTitle></CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Invoice</TableHead><TableHead>Mode</TableHead><TableHead>Reference</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {invoicePayments.slice(0, 10).map(p => {
                          const inv = invoices.find(i => i.id === p.invoice_id);
                          return (
                            <TableRow key={p.id}>
                              <TableCell className="text-sm">{p.payment_date}</TableCell>
                              <TableCell className="font-mono text-xs">{inv?.invoice_number || "—"}</TableCell>
                              <TableCell className="text-xs">{p.payment_mode || "—"}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">{p.reference || "—"}</TableCell>
                              <TableCell className="text-right font-mono font-medium">{fmt(Number(p.amount))}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="quotations" className="mt-4">
          {quotations.length === 0 ? (
            <EmptyState icon={FileText} title="No quotations" description="Create your first sales quotation." actionLabel="New Quotation" onAction={() => setQOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Quotation #</TableHead><TableHead>Customer</TableHead><TableHead>Date</TableHead><TableHead>Valid Until</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {quotations.map(q => (
                    <TableRow key={q.id}>
                      <TableCell className="font-mono text-xs">{q.quotation_number}</TableCell>
                      <TableCell>{q.customer?.name || "—"}</TableCell>
                      <TableCell className="text-sm">{q.quotation_date}</TableCell>
                      <TableCell className="text-sm">{q.valid_until || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(q.total_amount))}</TableCell>
                      <TableCell><Badge variant={quotationStatusColors[q.status] || "secondary"} className="capitalize">{q.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="customers" className="mt-4">
          {contacts.length === 0 ? (
            <EmptyState icon={Users} title="No customers" description="Add your first customer." actionLabel="Add Customer" onAction={() => setContactOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead><TableHead>GSTIN</TableHead><TableHead>PAN</TableHead></TableRow></TableHeader>
                <TableBody>
                  {contacts.map(c => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>{c.email || "—"}</TableCell>
                      <TableCell>{c.phone || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{c.gstin || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{c.pan || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Record Payment Dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" /> Record Payment</DialogTitle></DialogHeader>
          <form onSubmit={handleRecordPayment} className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Amount (₹) *</Label>
                <Input type="number" step="0.01" value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Payment Date *</Label>
                <Input type="date" value={payForm.payment_date} onChange={e => setPayForm(f => ({ ...f, payment_date: e.target.value }))} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Payment Mode</Label>
                <Select value={payForm.payment_mode} onValueChange={v => setPayForm(f => ({ ...f, payment_mode: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {["NEFT", "RTGS", "IMPS", "UPI", "Cheque", "Cash", "DD"].map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Reference / UTR</Label>
                <Input value={payForm.reference} onChange={e => setPayForm(f => ({ ...f, reference: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Bank Account</Label>
              <Select value={payForm.bank_account_id} onValueChange={v => setPayForm(f => ({ ...f, bank_account_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {bankAccounts.map(ba => (
                    <SelectItem key={ba.id} value={ba.id}>{ba.account_name} {ba.bank_name ? `(${ba.bank_name})` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={!payForm.amount}>Record Payment</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* E-way Bill Dialog */}
      <Dialog open={ewayOpen} onOpenChange={setEwayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Truck className="h-5 w-5" /> E-way Bill Details</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveEwayBill} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs">E-way Bill Number</Label>
              <Input value={ewayForm.eway_bill_number} onChange={e => setEwayForm(f => ({ ...f, eway_bill_number: e.target.value }))} placeholder="1234567890" className="font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Generation Date</Label>
                <Input type="date" value={ewayForm.eway_bill_date} onChange={e => setEwayForm(f => ({ ...f, eway_bill_date: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Valid Until</Label>
                <Input type="date" value={ewayForm.eway_bill_validity} onChange={e => setEwayForm(f => ({ ...f, eway_bill_validity: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Vehicle Number</Label>
                <Input value={ewayForm.vehicle_number} onChange={e => setEwayForm(f => ({ ...f, vehicle_number: e.target.value.toUpperCase() }))} placeholder="KA01AB1234" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Distance (km)</Label>
                <Input type="number" value={ewayForm.distance_km} onChange={e => setEwayForm(f => ({ ...f, distance_km: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Transporter ID</Label>
              <Input value={ewayForm.transporter_id} onChange={e => setEwayForm(f => ({ ...f, transporter_id: e.target.value }))} placeholder="GSTIN of transporter" />
            </div>
            <Button type="submit" className="w-full">Save E-way Bill</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
