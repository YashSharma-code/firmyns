import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Users, FileCheck, ShieldCheck, TrendingUp, AlertTriangle,
  CheckCircle2, XCircle, Download, Briefcase,
} from "lucide-react";

interface SnapshotData {
  teamCount: number;
  founderCount: number;
  advisorCount: number;
  skillCoverage: string[];
  agreementTotal: number;
  agreementSigned: number;
  criticalTotal: number;
  criticalSigned: number;
  complianceScore: number | null;
  capTableEntries: number;
  totalShares: number;
}

export default function InvestorSnapshotTab() {
  const { company } = useCompany();
  const [data, setData] = useState<SnapshotData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company?.id) return;
    (async () => {
      const [profilesRes, agreementsRes, capRes, complianceRes] = await Promise.all([
        supabase.from("founder_profiles").select("*").eq("company_id", company.id).eq("is_active", true),
        supabase.from("key_agreements").select("*").eq("company_id", company.id),
        supabase.from("cap_table_entries").select("*").eq("company_id", company.id),
        supabase.from("compliance_items").select("status").eq("company_id", company.id),
      ]);

      const profiles = profilesRes.data ?? [];
      const agreements = agreementsRes.data ?? [];
      const capEntries = capRes.data ?? [];
      const compItems = complianceRes.data ?? [];

      // Compliance score
      const totalComp = compItems.length;
      const completedComp = compItems.filter((c: any) => c.status === "completed" || c.status === "filed").length;
      const compScore = totalComp > 0 ? Math.round((completedComp / totalComp) * 100) : null;

      // Skill coverage
      const allSkills = new Set<string>();
      profiles.forEach((p: any) => p.skill_tags?.forEach((s: string) => allSkills.add(s)));

      setData({
        teamCount: profiles.length,
        founderCount: profiles.filter((p: any) => p.role_category === "founder" || p.role_category === "co_founder").length,
        advisorCount: profiles.filter((p: any) => p.role_category === "advisor").length,
        skillCoverage: Array.from(allSkills),
        agreementTotal: agreements.length,
        agreementSigned: agreements.filter((a: any) => a.status === "signed").length,
        criticalTotal: agreements.filter((a: any) => a.is_critical).length,
        criticalSigned: agreements.filter((a: any) => a.is_critical && a.status === "signed").length,
        complianceScore: compScore,
        capTableEntries: capEntries.length,
        totalShares: capEntries.reduce((sum: number, e: any) => sum + (e.shares || 0), 0),
      });
      setLoading(false);
    })();
  }, [company?.id]);

  if (loading) return <div className="py-8 text-center text-muted-foreground">Loading snapshot...</div>;
  if (!data) return null;

  const investorChecklist = [
    {
      label: "Team profiles documented",
      met: data.teamCount >= 2,
      detail: `${data.teamCount} profile(s) added`,
    },
    {
      label: "Complementary skills present",
      met: data.skillCoverage.length >= 3,
      detail: data.skillCoverage.length > 0 ? data.skillCoverage.join(", ") : "No skills tagged",
    },
    {
      label: "Advisors / Sounding board",
      met: data.advisorCount >= 1,
      detail: `${data.advisorCount} advisor(s)`,
    },
    {
      label: "Shareholder Agreement signed",
      met: data.criticalSigned > 0 && data.criticalSigned === data.criticalTotal,
      detail: `${data.criticalSigned}/${data.criticalTotal} critical agreements signed`,
    },
    {
      label: "Cap table documented",
      met: data.capTableEntries >= 1,
      detail: `${data.capTableEntries} entries, ${data.totalShares.toLocaleString()} total shares`,
    },
    {
      label: "Compliance health > 70%",
      met: (data.complianceScore ?? 0) >= 70,
      detail: data.complianceScore != null ? `${data.complianceScore}% compliance rate` : "No filings tracked",
    },
  ];

  const metCount = investorChecklist.filter(c => c.met).length;
  const readinessPercent = Math.round((metCount / investorChecklist.length) * 100);

  return (
    <div className="space-y-6">
      {/* Readiness Score */}
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Investor Readiness — Organizational Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="text-4xl font-bold text-primary">{readinessPercent}%</div>
            <div className="flex-1">
              <Progress value={readinessPercent} className="h-3" />
              <p className="text-sm text-muted-foreground mt-1">
                {metCount} of {investorChecklist.length} organizational criteria met
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Investor Checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {investorChecklist.map((item, i) => (
            <div key={i} className="flex items-start gap-3 py-2 border-b last:border-0">
              {item.met ? (
                <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="font-medium text-sm">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <Badge variant={item.met ? "default" : "outline"} className="text-xs">
                {item.met ? "Met" : "Gap"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 text-center">
            <Users className="h-5 w-5 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{data.founderCount}</p>
            <p className="text-xs text-muted-foreground">Founders</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <Briefcase className="h-5 w-5 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{data.advisorCount}</p>
            <p className="text-xs text-muted-foreground">Advisors</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <FileCheck className="h-5 w-5 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{data.agreementSigned}/{data.agreementTotal}</p>
            <p className="text-xs text-muted-foreground">Agreements Signed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <ShieldCheck className="h-5 w-5 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{data.complianceScore ?? "—"}%</p>
            <p className="text-xs text-muted-foreground">Compliance</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
