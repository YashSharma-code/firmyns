import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, FileCheck, File, Trash2, Download, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

interface Props {
  trancheId: string;
  trancheName: string;
  proofsRequired: number;
  proofsUploaded: number;
  onUpdate: () => void;
}

interface ProofDoc {
  id: string;
  file_name: string;
  file_path: string;
  created_at: string;
  category: string;
}

export default function TrancheProofUpload({ trancheId, trancheName, proofsRequired, proofsUploaded, onUpdate }: Props) {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [docs, setDocs] = useState<ProofDoc[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!company) return;
    supabase.from("documents")
      .select("id, file_name, file_path, created_at, category")
      .eq("company_id", company.id)
      .eq("entity_type", "other" as Database["public"]["Enums"]["document_entity"])
      .eq("entity_id", trancheId)
      .order("created_at", { ascending: false })
      .then(({ data }) => setDocs((data ?? []) as ProofDoc[]));
  }, [company, trancheId]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || !company || !user) return;
    setUploading(true);
    let uploaded = 0;
    for (const file of Array.from(files)) {
      const path = `${company.id}/tranches/${trancheId}/${Date.now()}-${file.name}`;
      const { error: storageErr } = await supabase.storage.from("uc-soe-reports").upload(path, file, { contentType: file.type });
      if (storageErr) { toast({ title: "Upload error", description: storageErr.message, variant: "destructive" }); continue; }
      const { error: docErr } = await supabase.from("documents").insert({
        company_id: company.id,
        entity_type: "other" as Database["public"]["Enums"]["document_entity"],
        entity_id: trancheId,
        file_path: `uc-soe-reports/${path}`,
        file_name: file.name,
        mime_type: file.type,
        uploaded_by: user.id,
        category: "grant-proof",
        notes: `Proof document for ${trancheName}`,
      });
      if (!docErr) uploaded++;
    }
    // Update proofs_uploaded count on tranche
    await supabase.from("csr_tranches").update({ proofs_uploaded: (proofsUploaded || 0) + uploaded }).eq("id", trancheId);
    toast({ title: `${uploaded} proof(s) uploaded` });
    setUploading(false);
    onUpdate();
    // Refresh docs
    const { data } = await supabase.from("documents")
      .select("id, file_name, file_path, created_at, category")
      .eq("company_id", company!.id)
      .eq("entity_type", "other" as Database["public"]["Enums"]["document_entity"])
      .eq("entity_id", trancheId)
      .order("created_at", { ascending: false });
    setDocs((data ?? []) as ProofDoc[]);
  };

  const handleDelete = async (doc: ProofDoc) => {
    await supabase.from("documents").delete().eq("id", doc.id);
    const storagePath = doc.file_path.replace("uc-soe-reports/", "");
    await supabase.storage.from("uc-soe-reports").remove([storagePath]);
    if (proofsUploaded > 0) {
      await supabase.from("csr_tranches").update({ proofs_uploaded: Math.max(0, proofsUploaded - 1) }).eq("id", trancheId);
    }
    toast({ title: "Proof removed" });
    setDocs(docs.filter(d => d.id !== doc.id));
    onUpdate();
  };

  const pctComplete = proofsRequired > 0 ? Math.min(100, Math.round(((proofsUploaded || 0) / proofsRequired) * 100)) : (docs.length > 0 ? 100 : 0);
  const isComplete = proofsRequired > 0 ? (proofsUploaded || 0) >= proofsRequired : docs.length > 0;

  return (
    <Card className={`border ${isComplete ? "border-primary/20" : proofsRequired > 0 ? "border-warning/30" : ""}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            {isComplete ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <AlertTriangle className="h-4 w-4 text-warning" />}
            Proofs — {trancheName}
          </CardTitle>
          <Badge variant={isComplete ? "default" : "secondary"}>
            {proofsRequired > 0 ? `${proofsUploaded || 0}/${proofsRequired}` : `${docs.length} uploaded`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Uploaded docs */}
        {docs.map(doc => (
          <div key={doc.id} className="flex items-center justify-between text-sm border rounded-md p-2">
            <div className="flex items-center gap-2 min-w-0">
              <File className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">{doc.file_name}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(doc)}><Trash2 className="h-3 w-3" /></Button>
            </div>
          </div>
        ))}

        {/* Upload */}
        <label className="flex items-center gap-2 cursor-pointer">
          <Input type="file" multiple className="hidden" onChange={e => handleUpload(e.target.files)} disabled={uploading} />
          <Button variant="outline" size="sm" disabled={uploading} asChild>
            <span><Upload className="mr-1.5 h-3.5 w-3.5" />{uploading ? "Uploading…" : "Upload Proof"}</span>
          </Button>
        </label>
      </CardContent>
    </Card>
  );
}
