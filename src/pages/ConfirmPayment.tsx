import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertTriangle, FileCheck } from "lucide-react";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function ConfirmPayment() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [ack, setAck] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    if (!token) { setLoading(false); setError("No confirmation token provided."); return; }
    supabase.functions.invoke("confirm-payment", {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      body: null,
    }).then(() => {
      // Edge function GET needs query params; use fetch directly
      fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/confirm-payment?token=${token}`)
        .then(r => r.json())
        .then(data => {
          if (data.error) setError(data.error);
          else setAck(data.acknowledgement);
          setLoading(false);
        }).catch(() => { setError("Failed to load details."); setLoading(false); });
    }).catch(() => { setError("Failed to load."); setLoading(false); });
  }, [token]);

  const handleConfirm = async () => {
    if (!token) return;
    setConfirming(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/confirm-payment?token=${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmed_by_name: name || "Vendor" }),
      });
      const data = await res.json();
      if (data.success) setConfirmed(true);
      else setError(data.error || "Failed to confirm.");
    } catch {
      setError("Network error.");
    }
    setConfirming(false);
  };

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="text-muted-foreground">Loading…</p>
    </div>
  );

  if (confirmed) return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full">
        <CardContent className="py-12 text-center">
          <CheckCircle2 className="h-16 w-16 text-chart-2 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground">Payment Confirmed</h2>
          <p className="text-sm text-muted-foreground mt-2">Thank you for confirming receipt of the payment. This window can be closed.</p>
        </CardContent>
      </Card>
    </div>
  );

  if (error) return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full">
        <CardContent className="py-12 text-center">
          <AlertTriangle className="h-16 w-16 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground">Error</h2>
          <p className="text-sm text-muted-foreground mt-2">{error}</p>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="max-w-lg w-full">
        <CardHeader className="text-center">
          <FileCheck className="h-10 w-10 text-primary mx-auto mb-2" />
          <CardTitle>Payment Acknowledgement</CardTitle>
          <p className="text-sm text-muted-foreground">Please review the payment details and confirm receipt</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {ack && (
            <div className="rounded-lg border p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Company</span><span className="font-medium">{ack.companies?.name || "—"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-mono font-bold text-lg">{fmt(Number(ack.payment_amount))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Payment Date</span><span>{ack.payment_date}</span></div>
              {ack.payment_mode && <div className="flex justify-between"><span className="text-muted-foreground">Mode</span><Badge variant="outline">{ack.payment_mode}</Badge></div>}
              {ack.bank_reference && <div className="flex justify-between"><span className="text-muted-foreground">Bank Ref / UTR</span><span className="font-mono text-xs">{ack.bank_reference}</span></div>}
              {ack.invoice_number && <div className="flex justify-between"><span className="text-muted-foreground">Invoice</span><span>{ack.invoice_number}</span></div>}
            </div>
          )}

          <div className="space-y-2">
            <Label>Your Name (optional)</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Authorized signatory name" />
          </div>

          <Button onClick={handleConfirm} disabled={confirming} className="w-full" size="lg">
            {confirming ? "Confirming…" : "I Confirm Receipt of This Payment"}
          </Button>

          <p className="text-[10px] text-muted-foreground text-center">
            By confirming, you acknowledge that the above payment has been received by your organization.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
