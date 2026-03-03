import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShieldCheck, CheckCircle2, AlertCircle, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface ConsentRecord {
  id: string;
  policy_type: string;
  accepted: boolean;
  accepted_at: string;
  ip_address: string | null;
  policy_versions: {
    version: string;
    title: string;
    content: string;
  } | null;
}

interface PolicyVersion {
  id: string;
  policy_type: string;
  version: string;
  title: string;
  content: string;
}

export default function ConsentHistory() {
  const { user } = useAuth();
  const { company } = useCompany();
  const { toast } = useToast();
  const [records, setRecords] = useState<ConsentRecord[]>([]);
  const [pendingPolicies, setPendingPolicies] = useState<PolicyVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewPolicy, setReviewPolicy] = useState<PolicyVersion | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!user) return;

    const [{ data: logs }, { data: currentPolicies }] = await Promise.all([
      supabase
        .from("consent_logs")
        .select("id, policy_type, accepted, accepted_at, ip_address, policy_versions(version, title, content)")
        .eq("user_id", user.id)
        .order("accepted_at", { ascending: false }),
      supabase
        .from("policy_versions")
        .select("id, policy_type, version, title, content")
        .eq("is_current", true),
    ]);

    const accepted = (logs ?? []) as ConsentRecord[];
    setRecords(accepted);

    // Find policies user hasn't accepted yet
    const acceptedPolicyIds = new Set(accepted.map((r) => (r.policy_versions?.version ?? "") + r.policy_type));
    const pending = (currentPolicies ?? []).filter(
      (p) => !acceptedPolicyIds.has(p.version + p.policy_type)
    ) as PolicyVersion[];
    setPendingPolicies(pending);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const acceptPolicy = async () => {
    if (!user || !reviewPolicy) return;
    setSubmitting(true);

    const { error } = await supabase.from("consent_logs").insert({
      user_id: user.id,
      company_id: company?.id ?? null,
      policy_version_id: reviewPolicy.id,
      policy_type: reviewPolicy.policy_type,
      accepted: true,
      user_agent: navigator.userAgent,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Policy accepted", description: `${reviewPolicy.title} has been recorded.` });
    }

    setSubmitting(false);
    setReviewPolicy(null);
    setAgreed(false);
    await loadData();
  };

  const policyLabel = (type: string) => {
    const map: Record<string, string> = {
      terms_of_use: "Terms of Use",
      privacy_policy: "Privacy Policy",
      data_retention: "Data Retention",
      data_sharing_consent: "Data Sharing Consent",
    };
    return map[type] || type;
  };

  return (
    <div>

      {/* Pending Policies */}
      {!loading && pendingPolicies.length > 0 && (
        <Card className="mb-6 border-warning/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-5 w-5 text-warning" />
              Action Required — {pendingPolicies.length} Policy{pendingPolicies.length > 1 ? " Agreements" : " Agreement"} Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Please review and accept the following policies to continue using all platform features.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {pendingPolicies.map((p) => (
                <Card key={p.id} className="border-dashed">
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{p.title}</p>
                        <p className="text-xs text-muted-foreground">Version {p.version}</p>
                      </div>
                    </div>
                    <Button size="sm" onClick={() => { setReviewPolicy(p); setAgreed(false); }}>
                      Review & Accept
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Accepted History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Your Consent Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!loading && records.length === 0 && pendingPolicies.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="No policies configured" description="Consent records will appear once policies are set up." />
          ) : !loading && records.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No policies accepted yet. Review the pending policies above to get started.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Policy</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Accepted At</TableHead>
                  <TableHead>IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{policyLabel(r.policy_type)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">v{r.policy_versions?.version || "?"}</Badge>
                    </TableCell>
                    <TableCell>
                      {r.accepted ? (
                        <Badge className="gap-1"><CheckCircle2 className="h-3 w-3" /> Accepted</Badge>
                      ) : (
                        <Badge variant="destructive">Declined</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(r.accepted_at), "dd MMM yyyy HH:mm:ss")}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {r.ip_address || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Review & Accept Dialog */}
      <Dialog open={!!reviewPolicy} onOpenChange={(open) => { if (!open) { setReviewPolicy(null); setAgreed(false); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{reviewPolicy?.title}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[50vh] border rounded-md p-4">
            <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
              {reviewPolicy?.content}
            </p>
          </ScrollArea>
          <div className="flex items-start gap-3 pt-2">
            <Checkbox
              id="consent-agree"
              checked={agreed}
              onCheckedChange={(v) => setAgreed(v === true)}
            />
            <label htmlFor="consent-agree" className="text-sm leading-snug cursor-pointer">
              I have read and agree to the <span className="font-medium">{reviewPolicy?.title}</span> (v{reviewPolicy?.version}).
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setReviewPolicy(null); setAgreed(false); }}>
              Cancel
            </Button>
            <Button onClick={acceptPolicy} disabled={!agreed || submitting}>
              {submitting ? "Saving…" : "Accept Policy"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
