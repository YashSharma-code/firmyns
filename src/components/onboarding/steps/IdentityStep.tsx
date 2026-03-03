import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Building2, Loader2, Check, AlertCircle, Search } from "lucide-react";

interface CompanyData {
  cin?: string;
  pan?: string;
  legal_name?: string;
  entity_type?: string;
  state?: string;
  incorporation_date?: string;
  incorporation_year?: string;
  authorized_capital?: number;
  status?: string;
  verified?: boolean;
  source?: string;
}

interface IdentityStepProps {
  companyData: CompanyData;
  setCompanyData: (data: CompanyData) => void;
  onContinue: () => void;
}

export default function IdentityStep({ companyData, setCompanyData, onContinue }: IdentityStepProps) {
  const { toast } = useToast();
  const [cin, setCin] = useState(companyData.cin || "");
  const [pan, setPan] = useState(companyData.pan || "");
  const [mode, setMode] = useState<"cin" | "pan" | "none">("cin");
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(!!companyData.verified);
  const [manualName, setManualName] = useState("");

  const handleVerify = async () => {
    const identifier = mode === "cin" ? cin.trim().toUpperCase() : pan.trim().toUpperCase();
    if (!identifier) return;
    setLoading(true);
    try {
      const body = mode === "cin" ? { cin: identifier } : { pan: identifier };
      const { data, error } = await supabase.functions.invoke("verify-cin", { body });
      if (error) throw error;
      if (data?.data) {
        setCompanyData(data.data);
        setFetched(true);
        if (data.data.legal_name) {
          toast({ title: "Company found!", description: data.data.legal_name });
        }
      }
    } catch (err: any) {
      toast({ title: "Verification failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    const finalData = { ...companyData };
    if (mode === "none" || !companyData.legal_name) {
      finalData.legal_name = manualName || "My Company";
      finalData.verified = false;
      finalData.source = "manual";
    }
    setCompanyData(finalData);
    onContinue();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Tell us about your company</h2>
        <p className="text-sm text-muted-foreground mt-1">Enter your CIN and we'll fetch your company details automatically.</p>
      </div>

      {/* Mode selector */}
      <div className="flex gap-2">
        {(["cin", "pan", "none"] as const).map(m => (
          <button
            key={m}
            onClick={() => { setMode(m); setFetched(false); }}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              mode === m ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
            }`}
          >
            {m === "cin" ? "CIN" : m === "pan" ? "PAN (fallback)" : "No CIN/PAN"}
          </button>
        ))}
      </div>

      {/* CIN / PAN input */}
      {mode !== "none" && (
        <div className="space-y-2">
          <Label className="text-sm">{mode === "cin" ? "Corporate Identity Number" : "PAN Number"}</Label>
          <div className="flex gap-2">
            <Input
              value={mode === "cin" ? cin : pan}
              onChange={e => mode === "cin" ? setCin(e.target.value.toUpperCase()) : setPan(e.target.value.toUpperCase())}
              placeholder={mode === "cin" ? "U12345MH2020PTC123456" : "ABCDE1234F"}
              className="font-mono text-sm tracking-wider"
              maxLength={mode === "cin" ? 21 : 10}
            />
            <Button onClick={handleVerify} disabled={loading || (mode === "cin" ? cin.length < 21 : pan.length < 10)}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>
          {mode === "cin" && <p className="text-xs text-muted-foreground">21-character CIN from your Certificate of Incorporation</p>}
        </div>
      )}

      {/* Manual entry */}
      {mode === "none" && (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label className="text-sm">Company / Business Name *</Label>
            <Input value={manualName} onChange={e => setManualName(e.target.value)} placeholder="Acme Technologies LLP" />
          </div>
          <div className="flex items-center gap-2 rounded-md bg-warning/10 px-3 py-2">
            <AlertCircle className="h-4 w-4 text-warning shrink-0" />
            <p className="text-xs text-muted-foreground">Your profile will be flagged as "Unverified" until a CIN or PAN is added later.</p>
          </div>
        </div>
      )}

      {/* Preview card */}
      {fetched && companyData.source !== "manual" && (
        <Card className="border-primary/20 bg-primary/5 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <p className="font-medium text-foreground">{companyData.legal_name || "Company name not found"}</p>
                {companyData.verified && <Badge variant="default" className="text-[10px] py-0">Verified</Badge>}
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {companyData.entity_type && (
                  <span>Type: <strong className="text-foreground">{companyData.entity_type}</strong></span>
                )}
                {companyData.state && (
                  <span>State: <strong className="text-foreground">{companyData.state}</strong></span>
                )}
                {companyData.incorporation_year && (
                  <span>Incorporated: <strong className="text-foreground">{companyData.incorporation_year}</strong></span>
                )}
                {companyData.status && (
                  <span>Status: <strong className="text-foreground">{companyData.status}</strong></span>
                )}
              </div>
              {!companyData.legal_name && (
                <div className="mt-2 space-y-1">
                  <Label className="text-xs">Enter company name manually</Label>
                  <Input
                    value={manualName}
                    onChange={e => setManualName(e.target.value)}
                    placeholder="Your company name"
                    className="h-8 text-sm"
                  />
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      <Button
        onClick={handleConfirm}
        disabled={mode !== "none" && !fetched && !manualName}
        className="w-full"
        size="lg"
      >
        <Check className="h-4 w-4 mr-2" />
        {fetched ? "Confirm & Continue" : "Continue"}
      </Button>
    </div>
  );
}
