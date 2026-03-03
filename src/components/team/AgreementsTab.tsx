import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, FileCheck, AlertTriangle, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import EmptyState from "@/components/shared/EmptyState";

interface Agreement {
  id: string;
  agreement_type: string;
  title: string;
  parties: string[] | null;
  execution_date: string | null;
  expiry_date: string | null;
  status: string;
  key_terms: string | null;
  notes: string | null;
  signed_by: string[] | null;
  is_critical: boolean;
  created_at: string;
}

const AGREEMENT_TYPES = [
  { value: "sha", label: "Shareholder Agreement (SHA)" },
  { value: "vesting_schedule", label: "Vesting Schedule" },
  { value: "founders_agreement", label: "Founders Agreement" },
  { value: "nda", label: "Non-Disclosure Agreement" },
  { value: "ip_assignment", label: "IP Assignment" },
  { value: "employment_agreement", label: "Employment Agreement" },
  { value: "advisory_agreement", label: "Advisory Agreement" },
];

const STATUS_MAP: Record<string, { icon: React.ComponentType<any>; color: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  signed: { icon: CheckCircle2, color: "text-green-600", variant: "default" },
  pending: { icon: Clock, color: "text-amber-600", variant: "outline" },
  expired: { icon: AlertTriangle, color: "text-destructive", variant: "destructive" },
  under_review: { icon: Clock, color: "text-blue-600", variant: "secondary" },
  not_applicable: { icon: ShieldAlert, color: "text-muted-foreground", variant: "outline" },
};

const EMPTY_FORM = {
  agreement_type: "sha",
  title: "",
  parties: "",
  execution_date: "",
  expiry_date: "",
  status: "pending",
  key_terms: "",
  notes: "",
  signed_by: "",
  is_critical: true,
};

export default function AgreementsTab() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = async () => {
    if (!company?.id) return;
    const { data } = await supabase
      .from("key_agreements")
      .select("*")
      .eq("company_id", company.id)
      .order("is_critical", { ascending: false })
      .order("created_at", { ascending: false });
    setAgreements((data ?? []) as Agreement[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [company?.id]);

  const handleSave = async () => {
    if (!company?.id || !form.title) return;
    const { error } = await supabase.from("key_agreements").insert({
      company_id: company.id,
      agreement_type: form.agreement_type,
      title: form.title,
      parties: form.parties ? form.parties.split(",").map(s => s.trim()) : null,
      execution_date: form.execution_date || null,
      expiry_date: form.expiry_date || null,
      status: form.status,
      key_terms: form.key_terms || null,
      notes: form.notes || null,
      signed_by: form.signed_by ? form.signed_by.split(",").map(s => s.trim()) : null,
      is_critical: form.is_critical,
      uploaded_by: user?.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Agreement added" });
    setOpen(false);
    setForm(EMPTY_FORM);
    load();
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    await supabase.from("key_agreements").update({ status }).eq("id", id);
    toast({ title: "Status updated" });
    load();
  };

  // Investor checklist summary
  const criticalAgreements = agreements.filter(a => a.is_critical);
  const signedCritical = criticalAgreements.filter(a => a.status === "signed").length;
  const totalCritical = criticalAgreements.length;

  if (loading) return <div className="py-8 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-6">
      {/* Investor Readiness Summary */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-primary" /> Investor-Critical Agreement Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="text-2xl font-bold text-primary">
              {totalCritical > 0 ? Math.round((signedCritical / totalCritical) * 100) : 0}%
            </div>
            <div className="text-sm text-muted-foreground">
              {signedCritical} of {totalCritical} critical agreements signed
              {totalCritical === 0 && " — add your SHA, Founders Agreement, and Vesting Schedules"}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{agreements.length} agreement(s) tracked</p>
        <Button size="sm" onClick={() => { setForm(EMPTY_FORM); setOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Add Agreement
        </Button>
      </div>

      {agreements.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No agreements tracked"
          description="Track your Shareholder Agreements, vesting schedules, and founder agreements — investors look for these."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agreement</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Parties</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Critical</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agreements.map(a => {
              const statusInfo = STATUS_MAP[a.status] || STATUS_MAP.pending;
              const StatusIcon = statusInfo.icon;
              return (
                <TableRow key={a.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{a.title}</p>
                      {a.key_terms && <p className="text-xs text-muted-foreground line-clamp-1">{a.key_terms}</p>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {AGREEMENT_TYPES.find(t => t.value === a.agreement_type)?.label || a.agreement_type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{a.parties?.join(", ") || "—"}</TableCell>
                  <TableCell>
                    <Select value={a.status} onValueChange={v => handleStatusUpdate(a.id, v)}>
                      <SelectTrigger className="w-32 h-8">
                        <div className="flex items-center gap-1">
                          <StatusIcon className={`h-3.5 w-3.5 ${statusInfo.color}`} />
                          <span className="capitalize text-xs">{a.status.replace("_", " ")}</span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        {["pending", "signed", "under_review", "expired", "not_applicable"].map(s => (
                          <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    {a.is_critical && <Badge variant="destructive" className="text-xs">Critical</Badge>}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {a.execution_date ? format(new Date(a.execution_date), "dd MMM yyyy") : "—"}
                  </TableCell>
                  <TableCell>{/* Future: link document */}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Add Agreement</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Agreement Type</Label>
              <Select value={form.agreement_type} onValueChange={v => setForm(f => ({ ...f, agreement_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AGREEMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Founder SHA - Series Seed" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Execution Date</Label>
                <Input type="date" value={form.execution_date} onChange={e => setForm(f => ({ ...f, execution_date: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Expiry Date</Label>
                <Input type="date" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Parties (comma-separated)</Label>
              <Input value={form.parties} onChange={e => setForm(f => ({ ...f, parties: e.target.value }))} placeholder="e.g. Rajesh Kumar, Priya Sharma" />
            </div>
            <div className="space-y-2">
              <Label>Signed By (comma-separated)</Label>
              <Input value={form.signed_by} onChange={e => setForm(f => ({ ...f, signed_by: e.target.value }))} placeholder="Names of signatories" />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["pending", "signed", "under_review", "expired", "not_applicable"].map(s => (
                    <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Key Terms</Label>
              <Textarea value={form.key_terms} onChange={e => setForm(f => ({ ...f, key_terms: e.target.value }))} rows={2} placeholder="Summary of key terms..." />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox checked={form.is_critical} onCheckedChange={v => setForm(f => ({ ...f, is_critical: !!v }))} />
              <Label className="text-sm">Investor-critical agreement</Label>
            </div>
            <Button className="w-full" onClick={handleSave} disabled={!form.title}>Add Agreement</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
