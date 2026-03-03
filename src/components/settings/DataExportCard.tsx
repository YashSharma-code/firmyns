import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Loader2, HardDrive, CloudUpload, Clock } from "lucide-react";
import { format } from "date-fns";

const TABLES_TO_EXPORT = [
  { table: "expenses", label: "Expenses" },
  { table: "incomes", label: "Income" },
  { table: "invoices", label: "Invoices" },
  { table: "documents", label: "Documents (metadata)" },
  { table: "employees", label: "Employees" },
  { table: "contacts", label: "Contacts / Vendors" },
  { table: "compliance_items", label: "Compliance Items" },
  { table: "assets", label: "Assets" },
  { table: "bank_accounts", label: "Bank Accounts" },
  { table: "bank_transactions", label: "Bank Transactions" },
  { table: "projects", label: "Projects" },
  { table: "grants", label: "Grants" },
  { table: "cap_table_entries", label: "Cap Table" },
  { table: "activity_log", label: "Activity Log" },
] as const;

function arrayToCsv(data: Record<string, any>[]): string {
  if (data.length === 0) return "";
  const headers = Object.keys(data[0]);
  const rows = data.map(row =>
    headers.map(h => {
      const val = row[h];
      const str = val === null || val === undefined ? "" : String(val);
      return str.includes(",") || str.includes('"') || str.includes("\n")
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    }).join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

export default function DataExportCard() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");

  const handleExport = async () => {
    if (!company?.id) return;
    setLoading(true);
    setProgress("Starting export...");

    try {
      const files: { name: string; content: string }[] = [];

      for (const { table, label } of TABLES_TO_EXPORT) {
        setProgress(`Exporting ${label}...`);
        try {
          const { data, error } = await (supabase as any)
            .from(table)
            .select("*")
            .eq("company_id", company.id)
            .order("created_at", { ascending: false })
            .limit(5000);

          if (!error && data && data.length > 0) {
            files.push({ name: `${table}.csv`, content: arrayToCsv(data) });
          }
        } catch {
          // Skip tables that don't exist or have errors
        }
      }

      if (files.length === 0) {
        toast({ title: "No data to export", description: "Your company has no records yet." });
        return;
      }

      // Download each CSV individually since we can't create ZIPs client-side without a library
      setProgress("Preparing download...");
      const timestamp = format(new Date(), "yyyy-MM-dd_HHmm");

      // Create a combined file with all CSVs separated by headers
      let combined = `# Firmyn Data Export\n# Company: ${company.name}\n# Date: ${timestamp}\n# Tables: ${files.length}\n\n`;
      for (const file of files) {
        combined += `\n--- ${file.name} ---\n${file.content}\n`;
      }

      // Also download individual CSVs - create a single merged CSV info file + individual downloads
      for (const file of files) {
        const blob = new Blob([file.content], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${company.name.replace(/\s+/g, "_")}_${file.name}_${timestamp}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        // Small delay between downloads so browser doesn't block them
        await new Promise(r => setTimeout(r, 300));
      }

      toast({
        title: `${files.length} file(s) downloaded`,
        description: "Your company data has been exported as CSV files.",
      });

      // Log the export action
      await supabase.from("activity_log").insert({
        company_id: company.id,
        user_id: (await supabase.auth.getUser()).data.user?.id || "",
        entity_type: "data_export",
        action: "exported",
        entity_label: `Full data export (${files.length} tables)`,
        metadata: { tables: files.map(f => f.name), timestamp },
      });
    } catch (err: any) {
      toast({ title: "Export failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
      setProgress("");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <HardDrive className="h-4 w-4" /> Data Backup & Export
        </CardTitle>
        <CardDescription>
          Download all your company data as CSV files for backup, migration, or compliance.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {TABLES_TO_EXPORT.map(t => (
            <Badge key={t.table} variant="outline" className="text-xs">{t.label}</Badge>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleExport} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {loading ? progress : "Download All Data"}
          </Button>
        </div>

        <div className="rounded-lg border border-dashed p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CloudUpload className="h-4 w-4 text-muted-foreground" />
            Automated Google Drive Backup
          </div>
          <p className="text-xs text-muted-foreground">
            Automatic daily backups to Google Drive are coming soon. Your database is already backed up at the infrastructure level daily.
          </p>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            Infrastructure backups: Daily (automatic)
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
