import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { QrCode, Copy, ExternalLink, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UPIPaymentLinkProps {
  invoiceNumber: string | null;
  amount: number;
  customerName: string;
  companyName: string;
  companyUpiId?: string;
}

export default function UPIPaymentLink({ invoiceNumber, amount, customerName, companyName, companyUpiId }: UPIPaymentLinkProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const upiId = companyUpiId || "";
  const payeeName = encodeURIComponent(companyName);
  const transactionNote = encodeURIComponent(`Payment for ${invoiceNumber || "Invoice"}`);
  const amountStr = amount.toFixed(2);

  // UPI deep link format: upi://pay?pa=UPI_ID&pn=PAYEE_NAME&am=AMOUNT&tn=NOTE&cu=INR
  const upiLink = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${payeeName}&am=${amountStr}&tn=${transactionNote}&cu=INR`
    : null;

  const handleCopy = async () => {
    if (!upiLink) return;
    await navigator.clipboard.writeText(upiLink);
    setCopied(true);
    toast({ title: "UPI link copied" });
    setTimeout(() => setCopied(false), 2000);
  };

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 text-xs gap-1"
        onClick={() => setOpen(true)}
      >
        <QrCode className="h-3 w-3" /> UPI
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" /> UPI Payment Link
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="rounded-lg border p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Invoice</span>
                <span className="font-mono font-medium">{invoiceNumber || "—"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Customer</span>
                <span className="font-medium">{customerName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-mono font-semibold text-primary">{fmt(amount)}</span>
              </div>
            </div>

            {!upiId ? (
              <div className="rounded-lg border border-dashed border-muted-foreground/30 p-4 text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  No UPI ID configured. Go to <span className="font-medium">Settings → Company</span> to add your UPI VPA (e.g., company@upi).
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-lg bg-muted/50 p-3 space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">UPI VPA</p>
                  <p className="font-mono text-sm">{upiId}</p>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 gap-1.5"
                    onClick={handleCopy}
                  >
                    {copied ? <CheckCircle2 className="h-4 w-4 text-chart-2" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied!" : "Copy Link"}
                  </Button>
                  {upiLink && (
                    <Button
                      className="flex-1 gap-1.5"
                      onClick={() => window.open(upiLink, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4" /> Open in UPI App
                    </Button>
                  )}
                </div>

                <p className="text-[10px] text-muted-foreground text-center">
                  Share this link with your customer. Works with Google Pay, PhonePe, Paytm, and all UPI apps.
                </p>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
