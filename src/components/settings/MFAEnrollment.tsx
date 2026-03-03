import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ShieldCheck, Smartphone, CheckCircle2, AlertTriangle } from "lucide-react";

export default function MFAEnrollment() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [factors, setFactors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [factorId, setFactorId] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadFactors = async () => {
    setLoading(true);
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (!error && data) {
      setFactors(data.totp ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) loadFactors();
  }, [user]);

  const startEnrollment = async () => {
    setEnrolling(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Authenticator App",
      });
      if (error) throw error;
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      setFactorId(data.id);
      setDialogOpen(true);
    } catch (err: any) {
      toast({ title: "Enrollment failed", description: err.message, variant: "destructive" });
    } finally {
      setEnrolling(false);
    }
  };

  const verifyAndActivate = async () => {
    if (verifyCode.length !== 6) return;
    setVerifying(true);
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;

      const verify = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code: verifyCode,
      });
      if (verify.error) throw verify.error;

      toast({ title: "MFA enabled", description: "Two-factor authentication is now active on your account." });
      setDialogOpen(false);
      setVerifyCode("");
      setQrCode("");
      setSecret("");
      loadFactors();
    } catch (err: any) {
      toast({ title: "Verification failed", description: err.message, variant: "destructive" });
    } finally {
      setVerifying(false);
    }
  };

  const unenroll = async (id: string) => {
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "MFA disabled", description: "Two-factor authentication has been removed." });
      loadFactors();
    }
  };

  const activeFactors = factors.filter((f) => f.status === "verified");
  const isEnabled = activeFactors.length > 0;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Two-Factor Authentication (2FA)
          </CardTitle>
          <CardDescription>
            Add an extra layer of security using a TOTP authenticator app (Google Authenticator, Authy, etc.)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Authenticator App</p>
                <p className="text-xs text-muted-foreground">
                  {isEnabled
                    ? "Your account is protected with 2FA"
                    : "Not configured — your account uses password-only authentication"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isEnabled ? (
                <>
                  <Badge variant="default" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => unenroll(activeFactors[0].id)}
                  >
                    Disable
                  </Button>
                </>
              ) : (
                <Button size="sm" onClick={startEnrollment} disabled={enrolling || loading}>
                  {enrolling ? "Setting up…" : "Enable 2FA"}
                </Button>
              )}
            </div>
          </div>

          {!isEnabled && (
            <div className="flex items-start gap-3 rounded-lg border border-warning/20 bg-warning/5 p-3">
              <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">
                We strongly recommend enabling 2FA for all admin and founder accounts to protect sensitive financial and compliance data.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enrollment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set Up Authenticator</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Scan the QR code below with your authenticator app, then enter the 6-digit code to verify.
            </p>

            {qrCode && (
              <div className="flex justify-center">
                <img
                  src={qrCode}
                  alt="MFA QR Code"
                  className="rounded-lg border border-border"
                  width={200}
                  height={200}
                />
              </div>
            )}

            {secret && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Manual entry key</Label>
                <code className="block rounded bg-muted px-3 py-2 text-xs font-mono break-all select-all">
                  {secret}
                </code>
              </div>
            )}

            <div className="space-y-2">
              <Label>Verification Code</Label>
              <Input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                className="text-center text-lg tracking-widest font-mono"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={verifyAndActivate}
              disabled={verifyCode.length !== 6 || verifying}
            >
              {verifying ? "Verifying…" : "Activate 2FA"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
