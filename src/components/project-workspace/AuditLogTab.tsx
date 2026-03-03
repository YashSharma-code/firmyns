import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/shared/EmptyState";
import { ScrollText, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props { projectId: string; }

export default function AuditLogTab({ projectId }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    if (!company) return;
    supabase.from("audit_log").select("*")
      .eq("company_id", company.id)
      .eq("entity_type", "project")
      .eq("entity_id", projectId)
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => setLogs(data ?? []));
  }, [company, projectId]);

  const exportCSV = () => {
    if (logs.length === 0) return;
    const headers = ["Timestamp", "Action", "Details"];
    const rows = logs.map(l => [
      new Date(l.created_at).toISOString(),
      l.action,
      JSON.stringify(l.metadata).replace(/"/g, '""'),
    ]);
    const csv = [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${projectId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Audit log exported as CSV" });
  };

  const exportPDF = () => {
    if (logs.length === 0) return;
    // Simple text-based PDF-like export using printable HTML
    const html = `
      <html><head><title>Audit Log</title>
      <style>body{font-family:Arial,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:12px}th{background:#f5f5f5;font-weight:600}h1{font-size:18px}.meta{color:#666;font-size:12px;margin-top:4px}</style>
      </head><body>
      <h1>Audit Log — Project</h1>
      <p class="meta">Exported: ${new Date().toLocaleString()} · ${logs.length} entries</p>
      <table><tr><th>Timestamp</th><th>Action</th><th>Details</th></tr>
      ${logs.map(l => `<tr><td>${new Date(l.created_at).toLocaleString()}</td><td>${l.action}</td><td style="max-width:300px;word-break:break-all">${JSON.stringify(l.metadata)}</td></tr>`).join("")}
      </table></body></html>`;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    }
    toast({ title: "Audit log opened for printing/PDF" });
  };

  return (
    <div className="pt-4">
      {logs.length === 0 ? (
        <EmptyState icon={ScrollText} title="No audit log entries" description="Actions performed on this project will be logged here." />
      ) : (
        <>
          <div className="flex justify-end gap-2 mb-3">
            <Button variant="outline" size="sm" onClick={exportCSV}>
              <Download className="h-3.5 w-3.5 mr-1.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={exportPDF}>
              <Download className="h-3.5 w-3.5 mr-1.5" /> PDF
            </Button>
          </div>
          <div className="data-table-wrapper">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map(l => (
                  <TableRow key={l.id}>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{l.action}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[300px] truncate">{JSON.stringify(l.metadata)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
