import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { untypedFrom } from "@/lib/supabase-untyped";
import { useCompany } from "@/lib/company-context";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileSpreadsheet, Check, AlertTriangle, Download, Loader2 } from "lucide-react";

type ImportType = "vendors" | "employees" | "balances" | "expenses";

const TEMPLATES: Record<ImportType, { headers: string[]; sample: string[][]; table: string; mapRow: (row: string[], companyId: string) => Record<string, unknown> }> = {
  vendors: {
    headers: ["Name", "Email", "Phone", "GSTIN", "PAN", "Address", "TDS Rate"],
    sample: [["Acme Corp", "billing@acme.com", "9876543210", "27AABCU9603R1ZJ", "AABCU9603R", "Mumbai", "2"]],
    table: "contacts",
    mapRow: (r, cid) => ({
      company_id: cid, name: r[0], email: r[1] || null, phone: r[2] || null,
      gstin: r[3] || null, pan: r[4] || null, address: r[5] || null,
      tds_rate: r[6] ? Number(r[6]) : null, tds_applicable: !!r[6],
      type: "vendor",
    }),
  },
  employees: {
    headers: ["Name", "Email", "Phone", "Designation", "Department", "Join Date (YYYY-MM-DD)", "CTC"],
    sample: [["Rajesh Kumar", "rajesh@company.com", "9876543210", "Engineer", "Engineering", "2024-01-15", "1200000"]],
    table: "employees",
    mapRow: (r, cid) => ({
      company_id: cid, name: r[0], email: r[1] || null, phone: r[2] || null,
      designation: r[3] || null, department: r[4] || null,
      join_date: r[5] || null, ctc: r[6] ? Number(r[6]) : null,
      status: "active", employment_type: "full_time",
    }),
  },
  balances: {
    headers: ["Account Code", "Account Name", "Account Type (asset/liability/equity/income/expense)", "Opening Balance"],
    sample: [["1001", "Cash in Hand", "asset", "50000"], ["2001", "Accounts Payable", "liability", "25000"]],
    table: "chart_of_accounts",
    mapRow: (r, cid) => ({
      company_id: cid, account_code: r[0], account_name: r[1],
      account_type: r[2] || "asset", description: r[3] ? `Opening balance: ₹${r[3]}` : null,
    }),
  },
  expenses: {
    headers: ["Date (YYYY-MM-DD)", "Description", "Amount", "Category", "Vendor Name", "Project Name", "Status"],
    sample: [
      ["2025-01-15", "Office supplies", "5000", "Operations", "Acme Corp", "Project Alpha", "approved"],
      ["2025-01-20", "Cloud hosting", "12000", "Technology", "AWS India", "", "approved"],
    ],
    table: "expenses",
    mapRow: (r, cid) => ({
      company_id: cid,
      expense_date: r[0] || new Date().toISOString().split("T")[0],
      description: r[1] || "Imported expense",
      amount: r[2] ? Number(r[2]) : 0,
      purpose_note: r[3] || null,
      status: r[6] || "approved",
      is_deleted: false,
      is_voided: false,
      paid_amount: 0,
    }),
  },
};

interface Props {
  type: ImportType;
  trigger?: React.ReactNode;
  onComplete?: () => void;
}

export default function BulkImportDialog({ type, trigger, onComplete }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<string[][]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const config = TEMPLATES[type];

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      const lines = text.split("\n").map(l => l.split(",").map(c => c.trim().replace(/^"|"$/g, "")));
      // Skip header row if it matches template headers
      const first = lines[0]?.map(h => h.toLowerCase());
      const templateFirst = config.headers.map(h => h.toLowerCase().split(" ")[0]);
      const hasHeader = templateFirst.some(t => first?.some(f => f.includes(t)));
      setRows(hasHeader ? lines.slice(1).filter(r => r[0]) : lines.filter(r => r[0]));
      setResult(null);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleImport = async () => {
    if (!company || rows.length === 0) return;
    setImporting(true);
    let success = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const mapped = config.mapRow(rows[i], company.id);
        const { error } = await untypedFrom(config.table).insert(mapped);
        if (error) errors.push(`Row ${i + 1}: ${error.message}`);
        else success++;
      } catch (err: unknown) {
        errors.push(`Row ${i + 1}: ${err instanceof Error ? err.message : "Unknown error"}`);
      }
    }

    setResult({ success, errors });
    setImporting(false);
    if (success > 0) {
      toast({ title: `Imported ${success} ${type}`, description: errors.length > 0 ? `${errors.length} row(s) had errors` : undefined });
      onComplete?.();
    }
  };

  const downloadTemplate = () => {
    const csv = [config.headers.join(","), ...config.sample.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}-import-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <FileSpreadsheet className="h-4 w-4 mr-1" /> Import {type}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            Bulk Import — {type.charAt(0).toUpperCase() + type.slice(1)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="h-4 w-4 mr-1" /> Download Template
            </Button>
            <input type="file" accept=".csv,.txt" className="hidden" ref={fileRef} onChange={handleFile} />
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4 mr-1" /> Upload CSV
            </Button>
          </div>

          <div className="text-xs text-muted-foreground">
            <p className="font-medium mb-1">Expected columns:</p>
            <div className="flex flex-wrap gap-1">
              {config.headers.map(h => <Badge key={h} variant="outline" className="text-xs">{h}</Badge>)}
            </div>
          </div>

          {rows.length > 0 && (
            <div className="rounded-md border p-3">
              <p className="text-sm font-medium mb-2">{rows.length} row(s) ready to import</p>
              <div className="max-h-32 overflow-y-auto text-xs space-y-1">
                {rows.slice(0, 5).map((r, i) => (
                  <div key={i} className="flex gap-2 text-muted-foreground">
                    <span className="text-foreground font-medium w-6">{i + 1}.</span>
                    <span className="truncate">{r.slice(0, 3).join(" · ")}</span>
                  </div>
                ))}
                {rows.length > 5 && <p className="text-muted-foreground">…and {rows.length - 5} more</p>}
              </div>
            </div>
          )}

          {result && (
            <div className={`rounded-md p-3 ${result.errors.length > 0 ? "bg-warning/10 border border-warning/20" : "bg-[hsl(var(--success))]/10 border border-[hsl(var(--success))]/20"}`}>
              <div className="flex items-center gap-2 mb-1">
                {result.errors.length > 0 ? <AlertTriangle className="h-4 w-4 text-warning" /> : <Check className="h-4 w-4 text-[hsl(var(--success))]" />}
                <span className="text-sm font-medium">{result.success} imported successfully</span>
              </div>
              {result.errors.length > 0 && (
                <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                  {result.errors.slice(0, 3).map((e, i) => <p key={i}>{e}</p>)}
                </div>
              )}
            </div>
          )}

          <Button onClick={handleImport} disabled={rows.length === 0 || importing} className="w-full">
            {importing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
            Import {rows.length} row(s)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
