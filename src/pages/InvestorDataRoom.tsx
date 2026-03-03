import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Building2, Users, Gavel, IndianRupee, Briefcase, Cpu,
  ClipboardList, CheckCircle2, AlertTriangle, XCircle,
  Shield, Copy, FolderOpen, Plus, FileText, Clock, Ban,
  ChevronDown, ChevronRight, Target, Upload, Download, Loader2, Trash2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DD_CATEGORIES, DD_CHECKLIST_ITEMS, getItemsByCategory, type DDChecklistItem, type DDCategoryId } from "@/lib/dd-checklist-items";

type StatusType = "uploaded" | "missing" | "expired" | "not_applicable";

interface ChecklistStatusRow {
  id: string;
  item_key: string;
  status: StatusType;
  document_id: string | null;
  uploaded_at: string | null;
  updated_at: string;
  owner_user_id: string | null;
  reviewer_user_id: string | null;
  remarks: string | null;
  expiry_date: string | null;
}

interface LinkedDoc {
  id: string;
  file_name: string;
  file_path: string;
  mime_type: string | null;
  category: string | null;
  created_at: string;
}

const CATEGORY_ICONS: Record<string, any> = {
  incorporation: Building2,
  founder: Users,
  governance: Gavel,
  financial: IndianRupee,
  commercial: Briefcase,
  technology: Cpu,
  extra: ClipboardList,
};

const STATUS_CONFIG: Record<StatusType, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: any }> = {
  uploaded: { label: "Uploaded", variant: "default", icon: CheckCircle2 },
  missing: { label: "Missing", variant: "destructive", icon: XCircle },
  expired: { label: "Expired", variant: "secondary", icon: Clock },
  not_applicable: { label: "N/A", variant: "outline", icon: Ban },
};

export default function InvestorDataRoom() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();

  const [statusMap, setStatusMap] = useState<Record<string, ChecklistStatusRow>>({});
  const [docMap, setDocMap] = useState<Record<string, LinkedDoc>>({});
  const [rooms, setRooms] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(DD_CATEGORIES.map(c => c.id)));
  const [editingItem, setEditingItem] = useState<DDChecklistItem | null>(null);
  const [editForm, setEditForm] = useState({ status: "missing" as StatusType, remarks: "", expiry_date: "" });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchAll = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    const [statusRes, roomsRes, logsRes] = await Promise.all([
      supabase.from("dd_checklist_status").select("*").eq("company_id", company.id),
      supabase.from("data_rooms").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("data_room_access_log").select("*").eq("company_id", company.id).order("accessed_at", { ascending: false }).limit(50),
    ]);

    const map: Record<string, ChecklistStatusRow> = {};
    (statusRes.data ?? []).forEach((row: any) => { map[row.item_key] = row; });
    setStatusMap(map);
    setRooms(roomsRes.data ?? []);
    setAccessLogs(logsRes.data ?? []);

    // Fetch linked documents
    const docIds = Object.values(map).map(r => r.document_id).filter(Boolean) as string[];
    if (docIds.length > 0) {
      const { data: docs } = await supabase
        .from("documents")
        .select("id, file_name, file_path, mime_type, category, created_at")
        .in("id", docIds);
      const dm: Record<string, LinkedDoc> = {};
      (docs ?? []).forEach(d => { dm[d.id] = d as LinkedDoc; });
      setDocMap(dm);
    }

    setLoading(false);
  }, [company]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Stats
  const stats = useMemo(() => {
    const total = DD_CHECKLIST_ITEMS.length;
    const uploaded = DD_CHECKLIST_ITEMS.filter(i => statusMap[i.key]?.status === "uploaded").length;
    const missing = DD_CHECKLIST_ITEMS.filter(i => !statusMap[i.key] || statusMap[i.key].status === "missing").length;
    const expired = DD_CHECKLIST_ITEMS.filter(i => statusMap[i.key]?.status === "expired").length;
    const criticalTotal = DD_CHECKLIST_ITEMS.filter(i => i.isCritical).length;
    const criticalUploaded = DD_CHECKLIST_ITEMS.filter(i => i.isCritical && statusMap[i.key]?.status === "uploaded").length;
    const criticalMissing = criticalTotal - criticalUploaded;
    const completeness = total > 0 ? Math.round((uploaded / total) * 100) : 0;
    return { total, uploaded, missing, expired, criticalTotal, criticalUploaded, criticalMissing, completeness };
  }, [statusMap]);

  const toggleCategory = (id: string) => {
    setExpandedCategories(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const openEdit = (item: DDChecklistItem) => {
    const existing = statusMap[item.key];
    setEditForm({
      status: existing?.status ?? "missing",
      remarks: existing?.remarks ?? "",
      expiry_date: existing?.expiry_date ?? "",
    });
    setEditingItem(item);
  };

  const handleFileUpload = async (file: File) => {
    if (!company || !user || !editingItem) return;
    setUploading(true);

    try {
      const bucket = "compliance-filings";
      const path = `${company.id}/${Date.now()}-${file.name}`;

      const { error: storageErr } = await supabase.storage
        .from(bucket)
        .upload(path, file, { contentType: file.type });
      if (storageErr) throw storageErr;

      // Create document record
      const { data: docData, error: docErr } = await supabase.from("documents").insert({
        company_id: company.id,
        entity_type: "other" as any,
        file_path: `${bucket}/${path}`,
        file_name: file.name,
        mime_type: file.type,
        notes: `[dd-checklist:${editingItem.key}]`,
        uploaded_by: user.id,
        category: "statutory",
      }).select("id").single();

      if (docErr) throw docErr;

      // Update checklist status
      const existing = statusMap[editingItem.key];
      const payload = {
        company_id: company.id,
        item_key: editingItem.key,
        status: "uploaded" as StatusType,
        document_id: docData.id,
        remarks: editForm.remarks || null,
        expiry_date: editForm.expiry_date || null,
        uploaded_at: new Date().toISOString(),
        owner_user_id: user.id,
      };

      const { error } = existing
        ? await supabase.from("dd_checklist_status").update(payload).eq("id", existing.id)
        : await supabase.from("dd_checklist_status").insert(payload);

      if (error) throw error;

      toast({ title: "Document uploaded", description: `${file.name} linked to "${editingItem.label}"` });
      setEditForm(f => ({ ...f, status: "uploaded" }));
      fetchAll();
    } catch (err: any) {
      console.error("DD upload error:", err);
      toast({ title: "Upload failed", description: err?.message || JSON.stringify(err), variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const downloadDocument = async (doc: LinkedDoc) => {
    try {
      // file_path is stored as "bucket/path"
      const parts = doc.file_path.split("/");
      const bucket = parts[0];
      const filePath = parts.slice(1).join("/");

      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, 300);

      if (error) throw error;
      window.open(data.signedUrl, "_blank");
    } catch (err: any) {
      toast({ title: "Download failed", description: err?.message || "Could not generate download link", variant: "destructive" });
    }
  };

  const removeDocument = async () => {
    if (!editingItem) return;
    const existing = statusMap[editingItem.key];
    if (!existing) return;

    const { error } = await supabase.from("dd_checklist_status")
      .update({ document_id: null, status: "missing", uploaded_at: null })
      .eq("id", existing.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Document unlinked" });
    setEditForm(f => ({ ...f, status: "missing" }));
    fetchAll();
  };

  const saveStatus = async () => {
    if (!company || !editingItem) return;
    const existing = statusMap[editingItem.key];
    const payload = {
      company_id: company.id,
      item_key: editingItem.key,
      status: editForm.status,
      remarks: editForm.remarks || null,
      expiry_date: editForm.expiry_date || null,
      uploaded_at: editForm.status === "uploaded" && !existing?.uploaded_at ? new Date().toISOString() : existing?.uploaded_at ?? null,
      owner_user_id: user?.id ?? null,
    };

    const { error } = existing
      ? await supabase.from("dd_checklist_status").update(payload).eq("id", existing.id)
      : await supabase.from("dd_checklist_status").insert(payload);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Status updated" });
    setEditingItem(null);
    fetchAll();
  };

  const createDataRoom = async () => {
    if (!company) return;
    const { error } = await supabase.from("data_rooms").insert({
      company_id: company.id,
      title: `Investor Data Room — ${new Date().toLocaleDateString("en-IN")}`,
      created_by: user?.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Data Room created" });
    fetchAll();
  };

  const toggleRoom = async (room: any) => {
    const { error } = await supabase.from("data_rooms").update({ is_active: !room.is_active }).eq("id", room.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: room.is_active ? "Data Room deactivated" : "Data Room activated" });
    fetchAll();
  };

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/data-room/${token}`);
    toast({ title: "Link copied to clipboard" });
  };

  const getStatusForItem = (key: string): StatusType => statusMap[key]?.status ?? "missing";

  const getCategoryStats = (categoryId: string) => {
    const items = getItemsByCategory(categoryId);
    const uploaded = items.filter(i => getStatusForItem(i.key) === "uploaded").length;
    return { total: items.length, uploaded };
  };

  const getLinkedDoc = (key: string): LinkedDoc | null => {
    const docId = statusMap[key]?.document_id;
    return docId ? docMap[docId] ?? null : null;
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Investor Due Diligence Data Room"
        description="Checklist-based compliance tracker for investor, auditor, and bank readiness"
        actions={
          <Button size="sm" onClick={createDataRoom}>
            <Plus className="mr-1.5 h-4 w-4" /> Generate Investor Data Room
          </Button>
        }
      />

      {/* Readiness Score */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Target className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Data Room Completeness</h2>
                <p className="text-sm text-muted-foreground">
                  {stats.uploaded} of {stats.total} documents ready
                  {stats.criticalMissing > 0 && (
                    <span className="text-destructive font-medium ml-2">• {stats.criticalMissing} critical items missing</span>
                  )}
                </p>
              </div>
            </div>
            <span className="text-3xl font-bold text-foreground">{stats.completeness}%</span>
          </div>
          <Progress value={stats.completeness} className="h-3" />
        </CardContent>
      </Card>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <StatCard title="Uploaded" value={String(stats.uploaded)} icon={CheckCircle2} className="border-success/30" />
        <StatCard title="Missing" value={String(stats.missing)} icon={XCircle} className={stats.missing > 0 ? "border-destructive/30" : ""} />
        <StatCard title="Expired" value={String(stats.expired)} icon={Clock} className={stats.expired > 0 ? "border-warning/30" : ""} />
        <StatCard title="Critical Missing" value={String(stats.criticalMissing)} icon={AlertTriangle} className={stats.criticalMissing > 0 ? "border-destructive/30" : ""} />
      </div>

      <Tabs defaultValue="checklist">
        <TabsList>
          <TabsTrigger value="checklist">Document Checklist</TabsTrigger>
          <TabsTrigger value="datarooms">Data Rooms ({rooms.length})</TabsTrigger>
          <TabsTrigger value="access">Access Log ({accessLogs.length})</TabsTrigger>
        </TabsList>

        {/* CHECKLIST TAB */}
        <TabsContent value="checklist" className="mt-4 space-y-3">
          {DD_CATEGORIES.map(cat => {
            const Icon = CATEGORY_ICONS[cat.id];
            const items = getItemsByCategory(cat.id);
            const catStats = getCategoryStats(cat.id);
            const isExpanded = expandedCategories.has(cat.id);
            const hasMissingCritical = items.some(i => i.isCritical && getStatusForItem(i.key) !== "uploaded" && getStatusForItem(i.key) !== "not_applicable");

            return (
              <Card key={cat.id} className={hasMissingCritical ? "border-destructive/20" : ""}>
                <CardHeader
                  className="cursor-pointer py-3 px-4"
                  onClick={() => toggleCategory(cat.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                      <Icon className="h-5 w-5 text-primary" />
                      <CardTitle className="text-sm font-semibold">{cat.label}</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasMissingCritical && (
                        <Badge variant="destructive" className="text-[10px]">Missing Critical</Badge>
                      )}
                      <Badge variant="outline" className="text-xs">
                        {catStats.uploaded}/{catStats.total}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="pt-0 px-4 pb-3">
                    <div className="data-table-wrapper">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[35%]">Document</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>File</TableHead>
                            <TableHead>Uploaded</TableHead>
                            <TableHead>Expiry</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map(item => {
                            const s = statusMap[item.key];
                            const status = getStatusForItem(item.key);
                            const cfg = STATUS_CONFIG[status];
                            const StatusIcon = cfg.icon;
                            const linkedDoc = getLinkedDoc(item.key);
                            const isExpiringSoon = s?.expiry_date && new Date(s.expiry_date) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

                            return (
                              <TableRow key={item.key}>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">{item.label}</span>
                                    {item.isCritical && <Badge variant="destructive" className="text-[9px] px-1.5 py-0">Critical</Badge>}
                                  </div>
                                  {item.description && <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>}
                                </TableCell>
                                <TableCell>
                                  <Badge variant={cfg.variant} className="gap-1 text-xs">
                                    <StatusIcon className="h-3 w-3" />
                                    {cfg.label}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {linkedDoc ? (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 text-xs gap-1 text-primary"
                                      onClick={() => downloadDocument(linkedDoc)}
                                    >
                                      <Download className="h-3 w-3" />
                                      {linkedDoc.file_name.length > 20
                                        ? linkedDoc.file_name.slice(0, 20) + "…"
                                        : linkedDoc.file_name}
                                    </Button>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {s?.uploaded_at ? new Date(s.uploaded_at).toLocaleDateString() : "—"}
                                </TableCell>
                                <TableCell>
                                  {s?.expiry_date ? (
                                    <span className={`text-xs ${isExpiringSoon ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                                      {new Date(s.expiry_date).toLocaleDateString()}
                                      {isExpiringSoon && " ⚠️"}
                                    </span>
                                  ) : "—"}
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => openEdit(item)}>
                                    {status === "missing" ? "Upload" : "Manage"}
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </TabsContent>

        {/* DATA ROOMS TAB */}
        <TabsContent value="datarooms" className="mt-4">
          {rooms.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FolderOpen className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-sm font-medium text-foreground">No data rooms yet</p>
                <p className="text-xs text-muted-foreground mt-1">Generate an investor data room to share documents securely.</p>
                <Button size="sm" className="mt-4" onClick={createDataRoom}>
                  <Plus className="mr-1.5 h-4 w-4" /> Create Data Room
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rooms.map(room => (
                <Card key={room.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{room.title}</CardTitle>
                      <Badge variant={room.is_active ? "default" : "secondary"}>
                        {room.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Created {new Date(room.created_at).toLocaleDateString()}</span>
                      <span>Completeness: {stats.completeness}%</span>
                    </div>
                    <div className="text-xs font-mono bg-muted p-2 rounded break-all">
                      {room.share_token?.substring(0, 20)}…
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" variant="outline" onClick={() => copyLink(room.share_token)}>
                        <Copy className="mr-1 h-3 w-3" /> Copy Link
                      </Button>
                      <Button size="sm" variant={room.is_active ? "destructive" : "default"} onClick={() => toggleRoom(room)}>
                        {room.is_active ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ACCESS LOG TAB */}
        <TabsContent value="access" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4" /> Access Log
              </CardTitle>
            </CardHeader>
            <CardContent>
              {accessLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No access recorded yet.</p>
              ) : (
                <div className="data-table-wrapper">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Investor</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Accessed</TableHead>
                        <TableHead>Sections Viewed</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {accessLogs.map(l => (
                        <TableRow key={l.id}>
                          <TableCell className="font-medium">{l.investor_name || "Anonymous"}</TableCell>
                          <TableCell>{l.investor_email || "—"}</TableCell>
                          <TableCell className="text-sm">{new Date(l.accessed_at).toLocaleString()}</TableCell>
                          <TableCell className="text-sm">{(l.sections_viewed || []).join(", ") || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit / Upload Dialog */}
      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingItem?.label}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2">
              Upload, download, or update status for this document
              {editingItem?.isCritical && <Badge variant="destructive" className="text-[9px]">Critical</Badge>}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Current Document */}
            {editingItem && (() => {
              const linkedDoc = getLinkedDoc(editingItem.key);
              if (!linkedDoc) return null;
              return (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Current Document</p>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-sm font-medium truncate">{linkedDoc.file_name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => downloadDocument(linkedDoc)}>
                        <Download className="h-3 w-3" /> Download
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 text-destructive hover:text-destructive" onClick={removeDocument}>
                        <Trash2 className="h-3 w-3" /> Unlink
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* File Upload */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                {editingItem && getLinkedDoc(editingItem.key) ? "Replace Document" : "Upload Document"}
              </label>
              <div className="flex gap-2">
                <Input
                  ref={fileInputRef}
                  type="file"
                  className="flex-1"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                />
                {uploading && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mt-2" />}
              </div>
              <p className="text-[11px] text-muted-foreground">
                File will be stored securely and linked to this checklist item. Uploading auto-sets status to "Uploaded".
              </p>
            </div>

            {/* Status */}
            <div>
              <label className="text-sm font-medium text-foreground">Status</label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm(f => ({ ...f, status: v as StatusType }))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="uploaded">✅ Uploaded</SelectItem>
                  <SelectItem value="missing">❌ Missing</SelectItem>
                  <SelectItem value="expired">⏰ Expired</SelectItem>
                  <SelectItem value="not_applicable">➖ Not Applicable</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Expiry */}
            {editingItem?.hasExpiry && (
              <div>
                <label className="text-sm font-medium text-foreground">Expiry Date</label>
                <Input
                  type="date"
                  className="mt-1"
                  value={editForm.expiry_date}
                  onChange={(e) => setEditForm(f => ({ ...f, expiry_date: e.target.value }))}
                />
              </div>
            )}

            {/* Remarks */}
            <div>
              <label className="text-sm font-medium text-foreground">Remarks</label>
              <Textarea
                className="mt-1"
                placeholder="Add notes about this document…"
                value={editForm.remarks}
                onChange={(e) => setEditForm(f => ({ ...f, remarks: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>Cancel</Button>
            <Button onClick={saveStatus}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
