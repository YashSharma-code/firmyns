import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Upload, Download, Trash2, AlertTriangle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { logDownload } from "@/lib/download-logger";
import { differenceInDays, parseISO, format } from "date-fns";
import type { Tables, Database } from "@/integrations/supabase/types";

const buckets = [
  { id: "receipts", label: "Receipts" },
  { id: "contracts", label: "Contracts" },
  { id: "compliance-filings", label: "Compliance Filings" },
  { id: "audit-documents", label: "Audit Documents" },
  { id: "uc-soe-reports", label: "UC/SOE Reports" },
];

const entityTypes = ["expense", "purchase_order", "invoice", "compliance", "project", "grant", "payroll", "travel", "asset", "other"] as const;

const documentCategories = [
  { value: "statutory", label: "Statutory" },
  { value: "financial", label: "Financial" },
  { value: "contracts", label: "Contracts" },
  { value: "employees", label: "Employees" },
  { value: "ip", label: "IP & Technology" },
  { value: "audit", label: "Audit" },
  { value: "csr", label: "CSR" },
  { value: "other", label: "Other" },
];

interface ExpiringDoc {
  id: string;
  file_name: string;
  category: string;
  expiry_date: string;
  days_left: number;
}

function parseExpiryFromNotes(notes: string | null): string | null {
  if (!notes) return null;
  const match = notes.match(/\[expiry:(\d{4}-\d{2}-\d{2})\]/);
  return match ? match[1] : null;
}

export default function Documents() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [docs, setDocs] = useState<Tables<"documents">[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [bucket, setBucket] = useState("receipts");
  const [entityType, setEntityType] = useState<string>("expense");
  const [category, setCategory] = useState("other");
  const [entityId, setEntityId] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [expiringSoon, setExpiringSoon] = useState<ExpiringDoc[]>([]);

  const fetchDocs = async () => {
    if (!company) return;
    const { data } = await supabase
      .from("documents")
      .select("*")
      .eq("company_id", company.id)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false });
    const allDocs = data ?? [];
    setDocs(allDocs);

    // Parse expiring documents (within 30 days)
    const now = new Date();
    const expiring: ExpiringDoc[] = [];
    allDocs.forEach(d => {
      const expiry = parseExpiryFromNotes(d.notes);
      if (!expiry) return;
      const days = differenceInDays(parseISO(expiry), now);
      if (days >= -7 && days <= 30) {
        expiring.push({
          id: d.id,
          file_name: d.file_name || "Unnamed",
          category: d.category || "other",
          expiry_date: expiry,
          days_left: days,
        });
      }
    });
    expiring.sort((a, b) => a.days_left - b.days_left);
    setExpiringSoon(expiring);
  };

  useEffect(() => { fetchDocs(); }, [company]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user || !file) return;
    setUploading(true);
    try {
      const path = `${company.id}/${Date.now()}-${file.name}`;
      const { error: storageErr } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type });
      if (storageErr) throw storageErr;
      try {
        await supabase.from("documents").insert({
          company_id: company.id, entity_type: entityType as Database["public"]["Enums"]["document_entity"], entity_id: entityId || null,
          file_path: `${bucket}/${path}`, file_name: file.name, mime_type: file.type,
          notes: notes || null, uploaded_by: user.id, category,
        });
      } catch { /* ignore DB errors */ }
      toast({ title: "Document uploaded successfully" });
      setFile(null); setNotes(""); setEntityId(""); setUploadOpen(false); fetchDocs();
    } catch (err: unknown) {
      toast({ title: "Upload failed", description: err instanceof Error ? err.message : "Unknown error", variant: "destructive" });
    } finally { setUploading(false); }
  };

  const handleDownload = async (doc: Tables<"documents">) => {
    const parts = doc.file_path.split("/");
    const bucketName = parts[0];
    const filePath = parts.slice(1).join("/");
    const { data, error } = await supabase.storage.from(bucketName).download(filePath);
    if (error) { toast({ title: "Download failed", description: error.message, variant: "destructive" }); return; }
    if (company && user) { logDownload({ companyId: company.id, userId: user.id, entityType: "document", entityId: doc.id, fileName: doc.file_name }); }
    const url = URL.createObjectURL(data);
    const a = document.createElement("a"); a.href = url; a.download = doc.file_name || "document"; a.click(); URL.revokeObjectURL(url);
  };

  const handleSoftDelete = async (doc: Tables<"documents">) => {
    if (!user) return;
    await supabase.from("documents").update({ is_deleted: true, deleted_at: new Date().toISOString(), deleted_by: user.id }).eq("id", doc.id);
    toast({ title: "Document archived (soft deleted)" }); fetchDocs();
  };

  const filteredDocs = activeCategory === "all" ? docs : docs.filter(d => d.category === activeCategory);
  const categoryCounts = documentCategories.map(c => ({ ...c, count: docs.filter(d => d.category === c.value).length }));

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Document Vault"
        description={`${docs.length} documents — categorized repository with audit trail`}
        actions={
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Upload className="mr-1.5 h-4 w-4" /> Upload Document</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Upload Document</DialogTitle></DialogHeader>
              <form onSubmit={handleUpload} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{documentCategories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Storage Bucket</Label>
                    <Select value={bucket} onValueChange={setBucket}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{buckets.map(b => <SelectItem key={b.id} value={b.id}>{b.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Entity Type</Label>
                  <Select value={entityType} onValueChange={setEntityType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{entityTypes.map(t => <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Entity ID (optional)</Label>
                  <Input value={entityId} onChange={e => setEntityId(e.target.value)} placeholder="Link to specific project, vendor, employee ID" />
                </div>
                <div className="space-y-2">
                  <Label>File *</Label>
                  <Input type="file" onChange={e => setFile(e.target.files?.[0] || null)} required />
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Description or reference" />
                </div>
                <Button type="submit" className="w-full" disabled={!file || uploading}>{uploading ? "Uploading…" : "Upload"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Expiring Soon Section */}
      {expiringSoon.length > 0 && (
        <Card className="mb-6 border-warning/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              Expiring Soon
              <Badge variant="secondary" className="ml-auto text-[10px]">{expiringSoon.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {expiringSoon.map(d => (
                <div key={d.id} className="flex items-center gap-3 rounded-lg border p-2.5 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate text-foreground">{d.file_name}</p>
                    <p className="text-[11px] text-muted-foreground capitalize">{d.category} · Expires {format(parseISO(d.expiry_date), "dd MMM yyyy")}</p>
                  </div>
                  <Badge
                    variant={d.days_left < 0 ? "destructive" : d.days_left <= 7 ? "destructive" : "secondary"}
                    className="text-[10px] shrink-0"
                  >
                    {d.days_left < 0 ? "Expired" : d.days_left === 0 ? "Today" : `${d.days_left}d left`}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Button variant={activeCategory === "all" ? "default" : "outline"} size="sm" onClick={() => setActiveCategory("all")}>All ({docs.length})</Button>
        {categoryCounts.map(c => (
          <Button key={c.value} variant={activeCategory === c.value ? "default" : "outline"} size="sm" onClick={() => setActiveCategory(c.value)}>{c.label} ({c.count})</Button>
        ))}
      </div>

      {filteredDocs.length === 0 ? (
        <EmptyState icon={FileText} title={activeCategory === "all" ? "No documents uploaded" : `No ${activeCategory} documents`} description="Upload receipts, contracts, compliance filings, and audit documents." actionLabel="Upload Document" onAction={() => setUploadOpen(true)} />
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Entity Type</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDocs.map(d => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.file_name || "Unnamed"}</TableCell>
                  <TableCell><Badge variant="secondary" className="capitalize text-xs">{d.category || "other"}</Badge></TableCell>
                  <TableCell><Badge variant="outline" className="capitalize text-xs">{d.entity_type?.replace("_", " ")}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">v{d.version || 1}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{d.notes || "—"}</TableCell>
                  <TableCell className="text-sm">{new Date(d.created_at).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleDownload(d)} aria-label={`Download ${d.file_name}`}><Download className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleSoftDelete(d)} className="text-destructive hover:text-destructive" aria-label={`Delete ${d.file_name}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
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
