import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ShieldCheck,
  UserX,
  FileEdit,
  Download,
  AlertTriangle,
  Mail,
  Phone,
  Clock,
} from "lucide-react";

const GRIEVANCE_OFFICER = {
  name: "Firmyn Data Protection Officer",
  email: "dpo@firmyn.com",
  phone: "+91-XXXXXXXXXX",
  responseTime: "72 hours",
};

type RequestType = "access" | "correction" | "erasure" | "portability";

const REQUEST_TYPES: { value: RequestType; label: string; icon: React.ElementType; description: string }[] = [
  { value: "access", label: "Data Access Request", icon: Download, description: "Get a copy of all personal data we hold about you (DPDPA Section 11)" },
  { value: "correction", label: "Data Correction", icon: FileEdit, description: "Request correction or completion of inaccurate personal data (DPDPA Section 12)" },
  { value: "erasure", label: "Data Erasure", icon: UserX, description: "Request deletion of your personal data, subject to legal retention requirements (DPDPA Section 13)" },
  { value: "portability", label: "Data Portability", icon: Download, description: "Receive your data in a structured, machine-readable format" },
];

export default function DPDPACompliancePanel() {
  const { user } = useAuth();
  const { company } = useCompany();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [requestType, setRequestType] = useState<RequestType>("access");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const submitRequest = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("activity_log").insert({
        company_id: company?.id ?? "00000000-0000-0000-0000-000000000001",
        user_id: user.id,
        entity_type: "dpdpa_request",
        action: requestType,
        entity_label: `${requestType} request by ${user.email}`,
        metadata: { details, request_type: requestType, user_email: user.email },
      });
      if (error) throw error;
      toast({
        title: "Request submitted",
        description: `Your ${requestType} request has been logged. We'll respond within ${GRIEVANCE_OFFICER.responseTime}.`,
      });
      setDialogOpen(false);
      setDetails("");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdrawConsent = async () => {
    if (!user || !company) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("activity_log").insert({
        company_id: company.id,
        user_id: user.id,
        entity_type: "consent_withdrawal",
        action: "withdraw_all",
        entity_label: `Consent withdrawal by ${user.email}`,
        metadata: { user_email: user.email, timestamp: new Date().toISOString() },
      });
      if (error) throw error;
      toast({
        title: "Consent withdrawal recorded",
        description: "Your request has been logged. Some features may become unavailable. We'll process this within 72 hours.",
      });
      setWithdrawOpen(false);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Data Principal Rights */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Your Data Rights (DPDPA 2023)
          </CardTitle>
          <CardDescription>
            Under India's Digital Personal Data Protection Act, 2023, you have the right to access, correct, and erase your personal data.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {REQUEST_TYPES.map((rt) => (
              <button
                key={rt.value}
                onClick={() => { setRequestType(rt.value); setDialogOpen(true); }}
                className="flex items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:bg-accent/5"
              >
                <rt.icon className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium">{rt.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{rt.description}</p>
                </div>
              </button>
            ))}
          </div>

          <Separator />

          {/* Consent Withdrawal */}
          <div className="flex items-center justify-between rounded-lg border border-destructive/20 bg-destructive/5 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
              <div>
                <p className="text-sm font-medium">Withdraw Consent</p>
                <p className="text-xs text-muted-foreground">
                  Revoke all data processing consents. This may limit platform functionality.
                </p>
              </div>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setWithdrawOpen(true)}>
              Withdraw
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Grievance Officer */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Grievance Officer (DPDPA Section 13)
          </CardTitle>
          <CardDescription>
            For any data protection concerns, contact our designated Grievance Officer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm font-medium">{GRIEVANCE_OFFICER.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="text-sm font-medium">{GRIEVANCE_OFFICER.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Response Time</p>
                <Badge variant="outline">{GRIEVANCE_OFFICER.responseTime}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Request Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{REQUEST_TYPES.find((r) => r.value === requestType)?.label}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Request Type</Label>
              <Select value={requestType} onValueChange={(v) => setRequestType(v as RequestType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REQUEST_TYPES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Additional Details (optional)</Label>
              <Textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Specify which data you'd like to access, correct, or delete…"
                rows={4}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              We will verify your identity and respond within {GRIEVANCE_OFFICER.responseTime} as per DPDPA requirements.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={submitRequest} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Withdraw Consent Confirmation */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Withdraw All Consents</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will revoke all data processing consents. You may lose access to certain features.
            Mandatory legal/compliance data will be retained per regulatory requirements.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleWithdrawConsent} disabled={submitting}>
              {submitting ? "Processing…" : "Confirm Withdrawal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
