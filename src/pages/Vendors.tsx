import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import RequiredFieldLabel from "@/components/shared/RequiredFieldLabel";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Users, Plus, IndianRupee, ShoppingCart, Star, CheckCircle2, AlertTriangle, FileCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PaymentAcknowledgementsTab from "@/components/vendors/PaymentAcknowledgementsTab";
import type { Contact } from "@/types/domain";

export default function Vendors() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [vendors, setVendors] = useState<Contact[]>([]);
  const [vendorStats, setVendorStats] = useState<Record<string, { totalOrders: number; totalPaid: number; outstanding: number }>>({});
  const [selectedVendor, setSelectedVendor] = useState<Contact | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", gstin: "", pan: "", address: "",
    bank_account: "", ifsc: "", msme: false, tds_applicable: false, tds_rate: "", tds_section: "",
  });

  const fetchAll = async () => {
    if (!company) return;
    const [{ data: v }, { data: pos }, { data: expenses }] = await Promise.all([
      supabase.from("contacts").select("*").eq("company_id", company.id).eq("type", "vendor").order("name"),
      supabase.from("purchase_orders").select("id, vendor_id, total_amount, status").eq("company_id", company.id),
      supabase.from("expenses").select("vendor_id, amount, paid_amount, is_voided").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
    ]);
    setVendors(v ?? []);

    const stats: Record<string, { totalOrders: number; totalPaid: number; outstanding: number }> = {};
    (v ?? []).forEach((vendor) => {
      const vPos = (pos ?? []).filter((p) => p.vendor_id === vendor.id);
      const vExp = (expenses ?? []).filter((e) => e.vendor_id === vendor.id);
      const totalOrders = vPos.reduce((s, p) => s + Number(p.total_amount), 0);
      const totalPaid = vExp.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
      const totalAmount = vExp.reduce((s, e) => s + Number(e.amount), 0);
      stats[vendor.id] = { totalOrders, totalPaid, outstanding: totalAmount - totalPaid };
    });
    setVendorStats(stats);
  };

  useEffect(() => { fetchAll(); }, [company]);
  useRefetchOnFocus(fetchAll);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("contacts").insert({
      company_id: company.id, type: "vendor", name: form.name,
      email: form.email || null, phone: form.phone || null, gstin: form.gstin || null,
      pan: form.pan || null, address: form.address || null,
      bank_account: form.bank_account || null, ifsc: form.ifsc || null,
      msme: form.msme, tds_applicable: form.tds_applicable,
      tds_rate: Number(form.tds_rate) || null, tds_section: form.tds_section || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Vendor added" });
    setForm({ name: "", email: "", phone: "", gstin: "", pan: "", address: "", bank_account: "", ifsc: "", msme: false, tds_applicable: false, tds_rate: "", tds_section: "" });
    setAddOpen(false);
    fetchAll();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const totalOutstanding = Object.values(vendorStats).reduce((s, v) => s + Math.max(0, v.outstanding), 0);
  const msmeCount = vendors.filter(v => v.msme).length;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Vendor Management"
        description="Track vendors, GSTIN verification, orders, and outstanding balances"
        actions={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Vendor</Button></DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Add Vendor</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Name *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
                  <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>GSTIN</Label><Input value={form.gstin} onChange={e => setForm(f => ({ ...f, gstin: e.target.value }))} placeholder="22AAAAA0000A1Z5" /></div>
                  <div className="space-y-2"><Label>PAN</Label><Input value={form.pan} onChange={e => setForm(f => ({ ...f, pan: e.target.value }))} placeholder="ABCDE1234F" /></div>
                </div>
                <div className="space-y-2"><Label>Address</Label><Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Bank & Compliance</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Bank Account #</Label><Input value={form.bank_account} onChange={e => setForm(f => ({ ...f, bank_account: e.target.value }))} /></div>
                      <div className="space-y-2"><Label>IFSC</Label><Input value={form.ifsc} onChange={e => setForm(f => ({ ...f, ifsc: e.target.value }))} /></div>
                    </div>
                    <div className="grid grid-cols-4 gap-3 items-end">
                      <div className="flex items-center gap-2">
                        <Checkbox checked={form.msme} onCheckedChange={v => setForm(f => ({ ...f, msme: !!v }))} />
                        <Label>MSME</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox checked={form.tds_applicable} onCheckedChange={v => setForm(f => ({ ...f, tds_applicable: !!v }))} />
                        <Label>TDS Applicable</Label>
                      </div>
                      <div className="space-y-2"><Label>TDS Rate (%)</Label><Input type="number" step="0.1" value={form.tds_rate} onChange={e => setForm(f => ({ ...f, tds_rate: e.target.value }))} /></div>
                      <div className="space-y-2"><Label>TDS Section</Label><Input value={form.tds_section} onChange={e => setForm(f => ({ ...f, tds_section: e.target.value }))} placeholder="194C" /></div>
                    </div>
                  </CardContent>
                </Card>
                <Button type="submit" className="w-full">Add Vendor</Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <ActionPageHint />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <StatCard title="Total Vendors" value={String(vendors.length)} icon={Users} />
        <StatCard title="MSME Vendors" value={String(msmeCount)} icon={CheckCircle2} />
        <StatCard title="Total Outstanding" value={fmt(totalOutstanding)} icon={IndianRupee} />
        <StatCard title="Active Orders" value={String(Object.values(vendorStats).filter(v => v.outstanding > 0).length)} icon={ShoppingCart} />
      </div>

      <Tabs defaultValue="vendors">
        <TabsList>
          <TabsTrigger value="vendors">Vendors ({vendors.length})</TabsTrigger>
          <TabsTrigger value="acknowledgements">
            <FileCheck className="h-3.5 w-3.5 mr-1" /> Acknowledgements
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vendors" className="mt-4">
          {vendors.length === 0 ? (
            <EmptyState icon={Users} title="No vendors" description="Add your first vendor to track procurement." actionLabel="Add Vendor" onAction={() => setAddOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>GSTIN</TableHead>
                    <TableHead>PAN</TableHead>
                    <TableHead>MSME</TableHead>
                    <TableHead>TDS</TableHead>
                    <TableHead className="text-right">Total Orders</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendors.map(v => {
                    const s = vendorStats[v.id] || { totalOrders: 0, totalPaid: 0, outstanding: 0 };
                    return (
                      <TableRow key={v.id} className="cursor-pointer" onClick={() => setSelectedVendor(v)}>
                        <TableCell className="font-medium">{v.name}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {v.gstin ? <span>{v.gstin}</span> : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{v.pan || "—"}</TableCell>
                        <TableCell>{v.msme ? <Badge variant="default" className="text-xs">Yes</Badge> : <Badge variant="secondary" className="text-xs">No</Badge>}</TableCell>
                        <TableCell>{v.tds_applicable ? <Badge variant="outline" className="text-xs">{v.tds_section || "Yes"} @ {v.tds_rate}%</Badge> : "—"}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(s.totalOrders)}</TableCell>
                        <TableCell className="text-right font-mono text-muted-foreground">{fmt(s.totalPaid)}</TableCell>
                        <TableCell className="text-right font-mono">{s.outstanding > 0 ? fmt(s.outstanding) : "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="acknowledgements" className="mt-4">
          <PaymentAcknowledgementsTab />
        </TabsContent>
      </Tabs>

      {/* Vendor Detail Sheet */}
      <Sheet open={!!selectedVendor} onOpenChange={() => setSelectedVendor(null)}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          {selectedVendor && (
            <>
              <SheetHeader><SheetTitle>{selectedVendor.name}</SheetTitle></SheetHeader>
              <div className="space-y-4 mt-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Contact Details</CardTitle></CardHeader>
                  <CardContent className="text-sm space-y-1">
                    <p><span className="text-muted-foreground">Email:</span> {selectedVendor.email || "—"}</p>
                    <p><span className="text-muted-foreground">Phone:</span> {selectedVendor.phone || "—"}</p>
                    <p><span className="text-muted-foreground">Address:</span> {selectedVendor.address || "—"}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Compliance</CardTitle></CardHeader>
                  <CardContent className="text-sm space-y-1">
                    <p><span className="text-muted-foreground">GSTIN:</span> {selectedVendor.gstin || "Not provided"}</p>
                    <p><span className="text-muted-foreground">PAN:</span> {selectedVendor.pan || "Not provided"}</p>
                    <p><span className="text-muted-foreground">MSME:</span> {selectedVendor.msme ? "Yes" : "No"}</p>
                    <p><span className="text-muted-foreground">TDS:</span> {selectedVendor.tds_applicable ? `${selectedVendor.tds_section || "Applicable"} @ ${selectedVendor.tds_rate}%` : "Not applicable"}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Banking</CardTitle></CardHeader>
                  <CardContent className="text-sm space-y-1">
                    <p><span className="text-muted-foreground">Account:</span> {selectedVendor.bank_account || "—"}</p>
                    <p><span className="text-muted-foreground">IFSC:</span> {selectedVendor.ifsc || "—"}</p>
                  </CardContent>
                </Card>
                {vendorStats[selectedVendor.id] && (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Financial Summary</CardTitle></CardHeader>
                    <CardContent className="text-sm space-y-1">
                      <p><span className="text-muted-foreground">Total Order Value:</span> {fmt(vendorStats[selectedVendor.id].totalOrders)}</p>
                      <p><span className="text-muted-foreground">Amount Paid:</span> {fmt(vendorStats[selectedVendor.id].totalPaid)}</p>
                      <p><span className="text-muted-foreground">Outstanding:</span> {fmt(Math.max(0, vendorStats[selectedVendor.id].outstanding))}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
