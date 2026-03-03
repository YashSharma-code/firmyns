import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";
import { FileText, AlertTriangle, CheckCircle2 } from "lucide-react";

interface Props { projectId: string; }

export default function ProjectDocumentsTab({ projectId }: Props) {
  const { company } = useCompany();
  const [docs, setDocs] = useState<any[]>([]);
  const [missingBillsCount, setMissingBillsCount] = useState(0);
  const [requiredDocs, setRequiredDocs] = useState<any[]>([]);
  const [docLinks, setDocLinks] = useState<any[]>([]);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const [{ data: d }, { data: expenses }, { data: allDocs }, { data: reqDocs }, { data: dLinks }] = await Promise.all([
        supabase.from("documents").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
        supabase.from("expenses").select("id").eq("project_id", projectId).eq("company_id", company.id),
        supabase.from("documents").select("entity_id").eq("company_id", company.id).eq("entity_type", "expense"),
        supabase.from("required_documents").select("*").eq("project_id", projectId).eq("company_id", company.id),
        supabase.from("document_links").select("*").eq("company_id", company.id),
      ]);
      setDocs(d ?? []);
      const expenseIds = (expenses ?? []).map(e => e.id);
      const linkedIds = new Set((allDocs ?? []).map(d => d.entity_id));
      setMissingBillsCount(expenseIds.filter(id => !linkedIds.has(id)).length);
      setRequiredDocs(reqDocs ?? []);
      setDocLinks(dLinks ?? []);
    };
    load();
  }, [company, projectId]);

  const getDocFulfilled = (reqDocId: string) => docLinks.some(dl => dl.required_document_id === reqDocId);

  const fulfilledCount = requiredDocs.filter(rd => getDocFulfilled(rd.id)).length;
  const totalRequired = requiredDocs.length;
  const completionPct = totalRequired > 0 ? (fulfilledCount / totalRequired) * 100 : 0;

  return (
    <div className="space-y-4 pt-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Documents" value={String(docs.length)} icon={FileText} />
        <StatCard title="Missing Bills" value={String(missingBillsCount)} icon={AlertTriangle} className={missingBillsCount > 0 ? "border-warning/30" : ""} />
        <StatCard title="Evidence Checklist" value={`${fulfilledCount}/${totalRequired}`} icon={CheckCircle2} />
      </div>

      {/* Document Completeness Bar */}
      {totalRequired > 0 && (
        <Card>
          <CardContent className="py-3 px-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">
                {fulfilledCount} of {totalRequired} expected documents uploaded for this project
              </span>
              <span className="text-xs text-muted-foreground">{Math.round(completionPct)}%</span>
            </div>
            <Progress value={completionPct} className="h-2" />
            {fulfilledCount < totalRequired && (
              <p className="text-xs text-muted-foreground mt-2">
                Missing: {requiredDocs.filter(rd => !getDocFulfilled(rd.id)).map(rd => rd.title).join(", ")}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Documents ({docs.length})</TabsTrigger>
          <TabsTrigger value="evidence">Evidence Checklist ({totalRequired})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          {docs.length === 0 ? (
            <EmptyState icon={FileText} title="No documents" description="Upload bills, invoices, photos, and UC proofs." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>File Name</TableHead><TableHead>Entity Type</TableHead><TableHead>Type</TableHead><TableHead>Uploaded</TableHead></TableRow></TableHeader>
                <TableBody>
                  {docs.map(d => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">{d.file_name || "Unnamed"}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{d.entity_type}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{d.mime_type || "—"}</TableCell>
                      <TableCell className="text-sm">{new Date(d.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="evidence" className="mt-4">
          {requiredDocs.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="No evidence requirements" description="Required documents for compliance and tranche milestones will appear here." />
          ) : (
            <div className="space-y-3">
              {requiredDocs.map(rd => {
                const fulfilled = getDocFulfilled(rd.id);
                return (
                  <Card key={rd.id} className={fulfilled ? "border-chart-2/30" : "border-warning/30"}>
                    <CardContent className="flex items-center justify-between py-3 px-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{rd.title}</span>
                          {rd.is_mandatory && <Badge variant="destructive" className="text-xs">Required</Badge>}
                        </div>
                        {rd.description && <p className="text-xs text-muted-foreground mt-0.5">{rd.description}</p>}
                        <p className="text-xs text-muted-foreground capitalize">For: {rd.entity_type.replace("_", " ")}</p>
                      </div>
                      <Badge variant={fulfilled ? "default" : "secondary"}>
                        {fulfilled ? <><CheckCircle2 className="h-3 w-3 mr-1" /> Fulfilled</> : "Pending"}
                      </Badge>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
