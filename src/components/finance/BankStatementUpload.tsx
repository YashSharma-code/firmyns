import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { BankAccountDisplay } from "@/types/domain";
import { getErrorMessage } from "@/types/domain";

interface Props {
  bankAccounts: BankAccountDisplay[];
  onComplete: () => void;
}

interface ParsedRow {
  transaction_date: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function BankStatementUpload({ bankAccounts, onComplete }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [selectedBank, setSelectedBank] = useState("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(false);
  const [parseError, setParseError] = useState("");
  const [parsing, setParsing] = useState(false);

  const parseCSV = (text: string): ParsedRow[] => {
    const lines = text.trim().split("\n");
    if (lines.length < 2) return [];
    const header = lines[0].toLowerCase();
    const cols = header.split(",").map(c => c.trim().replace(/"/g, ""));

    const dateIdx = cols.findIndex(c =>
      c.includes("date") || c.includes("tdate") || c.includes("trans date") || c === "d"
    );
    const descIdx = cols.findIndex(c =>
      c.includes("desc") || c.includes("narration") || c.includes("particular") ||
      c.includes("remark") || c.includes("reference") || c.includes("memo") || c === "p" || c === "particulars"
    );
    const debitIdx = cols.findIndex(c =>
      c.includes("debit") || c.includes("withdrawal") || c.includes("withdraw") || c === "d" && cols[cols.indexOf(c)] !== cols[dateIdx]
    );
    const creditIdx = cols.findIndex(c =>
      c.includes("credit") || c.includes("deposit") || c.includes("deposited") || c === "c"
    );
    const balIdx = cols.findIndex(c =>
      c.includes("balance") || c.includes("closing") || c.includes("closing balance") || c === "b"
    );

    if (dateIdx === -1) return [];

    const parsed: ParsedRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(",").map(v => v.trim().replace(/"/g, ""));
      if (!vals[dateIdx]) continue;

      const rawDate = vals[dateIdx];
      let isoDate = rawDate;
      let dmyMatch = rawDate.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (dmyMatch) {
        isoDate = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[1].padStart(2, "0")}`;
      } else {
        dmyMatch = rawDate.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
        if (dmyMatch) {
          isoDate = `${dmyMatch[1]}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[3].padStart(2, "0")}`;
        }
      }

      parsed.push({
        transaction_date: isoDate,
        description: descIdx >= 0 ? vals[descIdx] || "" : "",
        debit: debitIdx >= 0 ? Math.abs(parseFloat(vals[debitIdx]?.replace(/[^0-9.-]/g, "") || "0")) : 0,
        credit: creditIdx >= 0 ? Math.abs(parseFloat(vals[creditIdx]?.replace(/[^0-9.-]/g, "") || "0")) : 0,
        balance: balIdx >= 0 ? parseFloat(vals[balIdx]?.replace(/[^0-9.-]/g, "") || "0") : 0,
      });
    }
    return parsed;
  };

  const parsePDF = async (file: File): Promise<ParsedRow[]> => {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const chunkSize = 8192;
    let binary = "";
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
      for (let j = 0; j < chunk.length; j++) {
        binary += String.fromCharCode(chunk[j]);
      }
    }
    const base64 = btoa(binary);

    const { data, error } = await supabase.functions.invoke("parse-bank-statement", {
      body: { fileBase64: base64, mimeType: file.type },
    });

    if (error) throw new Error(error.message || "Failed to parse PDF");
    if (data?.error) throw new Error(data.error);
    return data?.transactions || [];
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParseError("");
    setRows([]);
    setImported(false);

    const isPDF = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isExcel = file.name.toLowerCase().endsWith(".xlsx") || file.name.toLowerCase().endsWith(".xls") || file.type.includes("spreadsheet");

    if (isPDF || isExcel) {
      setParsing(true);
      try {
        const parsed = await parsePDF(file);
        if (parsed.length === 0) {
          setParseError("No transactions found in the PDF. Please ensure it's a valid bank statement.");
        } else {
          setRows(parsed);
        }
      } catch (err: unknown) {
        setParseError(getErrorMessage(err));
      } finally {
        setParsing(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        const parsed = parseCSV(text);
        if (parsed.length === 0) {
          setParseError("CSV format not recognized. Please ensure columns include: Date, Description, Debit/Withdrawal, Credit/Deposit, and Balance.");
        } else {
          setRows(parsed);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleImport = async () => {
    if (!company || !selectedBank || rows.length === 0) return;
    setImporting(true);

    const records = rows.map(r => ({
      company_id: company.id,
      bank_account_id: selectedBank,
      transaction_date: r.transaction_date,
      description: r.description,
      debit: r.debit,
      credit: r.credit,
      balance: r.balance,
      is_reconciled: false,
    }));

    const { error } = await supabase.from("bank_transactions").upsert(records, {
      onConflict: "bank_account_id,transaction_date,description,debit,credit,balance",
      ignoreDuplicates: true,
    });

    if (error) {
      toast({ title: "Import failed", description: error.message, variant: "destructive" });
      setImporting(false);
      return;
    }

    // Also create pending_transactions for confirmation flow
    const pendingRecords = rows.map(r => ({
      company_id: company.id,
      source: "bank_statement",
      transaction_date: r.transaction_date,
      amount: r.debit > 0 ? r.debit : r.credit,
      direction: r.debit > 0 ? "out" : "in",
      counterparty: r.description?.split("/")[0]?.trim() || r.description || "",
      reference: "",
      description: r.description,
      status: "pending",
    }));

    await supabase.from("pending_transactions").insert(pendingRecords);

    // Detect recurring patterns
    const counterpartyCounts: Record<string, { count: number; amounts: number[] }> = {};
    for (const r of rows) {
      const name = r.description?.split("/")[0]?.trim() || "Unknown";
      const amt = r.debit > 0 ? r.debit : r.credit;
      if (!counterpartyCounts[name]) counterpartyCounts[name] = { count: 0, amounts: [] };
      counterpartyCounts[name].count++;
      counterpartyCounts[name].amounts.push(amt);
    }

    for (const [name, info] of Object.entries(counterpartyCounts)) {
      if (info.count >= 3) {
        const avg = info.amounts.reduce((a, b) => a + b, 0) / info.amounts.length;
        const consistent = info.amounts.every(a => Math.abs(a - avg) / avg < 0.1);
        if (consistent) {
          let label = "subscription";
          if (avg > 10000) label = "salary";
          if (name.toLowerCase().includes("rent") || name.toLowerCase().includes("lease")) label = "rent";
          
          await supabase.from("pending_transactions")
            .update({ is_recurring: true, recurring_label: label })
            .eq("company_id", company.id)
            .eq("counterparty", name)
            .eq("status", "pending");
        }
      }
    }

    setImporting(false);
    toast({ title: `${rows.length} transactions imported`, description: "Review pending confirmations on the Today page." });
    setImported(true);
    onComplete();
  };

  const reset = () => {
    setRows([]);
    setSelectedBank("");
    setImported(false);
    setParseError("");
    setParsing(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Upload className="mr-1.5 h-4 w-4" /> Upload Statement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" /> Import Bank Statement
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label>Select Bank Account *</Label>
            <Select value={selectedBank} onValueChange={setSelectedBank}>
              <SelectTrigger><SelectValue placeholder="Choose bank account" /></SelectTrigger>
              <SelectContent>
                {bankAccounts.map(ba => (
                  <SelectItem key={ba.id} value={ba.id}>
                    {ba.account_name} {ba.bank_name ? `(${ba.bank_name})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Upload CSV, Excel, or PDF File *</Label>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.pdf,.xlsx,.xls"
              onChange={handleFile}
              disabled={parsing}
              className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer disabled:opacity-50"
            />
            <p className="text-xs text-muted-foreground">
              CSV, Excel (XLS/XLSX), or PDF bank statements are supported. Excel and PDF files are parsed using AI extraction.
            </p>
          </div>

          {parsing && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
              <Loader2 className="h-4 w-4 animate-spin" />
              Extracting transactions from PDF using AI…
            </div>
          )}

          {parseError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{parseError}</AlertDescription>
            </Alert>
          )}

          {rows.length > 0 && (
            <>
              <div className="flex items-center justify-between">
                <Badge variant="secondary">{rows.length} rows parsed</Badge>
                {imported && (
                  <Badge className="bg-chart-2/10 text-chart-2 border-chart-2/20">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Imported
                  </Badge>
                )}
              </div>

              <div className="border rounded-md overflow-auto max-h-[300px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Debit</TableHead>
                      <TableHead className="text-right">Credit</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.slice(0, 20).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-sm">{r.transaction_date}</TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">{r.description}</TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          {r.debit > 0 ? fmt(r.debit) : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          {r.credit > 0 ? fmt(r.credit) : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">{fmt(r.balance)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {rows.length > 20 && (
                  <p className="text-xs text-muted-foreground text-center py-2">
                    Showing 20 of {rows.length} rows
                  </p>
                )}
              </div>

              {!imported && (
                <Button onClick={handleImport} disabled={!selectedBank || importing} className="w-full">
                  {importing ? "Importing…" : `Import ${rows.length} Transactions`}
                </Button>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
