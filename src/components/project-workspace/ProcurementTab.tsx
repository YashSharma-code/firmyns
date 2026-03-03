import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import EmptyState from "@/components/shared/EmptyState";
import { Plus, FileCheck, ClipboardList, Package, ChevronDown, ChevronRight, CheckCircle2, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props { projectId: string; }

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function ProcurementTab({ projectId }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [prs, setPrs] = useState<any[]>([]);
  const [vqs, setVqs] = useState<any[]>([]);
  const [pos, setPos] = useState<any[]>([]);
  const [stages, setStages] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [expandedPO, setExpandedPO] = useState<string | null>(null);
  const [openPR, setOpenPR] = useState(false);
  const [prForm, setPrForm] = useState({ title: "", description: "", estimated_value: "" });
  const [showAdvanced, setShowAdvanced] = useState(false);

  const fetchAll = async () => {
    if (!company) return;
    const [{ data: prData }, { data: vqData }, { data: poData }, { data: stageData }, { data: contactData }] = await Promise.all([
      supabase.from("purchase_requests").select("*").eq("project_id", projectId).eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("vendor_quotations").select("*, purchase_requests!inner(project_id)").eq("company_id", company.id),
      supabase.from("purchase_orders").select("*").eq("project_id", projectId).eq("company_id", company.id).order("po_date", { ascending: false }),
      supabase.from("po_payment_stages").select("*").eq("company_id", company.id).order("stage_order"),
      supabase.from("contacts").select("id, name").eq("company_id", company.id),
    ]);
    setPrs(prData ?? []);
    setVqs((vqData ?? []).filter((v: any) => v.purchase_requests?.project_id === projectId));
    setPos(poData ?? []);
    setStages(stageData ?? []);
    setContacts(contactData ?? []);
  };

  useEffect(() => { fetchAll(); }, [company, projectId]);

  const handleCreatePR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("purchase_requests").insert({
      company_id: company.id,
      project_id: projectId,
      title: prForm.title,
      description: prForm.description || null,
      estimated_value: Number(prForm.estimated_value) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Purchase Request created" });
    setPrForm({ title: "", description: "", estimated_value: "" });
    setOpenPR(false);
    fetchAll();
  };

  const getVendorName = (vendorId: string) => contacts.find(c => c.id === vendorId)?.name || "—";
  const getPOStages = (poId: string) => stages.filter(s => s.purchase_order_id === poId);

  const statusBadge = (status: string) => {
    if (status === "paid") return <Badge className="bg-chart-2/15 text-chart-2 border-chart-2/30"><CheckCircle2 className="h-3 w-3 mr-1" />Paid</Badge>;
    return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
  };

  // Approved purchases = POs with status approved/completed + approved PRs
  const approvedPOs = pos.filter(po => ["approved", "completed", "delivered", "active"].includes(po.status));

  return (
    <div className="pt-4 space-y-4">
      {/* Default: Approved Purchases */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Approved Purchases</h3>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={showAdvanced} onCheckedChange={setShowAdvanced} />
              <span>Advanced Workflow</span>
            </div>
          </div>
        </div>

        {approvedPOs.length === 0 && pos.length === 0 ? (
          <EmptyState icon={Package} title="No purchases yet" description="Create purchase requests or orders to track project procurement." />
        ) : approvedPOs.length === 0 ? (
          <EmptyState icon={Package} title="No approved purchases" description="Approve purchase orders to see them here." />
        ) : (
          <div className="data-table-wrapper">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PO Number</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvedPOs.map(po => {
                  const poStages = getPOStages(po.id);
                  const totalPaid = poStages.reduce((s: number, st: any) => s + Number(st.paid_amount), 0);
                  return (
                    <TableRow key={po.id}>
                      <TableCell className="font-mono text-sm font-semibold">{po.po_number}</TableCell>
                      <TableCell className="text-sm">{getVendorName(po.vendor_id)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{po.po_date}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(po.total_amount))}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(totalPaid)}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{po.status}</Badge></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Advanced: Full PR→QT→CS→PO workflow */}
      {showAdvanced && (
        <Tabs defaultValue="pos">
          <TabsList>
            <TabsTrigger value="pos">All Purchase Orders ({pos.length})</TabsTrigger>
            <TabsTrigger value="prs">Purchase Requests ({prs.length})</TabsTrigger>
            <TabsTrigger value="quotations">Vendor Quotations ({vqs.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="pos" className="mt-4 space-y-3">
            {pos.length === 0 ? (
              <EmptyState icon={Package} title="No purchase orders" description="POs are created from selected vendor quotations." />
            ) : (
              pos.map(po => {
                const poStages = getPOStages(po.id);
                const totalPaid = poStages.reduce((s: number, st: any) => s + Number(st.paid_amount), 0);
                const paidPct = po.total_amount > 0 ? (totalPaid / Number(po.total_amount)) * 100 : 0;
                const isExpanded = expandedPO === po.id;

                return (
                  <Collapsible key={po.id} open={isExpanded} onOpenChange={() => setExpandedPO(isExpanded ? null : po.id)}>
                    <Card>
                      <CollapsibleTrigger asChild>
                        <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-3 px-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 min-w-0">
                              {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm font-semibold">{po.po_number}</span>
                                  <Badge variant="outline" className="capitalize">{po.status}</Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">{getVendorName(po.vendor_id)} · {po.po_date}</p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono font-semibold text-sm">{fmt(Number(po.total_amount))}</p>
                              {poStages.length > 0 && <p className="text-xs text-muted-foreground">Paid: {fmt(totalPaid)} ({Math.round(paidPct)}%)</p>}
                            </div>
                          </div>
                          {poStages.length > 0 && <Progress value={paidPct} className="h-1.5 mt-2" />}
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent className="pt-0 px-4 pb-4">
                          {poStages.length === 0 ? (
                            <p className="text-sm text-muted-foreground py-2">No payment stages defined for this PO.</p>
                          ) : (
                            <div className="space-y-2">
                              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Payment Schedule</h4>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead className="w-8">#</TableHead>
                                    <TableHead>Stage</TableHead>
                                    <TableHead>Condition</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="text-right">Paid</TableHead>
                                    <TableHead>Status</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {poStages.map((st: any) => (
                                    <TableRow key={st.id}>
                                      <TableCell className="text-xs text-muted-foreground">{st.stage_order}</TableCell>
                                      <TableCell>
                                        <div>
                                          <span className="text-sm font-medium">{st.stage_name}</span>
                                          <span className="text-xs text-muted-foreground ml-1">({Number(st.percentage)}%)</span>
                                        </div>
                                      </TableCell>
                                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{st.due_condition || "—"}</TableCell>
                                      <TableCell className="text-right font-mono text-sm">{fmt(Number(st.amount))}</TableCell>
                                      <TableCell className="text-right font-mono text-sm">{Number(st.paid_amount) > 0 ? fmt(Number(st.paid_amount)) : "—"}</TableCell>
                                      <TableCell>{statusBadge(st.status)}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                              <div className="flex justify-between items-center pt-2 px-1 border-t">
                                <span className="text-xs text-muted-foreground">{poStages.filter((s: any) => s.status === 'paid').length}/{poStages.length} stages paid</span>
                                <span className="text-sm font-semibold">Balance: {fmt(Number(po.total_amount) - totalPaid)}</span>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="prs" className="mt-4">
            <div className="flex justify-end mb-3">
              <Dialog open={openPR} onOpenChange={setOpenPR}>
                <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> New PR</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Create Purchase Request</DialogTitle></DialogHeader>
                  <form onSubmit={handleCreatePR} className="space-y-4 pt-2">
                    <div className="space-y-2"><Label>Title</Label><Input value={prForm.title} onChange={e => setPrForm(f => ({ ...f, title: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Description</Label><Input value={prForm.description} onChange={e => setPrForm(f => ({ ...f, description: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Estimated Value (₹)</Label><Input type="number" value={prForm.estimated_value} onChange={e => setPrForm(f => ({ ...f, estimated_value: e.target.value }))} /></div>
                    <Button type="submit" className="w-full">Create PR</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            {prs.length === 0 ? (
              <EmptyState icon={ClipboardList} title="No purchase requests" description="Create a purchase request to start the procurement flow." actionLabel="New PR" onAction={() => setOpenPR(true)} />
            ) : (
              <div className="data-table-wrapper">
                <Table>
                  <TableHeader><TableRow><TableHead>Title</TableHead><TableHead className="text-right">Est. Value</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {prs.map(pr => (
                      <TableRow key={pr.id}>
                        <TableCell className="font-medium">{pr.title}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Number(pr.estimated_value))}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize">{pr.status}</Badge></TableCell>
                        <TableCell className="text-sm text-muted-foreground">{new Date(pr.created_at).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="quotations" className="mt-4">
            {vqs.length === 0 ? (
              <EmptyState icon={FileCheck} title="No vendor quotations" description="Quotations will appear here when vendors respond to purchase requests." />
            ) : (
              <div className="data-table-wrapper">
                <Table>
                  <TableHeader><TableRow><TableHead>Ref</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {vqs.map(vq => (
                      <TableRow key={vq.id}>
                        <TableCell className="font-mono text-xs">{vq.quotation_ref || "—"}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Number(vq.amount))}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Number(vq.total_amount))}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize">{vq.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
