import { useState } from "react";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Award, Download, FileText, Shield, Users, Database } from "lucide-react";

const EVIDENCE_CATEGORIES = [
  {
    id: "access_controls",
    label: "Access Controls",
    icon: Users,
    description: "User roles, RLS policies, team access logs",
    tables: ["company_users", "activity_log"],
  },
  {
    id: "audit_trail",
    label: "Audit Trail",
    icon: FileText,
    description: "Change logs, activity logs, consent records",
    tables: ["change_log", "activity_log", "consent_logs"],
  },
  {
    id: "data_protection",
    label: "Data Protection",
    icon: Shield,
    description: "DPDPA requests, consent withdrawals, data sharing consents",
    tables: ["activity_log"],
  },
  {
    id: "incident_response",
    label: "Incident Response",
    icon: Database,
    description: "Security incidents, resolution timelines",
    tables: ["security_incidents"],
  },
];

export default function CertificationEvidenceExport() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [exporting, setExporting] = useState<string | null>(null);

  const exportEvidence = async (categoryId: string) => {
    if (!company) return;
    setExporting(categoryId);
    try {
      const category = EVIDENCE_CATEGORIES.find((c) => c.id === categoryId);
      if (!category) return;

      const allData: Record<string, any[]> = {};

      for (const table of category.tables) {
        let query = supabase.from(table as any).select("*").eq("company_id", company.id).order("created_at", { ascending: false }).limit(500);

        // For data protection, filter relevant entity types
        if (categoryId === "data_protection" && table === "activity_log") {
          query = query.in("entity_type", ["dpdpa_request", "consent_withdrawal", "data_sharing_consent"]);
        }

        const { data, error } = await query;
        if (error) throw error;
        allData[table] = data ?? [];
      }

      // Generate CSV
      const csvParts: string[] = [];
      csvParts.push(`# ${category.label} Evidence Export`);
      csvParts.push(`# Company: ${company.name}`);
      csvParts.push(`# Generated: ${new Date().toISOString()}`);
      csvParts.push(`# Period: Last 500 records per table`);
      csvParts.push("");

      for (const [table, rows] of Object.entries(allData)) {
        csvParts.push(`## Table: ${table}`);
        if (rows.length > 0) {
          const headers = Object.keys(rows[0]);
          csvParts.push(headers.join(","));
          rows.forEach((row) => {
            csvParts.push(
              headers.map((h) => {
                const val = row[h];
                if (val === null || val === undefined) return "";
                const str = typeof val === "object" ? JSON.stringify(val) : String(val);
                return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
              }).join(",")
            );
          });
        } else {
          csvParts.push("(no records)");
        }
        csvParts.push("");
      }

      const blob = new Blob([csvParts.join("\n")], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${categoryId}-evidence-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);

      toast({ title: "Evidence exported", description: `${category.label} evidence downloaded as CSV.` });
    } catch (err: any) {
      toast({ title: "Export failed", description: err.message, variant: "destructive" });
    } finally {
      setExporting(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Award className="h-4 w-4 text-primary" />
          Certification Evidence (ISO 27001 / SOC 2)
        </CardTitle>
        <CardDescription>
          Export audit evidence packages for ISO 27001, SOC 2, or DPDPA self-assessment certifications.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {EVIDENCE_CATEGORIES.map((cat, i) => (
          <div key={cat.id}>
            {i > 0 && <Separator className="my-3" />}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <cat.icon className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{cat.label}</p>
                  <p className="text-xs text-muted-foreground">{cat.description}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportEvidence(cat.id)}
                disabled={exporting === cat.id}
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                {exporting === cat.id ? "Exporting…" : "Export CSV"}
              </Button>
            </div>
          </div>
        ))}

        <Separator className="my-3" />
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">ISO 27001</Badge>
          <Badge variant="outline" className="text-xs">SOC 2 Type I</Badge>
          <Badge variant="outline" className="text-xs">DPDPA Self-Assessment</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          These exports provide structured evidence for auditor review. Combine with policy documents and system architecture diagrams for complete certification packages.
        </p>
      </CardContent>
    </Card>
  );
}
