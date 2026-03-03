import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { untypedFrom } from "@/lib/supabase-untyped";
import { useCompany } from "@/lib/company-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Camera, Loader2, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";

interface Props {
  onComplete: () => void;
}

export default function ScreenshotImport({ onComplete }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ amount: number; direction: string; counterparty?: string; transaction_date?: string; reference?: string; source?: string; description?: string; raw_text?: string } | null>(null);
  const [error, setError] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !company) return;

    setProcessing(true);
    setError("");
    setResult(null);

    try {
      // Convert to base64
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

      const { data, error: fnError } = await supabase.functions.invoke("parse-screenshot-transaction", {
        body: { fileBase64: base64, mimeType: file.type, companyId: company.id },
      });

      if (fnError) throw new Error(fnError.message);
      if (data?.error) throw new Error(data.error);

      if (data?.transaction) {
        // Insert as pending transaction
        await untypedFrom("pending_transactions").insert({
          company_id: company.id,
          source: data.transaction.source || "upi_screenshot",
          transaction_date: data.transaction.transaction_date,
          amount: Math.abs(data.transaction.amount),
          direction: data.transaction.direction || "out",
          counterparty: data.transaction.counterparty || "",
          reference: data.transaction.reference || "",
          description: data.transaction.description || "",
          raw_text: data.transaction.raw_text || "",
          status: "pending",
        });

        setResult(data.transaction);
        toast({ title: "Transaction detected", description: "Added to pending confirmations." });
        onComplete();
      } else {
        setError("Could not detect a transaction in this image. Try a clearer screenshot.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to process screenshot");
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Camera className="mr-1.5 h-4 w-4" /> Import Screenshot
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Import UPI / SMS Screenshot
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <p className="text-sm text-muted-foreground">
            Upload a screenshot of a UPI payment confirmation or SMS transaction alert. AI will extract the transaction details.
          </p>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            disabled={processing}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer disabled:opacity-50"
          />

          {processing && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
              <Loader2 className="h-4 w-4 animate-spin" />
              Extracting transaction from screenshot…
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && (
            <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-chart-2" />
                <span className="text-sm font-medium text-foreground">Transaction Detected</span>
              </div>
              <div className="text-sm space-y-1">
                <p><span className="text-muted-foreground">Amount:</span> ₹{Math.abs(result.amount).toLocaleString("en-IN")}</p>
                <p><span className="text-muted-foreground">Type:</span> <Badge variant={result.direction === "out" ? "destructive" : "default"}>{result.direction === "out" ? "Money Out" : "Money In"}</Badge></p>
                {result.counterparty && <p><span className="text-muted-foreground">Party:</span> {result.counterparty}</p>}
                {result.transaction_date && <p><span className="text-muted-foreground">Date:</span> {result.transaction_date}</p>}
                {result.reference && <p><span className="text-muted-foreground">Ref:</span> {result.reference}</p>}
              </div>
              <p className="text-xs text-muted-foreground mt-2">Added to pending confirmations on the Today page.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
