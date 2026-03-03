import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
import { useCompany } from "@/lib/company-context";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Plus, Lightbulb, FlaskConical, BookOpen, Cpu } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import VentureProfileCard from "./VentureProfileCard";

const IP_TYPES = [
  { value: "patent", label: "Patent" },
  { value: "provisional_patent", label: "Provisional Patent" },
  { value: "trademark", label: "Trademark" },
  { value: "copyright", label: "Copyright" },
  { value: "design", label: "Design" },
  { value: "trade_secret", label: "Trade Secret" },
  { value: "license", label: "License" },
  { value: "research_mou", label: "Research MoU" },
];

const IP_STATUS_BADGE: Record<string, string> = {
  filed: "bg-warning/20 text-warning",
  granted: "bg-chart-2/20 text-chart-2",
  pending: "bg-muted text-muted-foreground",
  expired: "bg-destructive/20 text-destructive",
  abandoned: "bg-destructive/20 text-destructive",
  active: "bg-chart-2/20 text-chart-2",
};

export default function TechIPTab() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [ipAssets, setIpAssets] = useState<Tables<"ip_assets">[]>([]);
  const [innovations, setInnovations] = useState<Tables<"innovation_register">[]>([]);
  const [profile, setProfile] = useState<Tables<"company_profiles"> | null>(null);
  const [loading, setLoading] = useState(true);
  const [ipOpen, setIpOpen] = useState(false);
  const [innovOpen, setInnovOpen] = useState(false);
  const [subTab, setSubTab] = useState("venture");

  const [ipForm, setIpForm] = useState({
    title: "", ip_type: "patent" as string, application_number: "",
    filing_date: "", status: "pending", jurisdiction: "India",
    owner: "", notes: "",
  });

  const [innovForm, setInnovForm] = useState({
    innovation_title: "", description: "", date_created: new Date().toISOString().split("T")[0],
    prototype_status: "concept", repository_link: "",
  });

  const fetchData = async () => {
    if (!company) return;
    setLoading(true);
    const [{ data: ip }, { data: innov }, { data: prof }] = await Promise.all([
      supabase.from("ip_assets").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("innovation_register").select("*").eq("company_id", company.id).order("date_created", { ascending: false }),
      supabase.from("company_profiles").select("*").eq("company_id", company.id).maybeSingle(),
    ]);
    setIpAssets(ip ?? []);
    setInnovations(innov ?? []);
    setProfile(prof);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [company]);

  const createIP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("ip_assets").insert({
      company_id: company.id,
      title: ipForm.title,
      ip_type: ipForm.ip_type as Database["public"]["Enums"]["ip_type"],
      application_number: ipForm.application_number || null,
      filing_date: ipForm.filing_date || null,
      status: ipForm.status,
      jurisdiction: ipForm.jurisdiction || null,
      owner: ipForm.owner || null,
      notes: ipForm.notes || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "IP Asset added" });
    setIpForm({ title: "", ip_type: "patent", application_number: "", filing_date: "", status: "pending", jurisdiction: "India", owner: "", notes: "" });
    setIpOpen(false);
    fetchData();
  };

  const createInnovation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("innovation_register").insert({
      company_id: company.id,
      innovation_title: innovForm.innovation_title,
      description: innovForm.description || null,
      date_created: innovForm.date_created,
      prototype_status: innovForm.prototype_status || null,
      repository_link: innovForm.repository_link || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Innovation recorded" });
    setInnovForm({ innovation_title: "", description: "", date_created: new Date().toISOString().split("T")[0], prototype_status: "concept", repository_link: "" });
    setInnovOpen(false);
    fetchData();
  };

  if (loading) return <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>;

  return (
    <div className="pt-4 space-y-4 animate-fade-in">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold">{ipAssets.length}</p><p className="text-xs text-muted-foreground">IP Assets</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-chart-2">{ipAssets.filter(i => i.status === "granted" || i.status === "active").length}</p><p className="text-xs text-muted-foreground">Granted/Active</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-warning">{ipAssets.filter(i => i.status === "filed" || i.status === "pending").length}</p><p className="text-xs text-muted-foreground">Pending</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-primary">{innovations.length}</p><p className="text-xs text-muted-foreground">Innovations</p></CardContent></Card>
      </div>

      {/* Company Tech Profile Summary */}
      {profile && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5"><Cpu className="h-4 w-4" /> Company Technology Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div><span className="text-muted-foreground">Sector:</span> <span className="font-medium">{profile.sector || "—"}</span></div>
              <div><span className="text-muted-foreground">Stage:</span> <span className="font-medium">{profile.stage || "—"}</span></div>
              <div><span className="text-muted-foreground">TRL Level:</span> <span className="font-medium">{profile.trl_level ? `TRL ${profile.trl_level}` : "—"}</span></div>
              <div><span className="text-muted-foreground">Business Model:</span> <span className="font-medium">{profile.business_model || "—"}</span></div>
            </div>
            {profile.value_proposition && (
              <p className="text-sm mt-2 text-muted-foreground"><span className="font-medium text-foreground">Value Proposition:</span> {profile.value_proposition}</p>
            )}
            {profile.differentiation && (
              <p className="text-sm mt-1 text-muted-foreground"><span className="font-medium text-foreground">Differentiation:</span> {profile.differentiation}</p>
            )}
          </CardContent>
        </Card>
      )}

      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList>
          <TabsTrigger value="venture" className="gap-1.5"><Lightbulb className="h-3.5 w-3.5" /> Venture Profile</TabsTrigger>
          <TabsTrigger value="ip" className="gap-1.5"><Shield className="h-3.5 w-3.5" /> IP Assets ({ipAssets.length})</TabsTrigger>
          <TabsTrigger value="innovations" className="gap-1.5"><FlaskConical className="h-3.5 w-3.5" /> Innovations ({innovations.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="venture" className="mt-4">
          <VentureProfileCard />
        </TabsContent>

        <TabsContent value="ip" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Dialog open={ipOpen} onOpenChange={setIpOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add IP Asset</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add IP Asset</DialogTitle></DialogHeader>
                <form onSubmit={createIP} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Title *</Label><Input value={ipForm.title} onChange={e => setIpForm(f => ({ ...f, title: e.target.value }))} required /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>IP Type</Label>
                      <Select value={ipForm.ip_type} onValueChange={v => setIpForm(f => ({ ...f, ip_type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{IP_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>Status</Label>
                      <Select value={ipForm.status} onValueChange={v => setIpForm(f => ({ ...f, status: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="filed">Filed</SelectItem>
                          <SelectItem value="granted">Granted</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="expired">Expired</SelectItem>
                          <SelectItem value="abandoned">Abandoned</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Application Number</Label><Input value={ipForm.application_number} onChange={e => setIpForm(f => ({ ...f, application_number: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Filing Date</Label><Input type="date" value={ipForm.filing_date} onChange={e => setIpForm(f => ({ ...f, filing_date: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Jurisdiction</Label><Input value={ipForm.jurisdiction} onChange={e => setIpForm(f => ({ ...f, jurisdiction: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Owner</Label><Input value={ipForm.owner} onChange={e => setIpForm(f => ({ ...f, owner: e.target.value }))} /></div>
                  </div>
                  <div className="space-y-2"><Label>Notes</Label><Textarea value={ipForm.notes} onChange={e => setIpForm(f => ({ ...f, notes: e.target.value }))} /></div>
                  <Button type="submit" className="w-full">Add IP Asset</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {ipAssets.length === 0 ? (
            <EmptyState icon={Shield} title="No IP assets tracked" description="Track patents, trademarks, copyrights, and other intellectual property." actionLabel="Add IP Asset" onAction={() => setIpOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Application #</TableHead>
                    <TableHead>Filed</TableHead>
                    <TableHead>Jurisdiction</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ipAssets.map(ip => (
                    <TableRow key={ip.id}>
                      <TableCell className="font-medium">{ip.title}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{ip.ip_type?.replace("_", " ")}</Badge></TableCell>
                      <TableCell className="font-mono text-sm">{ip.application_number || "—"}</TableCell>
                      <TableCell className="text-sm">{ip.filing_date || "—"}</TableCell>
                      <TableCell className="text-sm">{ip.jurisdiction || "—"}</TableCell>
                      <TableCell>
                        <Badge className={`${IP_STATUS_BADGE[ip.status] || "bg-muted text-muted-foreground"} capitalize`} variant="outline">
                          {ip.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="innovations" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Dialog open={innovOpen} onOpenChange={setInnovOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Log Innovation</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Log Innovation / Proof-of-Invention</DialogTitle></DialogHeader>
                <form onSubmit={createInnovation} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Innovation Title *</Label><Input value={innovForm.innovation_title} onChange={e => setInnovForm(f => ({ ...f, innovation_title: e.target.value }))} required /></div>
                  <div className="space-y-2"><Label>Description</Label><Textarea value={innovForm.description} onChange={e => setInnovForm(f => ({ ...f, description: e.target.value }))} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Date Created</Label><Input type="date" value={innovForm.date_created} onChange={e => setInnovForm(f => ({ ...f, date_created: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Prototype Status</Label>
                      <Select value={innovForm.prototype_status} onValueChange={v => setInnovForm(f => ({ ...f, prototype_status: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="concept">Concept</SelectItem>
                          <SelectItem value="prototype">Prototype</SelectItem>
                          <SelectItem value="mvp">MVP</SelectItem>
                          <SelectItem value="production">Production</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2"><Label>Repository / Link</Label><Input value={innovForm.repository_link} onChange={e => setInnovForm(f => ({ ...f, repository_link: e.target.value }))} placeholder="https://github.com/..." /></div>
                  <Button type="submit" className="w-full">Log Innovation</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {innovations.length === 0 ? (
            <EmptyState icon={Lightbulb} title="No innovations logged" description="Record proof-of-invention, prototypes, and research outputs for IP protection." actionLabel="Log Innovation" onAction={() => setInnovOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Innovation</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {innovations.map(inv => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.innovation_title}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{inv.description || "—"}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{inv.prototype_status || "—"}</Badge></TableCell>
                      <TableCell className="text-sm">{inv.date_created}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
