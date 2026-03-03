import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ArrowLeft, IndianRupee, Clock, Building2, CheckCircle2, XCircle, Upload, FileText, AlertTriangle, Bookmark, Download, Star, BarChart3, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const fmt = (n: number) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

const burdenInfo = (score: number) => {
  const labels = [
    "",
    "Minimal — Annual summary report only",
    "Low — Quarterly progress reports",
    "Medium — Monthly reports + utilization certificates",
    "High — Monthly reports, audited UC, field visits",
    "Intensive — Monthly reports, external audit, quarterly reviews, field inspections",
  ];
  return labels[score] || labels[3];
};

export default function GrantDetail() {
  const { schemeId } = useParams<{ schemeId: string }>();
  const navigate = useNavigate();
  const { company } = useCompany();
  const { toast } = useToast();
  const [scheme, setScheme] = useState<any>(null);
  const [match, setMatch] = useState<any>(null);
  const [gaps, setGaps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!schemeId) return;
    const { data: schemeData } = await supabase
      .from("grant_schemes")
      .select("*")
      .eq("id", schemeId)
      .single();
    setScheme(schemeData);

    if (company) {
      const { data: matchData } = await supabase
        .from("company_grant_matches")
        .select("*")
        .eq("company_id", company.id)
        .eq("grant_scheme_id", schemeId)
        .maybeSingle();
      setMatch(matchData);
      setGaps(Array.isArray(matchData?.eligibility_gaps) ? matchData.eligibility_gaps : []);
    }
    setLoading(false);
  }, [schemeId, company]);

  useEffect(() => { load(); }, [load]);

  const saveGrant = async () => {
    if (!match) return;
    await supabase.from("company_grant_matches").update({ status: "saved", saved_at: new Date().toISOString() }).eq("id", match.id);
    toast({ title: "Grant saved to your list" });
    load();
  };

  const generateActionCards = async () => {
    if (!company || !schemeId) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/grant-match`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ company_id: company.id, scheme_id: schemeId, action: "gaps" }),
      });
      const { gaps: freshGaps } = await res.json();
      setGaps(freshGaps || []);

      // Update match with fresh gaps
      if (match) {
        await supabase.from("company_grant_matches").update({ eligibility_gaps: freshGaps }).eq("id", match.id);
      }
      toast({ title: "Eligibility gaps refreshed" });
    } catch {
      toast({ title: "Error refreshing gaps", variant: "destructive" });
    }
  };

  if (loading) return <div className="flex items-center justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (!scheme) return <div className="text-center py-16 text-muted-foreground">Scheme not found</div>;

  const fitScore = match?.fit_score || 0;
  const fitColor = fitScore >= 70 ? "text-[hsl(var(--success))]" : fitScore >= 40 ? "text-[hsl(var(--warning))]" : "text-destructive";
  const breakdown = match?.scoring_breakdown || {};
  const reasons = match?.match_reasons || [];
  const burden = scheme.reporting_intensity_score;

  // Eligibility checks
  const eligChecks = [
    { label: "DPIIT Recognition", required: scheme.required_registrations?.includes("dpiit"), passed: !scheme.required_registrations?.includes("dpiit") || !gaps.some((g: any) => g.title?.includes("DPIIT")) },
    { label: "MSME Udyam", required: scheme.required_registrations?.includes("msme_udyam"), passed: !scheme.required_registrations?.includes("msme_udyam") || !gaps.some((g: any) => g.title?.includes("Udyam")) },
    { label: "NGO Darpan", required: scheme.required_registrations?.includes("ngo_darpan"), passed: !scheme.required_registrations?.includes("ngo_darpan") || !gaps.some((g: any) => g.title?.includes("Darpan")) },
    { label: "GST Registration", required: scheme.required_registrations?.includes("gst"), passed: !scheme.required_registrations?.includes("gst") || !gaps.some((g: any) => g.title?.includes("GST")) },
  ].filter(c => c.required);

  return (
    <div className="animate-fade-in">
      <div className="mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
      </div>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">{scheme.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">{scheme.issuer}</p>
        </div>
        <div className="flex items-center gap-3">
          {match && (
            <div className={`text-center px-4 py-2 rounded-lg border ${fitScore >= 70 ? "bg-[hsl(var(--success))]/10 border-[hsl(var(--success))]/20" : fitScore >= 40 ? "bg-[hsl(var(--warning))]/10 border-[hsl(var(--warning))]/20" : "bg-destructive/10 border-destructive/20"}`}>
              <span className={`text-2xl font-bold ${fitColor}`}>{fitScore}</span>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Fit Score</p>
            </div>
          )}
          {match?.status !== "saved" && match && (
            <Button variant="outline" size="sm" onClick={saveGrant}>
              <Bookmark className="h-4 w-4 mr-1" /> Save
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="summary" className="space-y-4">
        <TabsList>
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="eligibility">Eligibility</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="reporting">Reporting</TabsTrigger>
          <TabsTrigger value="actions">Action Cards</TabsTrigger>
        </TabsList>

        {/* A) Summary */}
        <TabsContent value="summary" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><IndianRupee className="h-3.5 w-3.5" /> Max Funding</div>
                <p className="text-lg font-bold">{scheme.max_ticket_size > 0 ? fmt(scheme.max_ticket_size) : "Varies"}</p>
                <p className="text-xs text-muted-foreground capitalize">{scheme.funding_type?.replace(/_/g, " ")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Clock className="h-3.5 w-3.5" /> Deadline</div>
                <p className="text-lg font-bold capitalize">{scheme.deadline_type}</p>
                {scheme.deadline_date && <p className="text-xs text-muted-foreground">{scheme.deadline_date}</p>}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Building2 className="h-3.5 w-3.5" /> Scope</div>
                <p className="text-lg font-bold capitalize">{scheme.central_or_state}</p>
                {scheme.states?.length > 0 && <p className="text-xs text-muted-foreground capitalize">{scheme.states.join(", ").replace(/_/g, " ")}</p>}
              </CardContent>
            </Card>
          </div>

          {scheme.description && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">About this Scheme</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground">{scheme.description}</p></CardContent>
            </Card>
          )}

          {scheme.eligibility_summary && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Eligibility at a Glance</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground">{scheme.eligibility_summary}</p></CardContent>
            </Card>
          )}

          {reasons.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><Star className="h-4 w-4 text-[hsl(var(--warning))]" /> Why Matched</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-1">
                  {reasons.map((r: string, i: number) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))] mt-0.5 shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Scoring breakdown */}
          {Object.keys(breakdown).length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><BarChart3 className="h-4 w-4" /> Score Breakdown</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(breakdown).map(([key, value]: [string, any]) => (
                  <div key={key}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="capitalize">{key.replace(/_/g, " ")}</span>
                      <span className="font-medium">{value}/{key === "sector_fit" || key === "impact_alignment" ? 25 : key === "stage_fit" || key === "doc_readiness" ? 20 : 15}</span>
                    </div>
                    <Progress value={(value / (key === "sector_fit" || key === "impact_alignment" ? 25 : key === "stage_fit" || key === "doc_readiness" ? 20 : 15)) * 100} className="h-1.5" />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {scheme.cofunding_required && (
            <Card className="border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5">
              <CardContent className="p-4 flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 text-[hsl(var(--warning))] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium">Co-funding Required</p>
                  <p className="text-xs text-muted-foreground">Matching ratio: {scheme.matching_ratio || "Varies"}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* B) Eligibility */}
        <TabsContent value="eligibility" className="space-y-4">
          {eligChecks.length > 0 ? (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Registration Requirements</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {eligChecks.map((c, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                    {c.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive" />
                    )}
                    <span className="text-sm">{c.label}</span>
                    <Badge variant={c.passed ? "default" : "destructive"} className="ml-auto text-[10px]">
                      {c.passed ? "Passed" : "Missing"}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No specific registration requirements for this scheme.
              </CardContent>
            </Card>
          )}

          {scheme.legal_types?.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Eligible Entity Types</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {scheme.legal_types.map((t: string) => (
                  <Badge key={t} variant="outline" className="capitalize text-xs">{t.replace(/_/g, " ")}</Badge>
                ))}
              </CardContent>
            </Card>
          )}

          {scheme.sector_tags?.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Target Sectors</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {scheme.sector_tags.map((t: string) => (
                  <Badge key={t} variant="secondary" className="capitalize text-xs">{t.replace(/_/g, " ")}</Badge>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* C) Documents */}
        <TabsContent value="documents" className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Required Documents Checklist</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(scheme.required_documents || []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No specific documents listed.</p>
              ) : (
                scheme.required_documents.map((doc: string) => {
                  const hasGap = gaps.some((g: any) => g.type === "document" && g.title?.toLowerCase().includes(doc.replace(/_/g, " ")));
                  return (
                    <div key={doc} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                      {hasGap ? <Upload className="h-4 w-4 text-[hsl(var(--warning))]" /> : <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />}
                      <span className="text-sm capitalize flex-1">{doc.replace(/_/g, " ")}</span>
                      {hasGap && (
                        <Button variant="outline" size="sm" className="text-xs" onClick={() => navigate("/documents")}>
                          <Upload className="h-3 w-3 mr-1" /> Upload
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Button className="w-full" variant="outline" disabled>
            <Download className="h-4 w-4 mr-1.5" /> Generate Apply Pack (Coming Soon)
          </Button>
        </TabsContent>

        {/* D) Reporting Burden */}
        <TabsContent value="reporting" className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Reporting Intensity</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className={`w-8 h-8 rounded-md flex items-center justify-center text-sm font-bold ${i <= burden ? (burden <= 2 ? "bg-[hsl(var(--success))]/20 text-[hsl(var(--success))]" : burden <= 3 ? "bg-[hsl(var(--warning))]/20 text-[hsl(var(--warning))]" : "bg-destructive/20 text-destructive") : "bg-muted text-muted-foreground"}`}>
                      {i}
                    </div>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground flex-1">{burdenInfo(burden)}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* E) Action Cards */}
        <TabsContent value="actions" className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">{gaps.length} action item{gaps.length !== 1 ? "s" : ""} to improve eligibility</p>
            <Button variant="outline" size="sm" onClick={generateActionCards}>
              <Zap className="h-3.5 w-3.5 mr-1" /> Refresh Gaps
            </Button>
          </div>

          {gaps.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <CheckCircle2 className="h-8 w-8 text-[hsl(var(--success))] mx-auto mb-2" />
                <p className="text-sm font-medium">All eligibility requirements met!</p>
                <p className="text-xs text-muted-foreground mt-1">You're ready to apply for this grant.</p>
              </CardContent>
            </Card>
          ) : (
            gaps.map((gap: any, i: number) => (
              <Card key={i} className={`border-l-4 ${gap.priority === "high" ? "border-l-destructive" : "border-l-[hsl(var(--warning))]"}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={gap.priority === "high" ? "destructive" : "secondary"} className="text-[10px]">{gap.priority}</Badge>
                        <Badge variant="outline" className="text-[10px] capitalize">{gap.type}</Badge>
                      </div>
                      <h4 className="text-sm font-medium">{gap.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1">{gap.description}</p>
                      {gap.time_estimate && (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> Est. {gap.time_estimate}
                        </p>
                      )}
                    </div>
                    <Button variant="outline" size="sm" className="text-xs shrink-0" onClick={() => {
                      if (gap.type === "document") navigate("/documents");
                      else if (gap.type === "registration") navigate("/settings");
                    }}>
                      {gap.action_label || "Take Action"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
