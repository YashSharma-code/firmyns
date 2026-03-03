import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Loader2, Plus, BookOpen, Edit2, IndianRupee, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const fmt = (n: number) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

export default function GrantCatalog() {
  const { toast } = useToast();
  const [schemes, setSchemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [search, setSearch] = useState("");

  const initialForm = {
    name: "", issuer: "", central_or_state: "central",
    description: "", eligibility_summary: "", funding_type: "grant",
    max_ticket_size: "", reporting_intensity_score: "3",
    deadline_type: "rolling", deadline_date: "", source_url: "",
    required_documents: "", sector_tags: "", states: "",
    required_registrations: "", legal_types: "",
  };
  const [form, setForm] = useState(initialForm);

  const fetchSchemes = useCallback(async () => {
    const { data } = await supabase.from("grant_schemes").select("*").order("name");
    setSchemes(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchSchemes(); }, [fetchSchemes]);
  useRefetchOnFocus(fetchSchemes);

  const openEdit = (s: any) => {
    setEditing(s);
    setForm({
      name: s.name, issuer: s.issuer, central_or_state: s.central_or_state,
      description: s.description || "", eligibility_summary: s.eligibility_summary || "",
      funding_type: s.funding_type || "grant", max_ticket_size: String(s.max_ticket_size || ""),
      reporting_intensity_score: String(s.reporting_intensity_score || 3),
      deadline_type: s.deadline_type || "rolling", deadline_date: s.deadline_date || "",
      source_url: s.source_url || "",
      required_documents: (s.required_documents || []).join(", "),
      sector_tags: (s.sector_tags || []).join(", "),
      states: (s.states || []).join(", "),
      required_registrations: (s.required_registrations || []).join(", "),
      legal_types: (s.legal_types || []).join(", "),
    });
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name, issuer: form.issuer, central_or_state: form.central_or_state,
      description: form.description || null, eligibility_summary: form.eligibility_summary || null,
      funding_type: form.funding_type, max_ticket_size: Number(form.max_ticket_size) || 0,
      reporting_intensity_score: Number(form.reporting_intensity_score) || 3,
      deadline_type: form.deadline_type, deadline_date: form.deadline_date || null,
      source_url: form.source_url || null,
      required_documents: form.required_documents ? form.required_documents.split(",").map(s => s.trim()) : [],
      sector_tags: form.sector_tags ? form.sector_tags.split(",").map(s => s.trim()) : [],
      states: form.states ? form.states.split(",").map(s => s.trim()) : [],
      required_registrations: form.required_registrations ? form.required_registrations.split(",").map(s => s.trim()) : [],
      legal_types: form.legal_types ? form.legal_types.split(",").map(s => s.trim()) : [],
      last_verified_at: new Date().toISOString(),
    };

    let error;
    if (editing) {
      ({ error } = await supabase.from("grant_schemes").update(payload).eq("id", editing.id));
    } else {
      ({ error } = await supabase.from("grant_schemes").insert(payload));
    }

    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: editing ? "Scheme updated" : "Scheme created" });
    setOpen(false);
    setEditing(null);
    setForm(initialForm);
    fetchSchemes();
  };

  const filtered = schemes.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.issuer.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Grant Catalog (Admin)"
        description="Manage the grant schemes database"
        actions={
          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditing(null); setForm(initialForm); } }}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Scheme</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>{editing ? "Edit Scheme" : "Add Grant Scheme"}</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5 col-span-2">
                    <Label>Scheme Name *</Label>
                    <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Issuer *</Label>
                    <Input value={form.issuer} onChange={e => setForm(f => ({ ...f, issuer: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Central/State</Label>
                    <Select value={form.central_or_state} onValueChange={v => setForm(f => ({ ...f, central_or_state: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="central">Central</SelectItem>
                        <SelectItem value="state">State</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Funding Type</Label>
                    <Select value={form.funding_type} onValueChange={v => setForm(f => ({ ...f, funding_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="grant">Grant</SelectItem>
                        <SelectItem value="debt">Debt</SelectItem>
                        <SelectItem value="capex">CapEx</SelectItem>
                        <SelectItem value="opex">OpEx</SelectItem>
                        <SelectItem value="reimbursement">Reimbursement</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Ticket Size (₹)</Label>
                    <Input type="number" value={form.max_ticket_size} onChange={e => setForm(f => ({ ...f, max_ticket_size: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Reporting Intensity (1–5)</Label>
                    <Select value={form.reporting_intensity_score} onValueChange={v => setForm(f => ({ ...f, reporting_intensity_score: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5].map(i => <SelectItem key={i} value={String(i)}>{i}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Deadline Type</Label>
                    <Select value={form.deadline_type} onValueChange={v => setForm(f => ({ ...f, deadline_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rolling">Rolling</SelectItem>
                        <SelectItem value="fixed">Fixed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {form.deadline_type === "fixed" && (
                    <div className="space-y-1.5">
                      <Label>Deadline Date</Label>
                      <Input type="date" value={form.deadline_date} onChange={e => setForm(f => ({ ...f, deadline_date: e.target.value }))} />
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Eligibility Summary</Label>
                  <Textarea rows={2} value={form.eligibility_summary} onChange={e => setForm(f => ({ ...f, eligibility_summary: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Sector Tags (comma-separated)</Label>
                  <Input value={form.sector_tags} onChange={e => setForm(f => ({ ...f, sector_tags: e.target.value }))} placeholder="technology, healthtech, cleantech" />
                </div>
                <div className="space-y-1.5">
                  <Label>States (comma-separated, for state schemes)</Label>
                  <Input value={form.states} onChange={e => setForm(f => ({ ...f, states: e.target.value }))} placeholder="maharashtra, karnataka" />
                </div>
                <div className="space-y-1.5">
                  <Label>Required Registrations (comma-separated)</Label>
                  <Input value={form.required_registrations} onChange={e => setForm(f => ({ ...f, required_registrations: e.target.value }))} placeholder="dpiit, msme_udyam" />
                </div>
                <div className="space-y-1.5">
                  <Label>Legal Types (comma-separated)</Label>
                  <Input value={form.legal_types} onChange={e => setForm(f => ({ ...f, legal_types: e.target.value }))} placeholder="private_limited, llp" />
                </div>
                <div className="space-y-1.5">
                  <Label>Required Documents (comma-separated)</Label>
                  <Input value={form.required_documents} onChange={e => setForm(f => ({ ...f, required_documents: e.target.value }))} placeholder="pan_card, bank_statement_6m" />
                </div>
                <div className="space-y-1.5">
                  <Label>Source URL</Label>
                  <Input value={form.source_url} onChange={e => setForm(f => ({ ...f, source_url: e.target.value }))} placeholder="https://..." />
                </div>
                <Button type="submit" className="w-full">{editing ? "Update Scheme" : "Create Scheme"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="mb-4">
        <Input placeholder="Search schemes…" value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Scheme</TableHead>
                <TableHead>Issuer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Max ₹</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Burden</TableHead>
                <TableHead>Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium max-w-[200px] truncate">{s.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[150px] truncate">{s.issuer}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize text-xs">{s.central_or_state}</Badge></TableCell>
                  <TableCell className="text-right font-mono text-sm">{s.max_ticket_size > 0 ? fmt(s.max_ticket_size) : "—"}</TableCell>
                  <TableCell className="text-sm capitalize">{s.deadline_type}{s.deadline_date ? ` (${s.deadline_date})` : ""}</TableCell>
                  <TableCell>
                    <Badge variant={s.reporting_intensity_score <= 2 ? "default" : s.reporting_intensity_score <= 3 ? "secondary" : "destructive"} className="text-xs">
                      {s.reporting_intensity_score}/5
                    </Badge>
                  </TableCell>
                  <TableCell>{s.is_active ? "✓" : "—"}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(s)}><Edit2 className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
