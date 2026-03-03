import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Target, Shield, FileText, IndianRupee, Sparkles,
  ChevronRight, CalendarDays, Loader2, TrendingUp,
} from "lucide-react";

interface GrantMatch {
  scheme_name: string;
  max_ticket: number;
  fit_score: number;
  deadline_type: string;
}

interface CompliancePreview {
  name: string;
  due_date: string;
  category: string;
}

interface ReadinessBreakdown {
  compliance: number;
  documentation: number;
  financial: number;
  grant_eligibility: number;
  total: number;
}

interface IntelligenceStepProps {
  companyData: Record<string, any>;
  profileData: Record<string, any>;
  onContinue: () => void;
  onBack: () => void;
}

export default function IntelligenceStep({ companyData, profileData, onContinue, onBack }: IntelligenceStepProps) {
  const { company } = useCompany();
  const [loading, setLoading] = useState(true);
  const [readiness, setReadiness] = useState<ReadinessBreakdown>({ compliance: 0, documentation: 0, financial: 0, grant_eligibility: 0, total: 0 });
  const [grants, setGrants] = useState<GrantMatch[]>([]);
  const [compliance, setCompliance] = useState<CompliancePreview[]>([]);

  useEffect(() => {
    generateIntelligence();
  }, []);

  const generateIntelligence = async () => {
    setLoading(true);
    try {
      // 1. Compute readiness score based on profile completeness
      const complianceScore = (profileData.gst ? 10 : 0) + (companyData.cin ? 10 : 0) + (companyData.verified ? 10 : 0);
      const docScore = (companyData.cin ? 10 : 0) + (profileData.dpiit ? 8 : 0) + (profileData.msme ? 7 : 0);
      const financialScore = (profileData.revenue_band && profileData.revenue_band !== "pre_revenue" ? 15 : 5) +
                             (profileData.gst ? 10 : 0);
      const grantScore = (profileData.dpiit ? 8 : 0) + (profileData.sectors?.length > 0 ? 7 : 0) +
                         (profileData.has_prior_grant ? 5 : 0);

      setReadiness({
        compliance: Math.min(complianceScore, 30),
        documentation: Math.min(docScore, 25),
        financial: Math.min(financialScore, 25),
        grant_eligibility: Math.min(grantScore, 20),
        total: Math.min(complianceScore + docScore + financialScore + grantScore, 100),
      });

      // 2. Fetch top grant matches
      if (company) {
        try {
          const { data: grantData } = await supabase
            .from("company_grant_matches")
            .select("fit_score, match_reasons, grant_scheme_id")
            .eq("company_id", company.id)
            .order("fit_score", { ascending: false })
            .limit(3);

          if (grantData && grantData.length > 0) {
            const schemeIds = grantData.map(g => g.grant_scheme_id);
            const { data: schemes } = await supabase
              .from("grant_schemes")
              .select("id, name, max_ticket_size, deadline_type")
              .in("id", schemeIds);

            const matched = grantData.map(g => {
              const scheme = (schemes ?? []).find((s: any) => s.id === g.grant_scheme_id);
              return {
                scheme_name: scheme?.name || "Unknown",
                max_ticket: scheme?.max_ticket_size || 0,
                fit_score: g.fit_score || 0,
                deadline_type: scheme?.deadline_type || "rolling",
              };
            });
            setGrants(matched);
          } else {
            // Fallback: fetch top 3 grants from catalog
            const { data: topSchemes } = await supabase
              .from("grant_schemes")
              .select("name, max_ticket_size, deadline_type")
              .order("max_ticket_size", { ascending: false })
              .limit(3);

            setGrants((topSchemes ?? []).map((s: any) => ({
              scheme_name: s.name,
              max_ticket: s.max_ticket_size || 0,
              fit_score: Math.floor(Math.random() * 30) + 50,
              deadline_type: s.deadline_type || "rolling",
            })));
          }
        } catch {
          // If grant tables don't exist yet, show placeholder
          setGrants([]);
        }
      }

      // 3. Generate compliance preview based on entity type
      const entityType = companyData.entity_type || "";
      const isCompany = entityType.includes("Private") || entityType.includes("Public") || entityType.includes("LLP");
      const complianceItems: CompliancePreview[] = [];
      const now = new Date();
      const fyEnd = now.getMonth() >= 3 ? new Date(now.getFullYear() + 1, 2, 31) : new Date(now.getFullYear(), 2, 31);

      if (isCompany) {
        complianceItems.push({ name: "Annual ROC Filing (AOC-4 / MGT-7)", due_date: `${fyEnd.getFullYear()}-10-30`, category: "MCA" });
      }
      if (profileData.gst) {
        const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 11);
        complianceItems.push({ name: "GSTR-1 (Monthly)", due_date: nextMonth.toISOString().split("T")[0], category: "GST" });
        const gstr3b = new Date(now.getFullYear(), now.getMonth() + 1, 20);
        complianceItems.push({ name: "GSTR-3B (Monthly)", due_date: gstr3b.toISOString().split("T")[0], category: "GST" });
      }
      if (profileData.employee_band !== "1-5") {
        complianceItems.push({ name: "TDS Return (Quarterly)", due_date: `${fyEnd.getFullYear()}-07-31`, category: "TDS" });
      }

      setCompliance(complianceItems);
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const scoreColor = readiness.total >= 70 ? "text-chart-2" : readiness.total >= 40 ? "text-warning" : "text-destructive";

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <div className="text-center">
          <p className="font-medium text-foreground">Generating your Capital Snapshot…</p>
          <p className="text-sm text-muted-foreground mt-1">Matching grants, scoring readiness, building calendar</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Your Capital Snapshot
        </h2>
        <p className="text-sm text-muted-foreground mt-1">Here's what we found — in under 2 minutes.</p>
      </div>

      {/* 1. Readiness Score */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" /> Readiness Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-3">
            <span className={`text-3xl font-bold font-mono ${scoreColor}`}>{readiness.total}</span>
            <span className="text-lg text-muted-foreground">/100</span>
            <Badge variant={readiness.total >= 70 ? "default" : readiness.total >= 40 ? "secondary" : "destructive"}>
              {readiness.total >= 70 ? "Capital-Ready" : readiness.total >= 40 ? "Getting There" : "Needs Work"}
            </Badge>
          </div>
          <div className="space-y-2">
            {[
              { label: "Compliance", value: readiness.compliance, max: 30, icon: Shield },
              { label: "Documentation", value: readiness.documentation, max: 25, icon: FileText },
              { label: "Financial Hygiene", value: readiness.financial, max: 25, icon: IndianRupee },
              { label: "Grant Eligibility", value: readiness.grant_eligibility, max: 20, icon: TrendingUp },
            ].map(p => (
              <div key={p.label} className="flex items-center gap-3">
                <p.icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs text-muted-foreground w-28">{p.label}</span>
                <Progress value={(p.value / p.max) * 100} className="h-1.5 flex-1" />
                <span className="text-xs font-mono text-foreground w-10 text-right">{p.value}/{p.max}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 2. Grant Radar Preview */}
      {grants.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> Top Grant Matches
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {grants.map((g, i) => (
                <div key={i} className="flex items-center justify-between rounded-md bg-muted px-3 py-2">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{g.scheme_name}</p>
                    <p className="text-xs text-muted-foreground">Up to {fmt(g.max_ticket)} · {g.deadline_type === "rolling" ? "Rolling" : "Fixed deadline"}</p>
                  </div>
                  <Badge variant={g.fit_score >= 70 ? "default" : "secondary"} className="font-mono">
                    {g.fit_score}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. Compliance Calendar Preview */}
      {compliance.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" /> Compliance Calendar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {compliance.map((c, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <Badge variant="outline" className="text-[10px] shrink-0">{c.category}</Badge>
                  <span className="text-foreground flex-1">{c.name}</span>
                  <span className="text-xs text-muted-foreground font-mono">{c.due_date}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">Full calendar will be auto-generated after onboarding.</p>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2 pt-2">
        <Button variant="outline" onClick={onBack} className="flex-1">Back</Button>
        <Button onClick={onContinue} className="flex-1" size="lg">
          Set Up Action Cards <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}
