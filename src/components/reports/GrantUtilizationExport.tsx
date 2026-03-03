import { Button } from "@/components/ui/button";
import { FileText, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface GrantUtilData {
  projectName: string;
  grantName: string;
  trancheName: string;
  received: number;
  utilized: number;
  utilizationPct: number;
  remaining: number;
  expenses: { date: string; description: string; amount: number; vendor?: string; budgetHead?: string }[];
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function GrantUtilizationExport({ data, companyName }: { data: GrantUtilData; companyName: string }) {
  const { toast } = useToast();

  const exportCSV = () => {
    const headers = ["Date", "Description", "Vendor", "Budget Head", "Amount"];
    const rows = data.expenses.map(e => [e.date, e.description, e.vendor || "", e.budgetHead || "", String(e.amount)]);
    const meta = [
      [`Grant Utilization Report — ${companyName}`],
      [`Project: ${data.projectName}`],
      [`Grant: ${data.grantName}`],
      [`Tranche: ${data.trancheName}`],
      [`Received: ${data.received}`, `Utilized: ${data.utilized}`, `Utilization: ${data.utilizationPct}%`],
      [],
    ];
    const csv = [...meta, headers, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `grant-utilization-${data.projectName}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV exported" });
  };

  const generatePDF = () => {
    const today = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const expRows = data.expenses.map((e, i) =>
      `<tr><td style="padding:6px;border:1px solid #ddd;">${i + 1}</td><td style="padding:6px;border:1px solid #ddd;">${e.date}</td><td style="padding:6px;border:1px solid #ddd;">${e.description}</td><td style="padding:6px;border:1px solid #ddd;">${e.vendor || "—"}</td><td style="padding:6px;border:1px solid #ddd;">${e.budgetHead || "—"}</td><td style="padding:6px;border:1px solid #ddd;text-align:right;font-family:monospace;">${fmt(e.amount)}</td></tr>`
    ).join("");

    const barWidth = Math.min(data.utilizationPct, 100);
    const barColor = data.utilizationPct > 90 ? "#dc2626" : data.utilizationPct > 70 ? "#d97706" : "#059669";

    const html = `
      <html><head><title>Grant Utilization — ${data.projectName}</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 32px; max-width: 800px; margin: 0 auto; color: #1a1a1a; font-size: 13px; }
        @media print { body { margin: 20px; } }
      </style>
      </head>
      <body>
        <h1 style="font-size:20px;margin:0;">${companyName}</h1>
        <h2 style="font-size:15px;color:#666;margin:4px 0 16px;">Grant Utilization Report — ${today}</h2>
        <div style="background:#f8f9fa;padding:16px;border-radius:4px;margin-bottom:16px;">
          <p><strong>Project:</strong> ${data.projectName} &nbsp; <strong>Grant:</strong> ${data.grantName} &nbsp; <strong>Tranche:</strong> ${data.trancheName}</p>
          <div style="display:flex;gap:32px;margin-top:8px;">
            <div><span style="color:#666;">Received</span><br><strong style="font-size:16px;font-family:monospace;">${fmt(data.received)}</strong></div>
            <div><span style="color:#666;">Utilized</span><br><strong style="font-size:16px;font-family:monospace;">${fmt(data.utilized)}</strong></div>
            <div><span style="color:#666;">Remaining</span><br><strong style="font-size:16px;font-family:monospace;">${fmt(data.remaining)}</strong></div>
          </div>
          <div style="margin-top:12px;background:#e5e7eb;border-radius:4px;height:12px;overflow:hidden;">
            <div style="width:${barWidth}%;height:100%;background:${barColor};border-radius:4px;"></div>
          </div>
          <p style="text-align:right;font-size:11px;color:#666;margin-top:4px;">${data.utilizationPct}% utilized</p>
        </div>
        <h3 style="font-size:14px;margin-bottom:8px;">Expenditure Details (${data.expenses.length})</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead><tr style="background:#f5f5f5;"><th style="text-align:left;padding:6px;border:1px solid #ddd;">#</th><th style="text-align:left;padding:6px;border:1px solid #ddd;">Date</th><th style="text-align:left;padding:6px;border:1px solid #ddd;">Description</th><th style="text-align:left;padding:6px;border:1px solid #ddd;">Vendor</th><th style="text-align:left;padding:6px;border:1px solid #ddd;">Head</th><th style="text-align:right;padding:6px;border:1px solid #ddd;">Amount</th></tr></thead>
          <tbody>${expRows}</tbody>
          <tfoot><tr style="font-weight:bold;"><td colspan="5" style="padding:6px;border:1px solid #ddd;text-align:right;">Total</td><td style="padding:6px;border:1px solid #ddd;text-align:right;font-family:monospace;">${fmt(data.utilized)}</td></tr></tfoot>
        </table>
        <p style="margin-top:24px;font-size:10px;color:#999;">Generated by Firmyn on ${today}</p>
      </body></html>
    `;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={exportCSV}><Download className="mr-1.5 h-3.5 w-3.5" /> CSV</Button>
      <Button variant="outline" size="sm" onClick={generatePDF}><FileText className="mr-1.5 h-3.5 w-3.5" /> PDF</Button>
    </div>
  );
}
