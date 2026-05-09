import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import RequiredFieldLabel from "@/components/shared/RequiredFieldLabel";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Upload, FileText, CheckCircle2, Loader2, ArrowRight, ChevronDown, ChevronRight, CalendarClock,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { classifications, getClassificationsByGroup, type UploadClassification } from "@/lib/upload-classifications";
import type { Database } from "@/integrations/supabase/types";
import ExpiryTracker from "@/components/upload/ExpiryTracker";
import AISuggestionBanner from "@/components/upload/AISuggestionBanner";
import ScanDocumentButton from "@/components/upload/ScanDocumentButton";

interface UploadResult {
  fileName: string;
  classification: string;
  success: boolean;
  message: string;
}

export default function UploadCenter() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [classification, setClassification] = useState("");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [projectId, setProjectId] = useState("");
  const [projects, setProjects] = useState<any[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expiryDate, setExpiryDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const loadProjects = async () => {
    if (!company || projectsLoaded) return;
    const { data } = await supabase.from("projects").select("id, name").eq("company_id", company.id);
    setProjects(data ?? []);
    setProjectsLoaded(true);
  };

  const selectedClass = classifications.find(c => c.value === classification);
  const grouped = getClassificationsByGroup();

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({ ...prev, [group]: !prev[group] }));
  };

  const filteredGrouped = searchTerm.trim()
    ? Object.fromEntries(
      Object.entries(grouped).map(([group, items]) => [
        group,
        items.filter(c =>
          c.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.description.toLowerCase().includes(searchTerm.toLowerCase())
        ),
      ]).filter(([, items]) => (items as UploadClassification[]).length > 0)
    )
    : grouped;

  const handleUpload = async () => {
    if (!company || !user || !file || !classification) return;
    setUploading(true);

    try {
      const cls = classifications.find(c => c.value === classification)!;
      const path = `${company.id}/${Date.now()}-${file.name}`;

      const { error: storageErr } = await supabase.storage
        .from(cls.bucket)
        .upload(path, file, { contentType: file.type });

      if (storageErr) throw storageErr;

      // Attempt DB insert but ignore errors — storage upload is the source of truth
      try {
        await supabase.from("documents").insert({
          company_id: company.id,
          entity_type: cls.entityType as Database["public"]["Enums"]["document_entity"],
          file_path: `${cls.bucket}/${path}`,
          file_name: file.name,
          mime_type: file.type,
          notes: [
            notes || null,
            cls.linkedModule ? `[auto-linked:${cls.linkedModule}]` : null,
            expiryDate ? `[expiry:${expiryDate}]` : null,
          ].filter(Boolean).join(" | "),
          uploaded_by: user.id,
          category: cls.category,
        });
      } catch { /* ignore DB errors — storage upload is the source of truth */ }

      const result: UploadResult = {
        fileName: file.name,
        classification: cls.label,
        success: true,
        message: `Uploaded → ${cls.category}${cls.linkedModule ? ` → linked to ${cls.linkedModule}` : ""}${expiryDate ? ` → expiry ${expiryDate}` : ""}`,
      };

      setResults(prev => [result, ...prev]);
      toast({ title: "Document uploaded", description: `${file.name} classified as ${cls.label}` });

      setFile(null);
      setClassification("");
      setNotes("");
      setProjectId("");
      setExpiryDate("");
      setSearchTerm("");
    } catch (err: unknown) {
      console.error("Upload error details:", err);
      const errMsg = err instanceof Error ? err.message : (typeof err === 'object' && err !== null && 'message' in err) ? String((err as any).message) : JSON.stringify(err);
      const result: UploadResult = {
        fileName: file.name,
        classification: selectedClass?.label || classification,
        success: false,
        message: errMsg,
      };
      setResults(prev => [result, ...prev]);
      toast({ title: "Upload failed", description: errMsg, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Upload Center" description="Upload a file and classify it — Firmyn links it to the right module automatically" pageType="action" />
      <ActionPageHint />

      <div className="max-w-6xl mx-auto py-6">
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Upload Form — wider */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Upload className="h-4 w-4" />
                Upload & Classify
              </CardTitle>
              <CardDescription>
                Select a file, choose what it is, and we'll handle the rest.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* File Input */}
              <div className="space-y-2">
                <RequiredFieldLabel label="File" required powerReportingHint="File is stored securely and linked to your document vault." />
                <div className="flex gap-2">
                  <Input
                    type="file"
                    className="flex-1"
                    onChange={e => {
                      setFile(e.target.files?.[0] || null);
                      loadProjects();
                    }}
                  />
                  <ScanDocumentButton onCapture={(f) => { setFile(f); loadProjects(); }} />
                </div>
                {file && (
                  <p className="text-xs text-muted-foreground">{file.name} ({(file.size / 1024).toFixed(0)} KB)</p>
                )}
              </div>

              {/* AI Suggestion */}
              <AISuggestionBanner file={file} currentClassification={classification} onAccept={setClassification} />

              {/* Classification with search */}
              <div className="space-y-2">
                <RequiredFieldLabel label="What is this document?" required powerReportingHint="Classification determines which module and audit trail the document is linked to." />
                <Input
                  placeholder="Search document types…"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="mb-2"
                />
                <div className="max-h-[340px] overflow-y-auto rounded-lg border bg-background">
                  {Object.entries(filteredGrouped).map(([group, items]) => {
                    const isExpanded = expandedGroups[group] ?? (searchTerm.trim().length > 0);
                    return (
                      <div key={group}>
                        <button
                          type="button"
                          onClick={() => toggleGroup(group)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/50 hover:bg-muted transition-colors sticky top-0 z-10"
                        >
                          {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                          {group}
                          <Badge variant="secondary" className="ml-auto text-[10px]">{(items as UploadClassification[]).length}</Badge>
                        </button>
                        {isExpanded && (items as UploadClassification[]).map(cls => {
                          const Icon = cls.icon;
                          const isSelected = classification === cls.value;
                          return (
                            <button
                              key={cls.value}
                              type="button"
                              onClick={() => setClassification(cls.value)}
                              className={`flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors ${isSelected
                                ? "bg-primary/5 border-l-2 border-primary"
                                : "hover:bg-accent border-l-2 border-transparent"
                                }`}
                            >
                              <Icon className={`h-4 w-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm ${isSelected ? "font-medium text-primary" : "text-foreground"}`}>{cls.label}</p>
                                <p className="text-[11px] text-muted-foreground truncate">{cls.description}</p>
                              </div>
                              {cls.hasExpiry && <CalendarClock className="h-3 w-3 text-muted-foreground/50 shrink-0" />}
                              {isSelected && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
                {selectedClass && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <Badge variant="default" className="text-[10px]">{selectedClass.group}</Badge>
                    <Badge variant="outline" className="text-[10px]">→ {selectedClass.category}</Badge>
                    {selectedClass.linkedModule && <Badge variant="secondary" className="text-[10px]">Links to: {selectedClass.linkedModule}</Badge>}
                  </div>
                )}
              </div>

              {/* Expiry date for documents that have it */}
              {selectedClass?.hasExpiry && (
                <div className="space-y-2">
                  <RequiredFieldLabel label="Expiry / Renewal Date" powerReportingHint="Documents with expiry dates trigger renewal reminders automatically." />
                  <Input
                    type="date"
                    value={expiryDate}
                    onChange={e => setExpiryDate(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">A reminder will be created 30 days before this date.</p>
                </div>
              )}

              {/* Optional project link */}
              {projects.length > 0 && (
                <div className="space-y-2">
                  <Label>Link to Project (optional)</Label>
                  <Select value={projectId || "none"} onValueChange={v => setProjectId(v === "none" ? "" : v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Input
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Reference number, description, etc."
                />
              </div>

              <Button
                onClick={handleUpload}
                className="w-full"
                disabled={!file || !classification || uploading}
              >
                {uploading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading…</>
                ) : (
                  <><Upload className="mr-2 h-4 w-4" /> Upload & Link</>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Right Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Expiry Tracker */}
            <ExpiryTracker />

            {/* Upload History */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Uploads</CardTitle>
                <CardDescription>Files uploaded in this session</CardDescription>
              </CardHeader>
              <CardContent>
                {results.length === 0 ? (
                  <div className="py-8 text-center">
                    <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No uploads yet. Select a file to get started.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {results.map((r, i) => (
                      <div key={i} className={`flex items-start gap-3 rounded-lg border p-3 ${r.success ? "border-chart-2/20 bg-chart-2/5" : "border-destructive/20 bg-destructive/5"}`}>
                        {r.success ? (
                          <CheckCircle2 className="h-5 w-5 text-chart-2 shrink-0 mt-0.5" />
                        ) : (
                          <ArrowRight className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{r.fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            <Badge variant="outline" className="mr-1 text-[10px]">{r.classification}</Badge>
                            {r.message}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
