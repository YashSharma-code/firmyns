import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Eye, Users, Building2, Landmark, Globe, Send, FileText, Clock, UserPlus, X, CheckCircle2, AlertTriangle, ClipboardCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const VISIBILITY_OPTIONS = [
  { value: "private", label: "Private", icon: Lock, color: "text-muted-foreground" },
  { value: "incubator_only", label: "Incubator Only", icon: Building2, color: "text-blue-600" },
  { value: "funding_agency_only", label: "Funding Agency", icon: Landmark, color: "text-amber-600" },
  { value: "investors_only", label: "Investors Only", icon: Users, color: "text-green-600" },
  { value: "shared_via_application", label: "Application", icon: Send, color: "text-purple-600" },
  { value: "public", label: "Public", icon: Globe, color: "text-red-600" },
];

interface Doc {
  id: string; file_name: string; category: string | null; visibility: string;
  is_confidential: boolean; created_at: string; notes: string | null;
}
interface AccessLog {
  id: string; action: string; user_id: string; created_at: string; audit_reason: string | null;
}
interface AccessGrant {
  id: string; granted_to_user_id: string; role_type: string; access_level: string;
  is_active: boolean; granted_at: string; reason: string | null;
}

const INVESTOR_CHECKLIST = [
  { key: "incorporation", label: "Certificate of Incorporation", category: "statutory" },
  { key: "moa-aoa", label: "MOA / AOA", category: "statutory" },
  { key: "pan-card", label: "Company PAN Card", category: "statutory" },
  { key: "gstin", label: "GST Registration", category: "statutory" },
  { key: "board-resolution", label: "Board Resolution (latest)", category: "statutory" },
  { key: "financial-statements", label: "Audited Financial Statements", category: "financial" },
  { key: "bank-statement", label: "Bank Statements (6 months)", category: "financial" },
  { key: "cap-table", label: "Cap Table / Shareholding Pattern", category: "financial" },
  { key: "pitch-deck", label: "Pitch Deck", category: "other" },
  { key: "term-sheet", label: "Term Sheet / SHA", category: "contracts" },
  { key: "ip-documents", label: "IP / Patent / Trademark Docs", category: "ip" },
  { key: "team-agreements", label: "Founder / Employee Agreements", category: "employees" },
  { key: "compliance-certificates", label: "Compliance Certificates", category: "audit" },
  { key: "customer-contracts", label: "Key Customer Contracts", category: "contracts" },
  { key: "dpiit-certificate", label: "DPIIT Recognition Certificate", category: "statutory" },
];

export default function FounderDataRoom() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [documents, setDocuments] = useState<Doc[]>([]);
  const [accessLogs, setAccessLogs] = useState<AccessLog[]>([]);
  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantEmail, setGrantEmail] = useState("");
  const [grantRole, setGrantRole] = useState("investor");

  const fetchData = useCallback(async () => {
    if (!company) return;
    const [docsRes, logsRes, grantsRes] = await Promise.all([
      supabase.from("documents").select("id, file_name, category, visibility, is_confidential, created_at, notes")
        .eq("company_id", company.id).eq("is_deleted", false).order("created_at", { ascending: false }),
      supabase.from("document_access_log").select("*").eq("company_id", company.id)
        .order("created_at", { ascending: false }).limit(50),
      supabase.from("startup_access_grants").select("*").eq("company_id", company.id)
        .order("granted_at", { ascending: false }),
    ]);
    setDocuments((docsRes.data ?? []) as Doc[]);
    setAccessLogs((logsRes.data ?? []) as AccessLog[]);
    setAccessGrants((grantsRes.data ?? []) as AccessGrant[]);
    setLoading(false);
  }, [company]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const updateVisibility = async (docId: string, visibility: string) => {
    const { error } = await supabase.from("documents").update({ visibility: visibility as Database["public"]["Enums"]["doc_visibility"] }).eq("id", docId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Visibility updated" }); fetchData();
  };

  const revokeAccess = async (grantId: string) => {
    if (!user) return;
    const { error } = await supabase.from("startup_access_grants")
      .update({ is_active: false, revoked_at: new Date().toISOString(), revoked_by: user.id })
      .eq("id", grantId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Access revoked" }); fetchData();
  };

  const visibilityBadge = (v: string) => {
    const opt = VISIBILITY_OPTIONS.find(o => o.value === v);
    if (!opt) return <Badge variant="outline">{v}</Badge>;
    const Icon = opt.icon;
    return <Badge variant="outline" className="gap-1"><Icon className={`h-3 w-3 ${opt.color}`} />{opt.label}</Badge>;
  };

  // Readiness checklist logic
  const checklistStatus = INVESTOR_CHECKLIST.map(item => {
    const hasDoc = documents.some(d =>
      (d.category === item.category) ||
      d.file_name?.toLowerCase().includes(item.key.replace("-", " ")) ||
      d.file_name?.toLowerCase().includes(item.label.toLowerCase().split(" ")[0]?.toLowerCase() || "")
    );
    return { ...item, uploaded: hasDoc };
  });
  const uploadedCount = checklistStatus.filter(c => c.uploaded).length;
  const completionPct = Math.round((uploadedCount / INVESTOR_CHECKLIST.length) * 100);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Data Room"
        description="Control who can access your startup's documents"
        actions={
          <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><UserPlus className="mr-1.5 h-4 w-4" /> Grant Access</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Grant Document Access</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>User Email</Label>
                  <Input placeholder="reviewer@incubator.org" value={grantEmail} onChange={e => setGrantEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Role Type</Label>
                  <Select value={grantRole} onValueChange={setGrantRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="investor">Investor</SelectItem>
                      <SelectItem value="incubator_admin">Incubator</SelectItem>
                      <SelectItem value="funding_reviewer">Funding Agency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-muted-foreground">The user will be able to access documents matching their visibility level.</p>
                <Button className="w-full" disabled>Grant Access (requires user lookup)</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <Tabs defaultValue="readiness">
        <TabsList className="mb-4">
          <TabsTrigger value="readiness"><ClipboardCheck className="h-3.5 w-3.5 mr-1" />Readiness</TabsTrigger>
          <TabsTrigger value="documents"><FileText className="h-3.5 w-3.5 mr-1" />Documents</TabsTrigger>
          <TabsTrigger value="access"><Users className="h-3.5 w-3.5 mr-1" />Access Grants</TabsTrigger>
          <TabsTrigger value="logs"><Clock className="h-3.5 w-3.5 mr-1" />Access History</TabsTrigger>
        </TabsList>

        <TabsContent value="readiness">
          <Card className="mb-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" />
                Investor Readiness Checklist
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium">{uploadedCount} of {INVESTOR_CHECKLIST.length} expected documents</span>
                <span className="text-xs text-muted-foreground">{completionPct}%</span>
              </div>
              <Progress value={completionPct} className="h-2 mb-4" />
              <div className="space-y-2">
                {checklistStatus.map(item => (
                  <div key={item.key} className={`flex items-center gap-3 rounded-lg border p-2.5 ${item.uploaded ? "border-chart-2/20 bg-chart-2/5" : "border-warning/20 bg-warning/5"}`}>
                    {item.uploaded
                      ? <CheckCircle2 className="h-4 w-4 text-chart-2 shrink-0" />
                      : <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                    }
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground capitalize">{item.category}</p>
                    </div>
                    <Badge variant={item.uploaded ? "default" : "secondary"} className="text-[10px]">
                      {item.uploaded ? "Found" : "Missing"}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          {!loading && documents.length === 0 ? (
            <EmptyState icon={FileText} title="No documents" description="Upload documents from the Documents page to manage visibility here." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Visibility</TableHead>
                    <TableHead>Confidential</TableHead>
                    <TableHead>Uploaded</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.map(doc => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">{doc.file_name}</TableCell>
                      <TableCell><Badge variant="outline">{doc.category || "—"}</Badge></TableCell>
                      <TableCell>
                        <Select value={doc.visibility} onValueChange={v => updateVisibility(doc.id, v)}>
                          <SelectTrigger className="w-44 h-8"><SelectValue>{visibilityBadge(doc.visibility)}</SelectValue></SelectTrigger>
                          <SelectContent>
                            {VISIBILITY_OPTIONS.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                <div className="flex items-center gap-2"><opt.icon className={`h-3.5 w-3.5 ${opt.color}`} />{opt.label}</div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>{doc.is_confidential && <Badge variant="destructive">Confidential</Badge>}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{format(new Date(doc.created_at), "dd MMM yyyy")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="access">
          {accessGrants.length === 0 ? (
            <EmptyState icon={Users} title="No access grants" description="Grant access to investors, incubators, or funding agencies." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>User ID</TableHead><TableHead>Role</TableHead><TableHead>Level</TableHead><TableHead>Status</TableHead><TableHead>Granted</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {accessGrants.map(g => (
                    <TableRow key={g.id}>
                      <TableCell className="font-mono text-xs">{g.granted_to_user_id.slice(0, 8)}…</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{g.role_type.replace("_", " ")}</Badge></TableCell>
                      <TableCell className="capitalize">{g.access_level}</TableCell>
                      <TableCell>{g.is_active ? <Badge>Active</Badge> : <Badge variant="secondary">Revoked</Badge>}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{format(new Date(g.granted_at), "dd MMM yyyy")}</TableCell>
                      <TableCell>{g.is_active && <Button size="sm" variant="ghost" onClick={() => revokeAccess(g.id)}><X className="h-4 w-4 text-destructive" /></Button>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="logs">
          {accessLogs.length === 0 ? (
            <EmptyState icon={Clock} title="No access history" description="Access events will appear here when someone views or downloads your documents." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Action</TableHead><TableHead>User</TableHead><TableHead>Reason</TableHead><TableHead>When</TableHead></TableRow></TableHeader>
                <TableBody>
                  {accessLogs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell><Badge variant={log.action === "downloaded" ? "destructive" : "outline"} className="capitalize">{log.action}</Badge></TableCell>
                      <TableCell className="font-mono text-xs">{log.user_id.slice(0, 8)}…</TableCell>
                      <TableCell className="text-sm">{log.audit_reason || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{format(new Date(log.created_at), "dd MMM yyyy HH:mm")}</TableCell>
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
