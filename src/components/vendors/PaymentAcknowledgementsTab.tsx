import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import EmptyState from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileCheck, Copy, Upload, ExternalLink, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generatePaymentAckPDF } from "@/lib/pdf-generator-ack";
import type { PaymentAcknowledgement, VendorLookup } from "@/types/domain";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const statusVariant = (s: string): "default" | "secondary" | "outline" => {
  switch (s) {
    case "confirmed": return "default";
    case "awaiting_confirmation": return "secondary";
    default: return "outline";
  }
};

const statusLabel = (s: string) => {
  switch (s) {
    case "confirmed": return "Vendor Confirmed";
    case "awaiting_confirmation": return "Awaiting Confirmation";
    default: return "Payment Recorded";
  }
};

export default function PaymentAcknowledgementsTab() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [acks, setAcks] = useState<PaymentAcknowledgement[]>([]);
  const [vendors, setVendors] = useState<Record<string, VendorLookup>>({});
  const [uploadOpen, setUploadOpen] = useState<string | null>(null);

  const fetchAll = async () => {
    if (!company) return;
    const [{ data: ackData }, { data: vendorData }] = await Promise.all([
      supabase.from("payment_acknowledgements").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("contacts").select("id, name, gstin").eq("company_id", company.id).eq("type", "vendor"),
    ]);
    setAcks((ackData ?? []) as unknown as PaymentAcknowledgement[]);
    const vMap: Record<string, VendorLookup> = {};
    (vendorData ?? []).forEach((v) => { vMap[v.id] = v as VendorLookup; });
    setVendors(vMap);
  };

  useEffect(() => { fetchAll(); }, [company]);
  useRefetchOnFocus(fetchAll);

  const sendForConfirmation = async (ack: PaymentAcknowledgement) => {
    const token = crypto.randomUUID();
    const deadline = new Date(Date.now() + (ack.alert_days || 14) * 86400000).toISOString().split("T")[0];
    await supabase.from("payment_acknowledgements").update({
      status: "awaiting_confirmation",
      confirmation_token: token,
      confirmation_deadline: deadline,
    }).eq("id", ack.id);

    const confirmUrl = `${window.location.origin}/confirm-payment?token=${token}`;
    await navigator.clipboard.writeText(confirmUrl);
    toast({ title: "Confirmation link copied!", description: "Share this link with the vendor via email or WhatsApp." });
    fetchAll();
  };

  const markConfirmed = async (ackId: string) => {
    await supabase.from("payment_acknowledgements").update({
      status: "confirmed",
      confirmed_at: new Date().toISOString(),
      confirmed_by_name: "Manual confirmation",
    }).eq("id", ackId);
    toast({ title: "Marked as confirmed" });
    setUploadOpen(null);
    fetchAll();
  };

  const handlePrintPDF = (ack: PaymentAcknowledgement) => {
    const vendor = vendors[ack.vendor_id];
    generatePaymentAckPDF({
      companyName: company?.name || "",
      companyAddress: company?.address || "",
      vendorName: vendor?.name || "—",
      vendorGstin: vendor?.gstin || "",
      invoiceNumber: ack.invoice_number || "",
      invoiceDate: ack.invoice_date || "",
      poReference: ack.po_reference || "",
      paymentAmount: Number(ack.payment_amount),
      paymentDate: ack.payment_date,
      paymentMode: ack.payment_mode || "",
      bankReference: ack.bank_reference || "",
      projectName: "",
      grantName: "",
      trancheName: "",
      status: ack.status,
    });
  };

  const overdueCount = acks.filter(a => a.status === "awaiting_confirmation" && a.confirmation_deadline && a.confirmation_deadline < new Date().toISOString().split("T")[0]).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Generate receipts from the <strong>Expenses</strong> tab using the receipt icon (🧾) on any paid expense with a vendor. Acknowledgements sent for vendor sign-off appear here.
      </p>

      {overdueCount > 0 && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive flex items-center gap-2">
          <FileCheck className="h-4 w-4" />
          {overdueCount} acknowledgement(s) overdue — vendor has not confirmed within the deadline.
        </div>
      )}

      {acks.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No acknowledgements yet"
          description="Go to the Expenses tab and click the receipt icon on any paid expense to generate a payment receipt PDF."
        />
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Payment Date</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {acks.map(ack => {
                const vendor = vendors[ack.vendor_id];
                const isOverdue = ack.status === "awaiting_confirmation" && ack.confirmation_deadline && ack.confirmation_deadline < new Date().toISOString().split("T")[0];
                return (
                  <TableRow key={ack.id} className={isOverdue ? "bg-destructive/5" : ""}>
                    <TableCell className="font-medium">{vendor?.name || "—"}</TableCell>
                    <TableCell className="text-sm">{ack.invoice_number || "—"}</TableCell>
                    <TableCell className="text-right font-mono">{fmt(Number(ack.payment_amount))}</TableCell>
                    <TableCell className="text-sm">{ack.payment_date}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{ack.payment_mode || "—"}</Badge></TableCell>
                    <TableCell><Badge variant={statusVariant(ack.status)} className="text-xs">{statusLabel(ack.status)}</Badge></TableCell>
                    <TableCell className="text-sm">{ack.confirmation_deadline || "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center gap-1 justify-end">
                        <Button size="sm" variant="ghost" onClick={() => handlePrintPDF(ack)} title="Print Certificate">
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {ack.status === "recorded" && (
                          <Button size="sm" variant="outline" onClick={() => sendForConfirmation(ack)} title="Send for confirmation">
                            <ExternalLink className="h-3.5 w-3.5 mr-1" /> Send
                          </Button>
                        )}
                        {ack.status === "awaiting_confirmation" && (
                          <>
                            <Button size="sm" variant="ghost" onClick={async () => {
                              const url = `${window.location.origin}/confirm-payment?token=${ack.confirmation_token}`;
                              await navigator.clipboard.writeText(url);
                              toast({ title: "Link copied" });
                            }} title="Copy link">
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setUploadOpen(ack.id)} title="Upload signed receipt">
                              <Upload className="h-3.5 w-3.5 mr-1" /> Confirm
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={!!uploadOpen} onOpenChange={() => setUploadOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm Vendor Receipt</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">You can mark this payment as confirmed if the vendor has provided a signed/stamped receipt (uploaded separately via Documents module).</p>
          <Button onClick={() => uploadOpen && markConfirmed(uploadOpen)} className="w-full mt-2">
            Mark as Vendor Confirmed
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
