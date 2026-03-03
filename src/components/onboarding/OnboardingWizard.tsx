import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { X, Building2, Sparkles, BarChart3, Zap } from "lucide-react";
import IdentityStep from "./steps/IdentityStep";
import ProfileEnrichmentStep from "./steps/ProfileEnrichmentStep";
import IntelligenceStep from "./steps/IntelligenceStep";
import ActionCardsStep from "./steps/ActionCardsStep";
import { addMonths, setDate as setDayOfMonth, lastDayOfMonth, format } from "date-fns";

const STEPS = [
  { id: "identity", label: "Identity", icon: Building2, time: "30s" },
  { id: "profile", label: "Profile", icon: Sparkles, time: "60s" },
  { id: "intelligence", label: "Snapshot", icon: BarChart3, time: "instant" },
  { id: "actions", label: "Actions", icon: Zap, time: "done" },
];

const ENTITY_TYPE_MAP: Record<string, string> = {
  "Private Limited": "pvt_ltd",
  "Public Limited": "pvt_ltd",
  "One Person Company": "pvt_ltd",
  LLP: "llp",
  Partnership: "partnership",
  Proprietorship: "proprietorship",
  "Section 8 Company": "section_8",
  Trust: "trust",
};

function computeDueDate(rule: string, baseDate: Date): string {
  const now = baseDate;
  const year = now.getFullYear();
  const month = now.getMonth();
  switch (rule) {
    case "7th_next_month": return format(setDayOfMonth(addMonths(now, 1), 7), "yyyy-MM-dd");
    case "11th_next_month": return format(setDayOfMonth(addMonths(now, 1), 11), "yyyy-MM-dd");
    case "15th_next_month": return format(setDayOfMonth(addMonths(now, 1), 15), "yyyy-MM-dd");
    case "20th_next_month": return format(setDayOfMonth(addMonths(now, 1), 20), "yyyy-MM-dd");
    case "last_day_month": return format(lastDayOfMonth(addMonths(now, 1)), "yyyy-MM-dd");
    case "sep_30": return `${month >= 9 ? year + 1 : year}-09-30`;
    case "oct_30": return `${month >= 10 ? year + 1 : year}-10-30`;
    case "oct_31": return `${month >= 10 ? year + 1 : year}-10-31`;
    case "nov_29": return `${month >= 11 ? year + 1 : year}-11-29`;
    case "dec_31": return `${month >= 12 ? year + 1 : year}-12-31`;
    case "mar_31": return `${month >= 3 ? year + 1 : year}-03-31`;
    case "may_30": return `${month >= 5 ? year + 1 : year}-05-30`;
    default: return format(addMonths(now, 1), "yyyy-MM-dd");
  }
}

export default function OnboardingWizard() {
  const { user } = useAuth();
  const { company, refetch } = useCompany();
  const { toast } = useToast();
  const [visible, setVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const [companyData, setCompanyData] = useState<Record<string, any>>({});
  const [profileData, setProfileData] = useState({
    sectors: [] as string[],
    revenue_band: "",
    employee_band: "1-5",
    dpiit: false,
    msme: false,
    gst: false,
    women_led: false,
    has_prior_grant: false,
    help_with: "all",
  });

  useEffect(() => {
    if (!user || !company) return;
    const check = async () => {
      const { data } = await supabase
        .from("onboarding_progress")
        .select("*")
        .eq("company_id", company.id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (data?.is_completed || data?.is_dismissed) { setVisible(false); return; }

      // Pre-fill from existing company data
      if (company.cin || company.pan || company.gstin) {
        setCompanyData(prev => ({
          ...prev,
          cin: company.cin || undefined,
          pan: company.pan || undefined,
          legal_name: company.name,
          entity_type: company.entity_type || undefined,
          state: company.registration_state || company.gst_state || undefined,
          verified: !!company.cin,
        }));
      }
      setVisible(true);
    };
    check();
  }, [user, company]);

  const saveCompanyProfile = async () => {
    if (!company) return;
    const entityCode = ENTITY_TYPE_MAP[companyData.entity_type || ""] || (companyData.entity_type || "").toLowerCase().replace(/\s+/g, "_");
    const updates: Record<string, any> = {};
    if (companyData.cin) updates.cin = companyData.cin;
    if (companyData.pan) updates.pan = companyData.pan;
    if (companyData.legal_name) updates.name = companyData.legal_name;
    if (entityCode) updates.entity_type = entityCode;
    if (companyData.state) updates.registration_state = companyData.state;
    if (profileData.gst) updates.gst_registered = true;
    updates.employee_range = profileData.employee_band;

    if (Object.keys(updates).length > 0) {
      await supabase.from("companies").update(updates).eq("id", company.id);
    }

    // Upsert company_profiles
    const profilePayload: Record<string, any> = {
      company_id: company.id,
      sector_tags: profileData.sectors,
      revenue_band: profileData.revenue_band,
      employee_band: profileData.employee_band,
      dpiit_status: profileData.dpiit ? "recognized" : "not_applied",
      msme_udyam_status: profileData.msme ? "registered" : "not_registered",
      gstin_status: profileData.gst ? "active" : "not_registered",
      women_led: profileData.women_led,
      stage: profileData.has_prior_grant ? "growth" : "early",
      legal_type: entityCode || null,
      registration_state: companyData.state || null,
      incorporation_date: companyData.incorporation_date || null,
    };

    await supabase.from("company_profiles").upsert(profilePayload as Database["public"]["Tables"]["company_profiles"]["Insert"], { onConflict: "company_id" });
  };

  const seedComplianceCalendar = async () => {
    if (!company) return;
    const entityCode = ENTITY_TYPE_MAP[companyData.entity_type || ""] || "pvt_ltd";
    try {
      const { data: templates } = await supabase.from("compliance_templates").select("*");
      if (!templates) return;

      const matching = (templates ?? []).filter((t: Record<string, unknown>) => {
        if (t.entity_type !== "all" && t.entity_type !== entityCode) return false;
        if (t.gst_required && !profileData.gst) return false;
        if (t.category === "payroll" && profileData.employee_band === "1-5") return false;
        return true;
      });

      const now = new Date();
      const items: any[] = [];
      for (const tmpl of matching) {
        const iterations = tmpl.frequency === "monthly" ? 12 : tmpl.frequency === "quarterly" ? 4 : 1;
        for (let i = 0; i < iterations; i++) {
          const baseDate = addMonths(now, tmpl.frequency === "monthly" ? i : tmpl.frequency === "quarterly" ? i * 3 : 0);
          const dueDate = computeDueDate(tmpl.due_rule, baseDate);
          if (dueDate < format(now, "yyyy-MM-dd")) continue;
          items.push({
            company_id: company.id,
            category: tmpl.category.toUpperCase(),
            name: `${tmpl.compliance_name}${tmpl.frequency === "monthly" ? " - " + format(baseDate, "MMM yyyy") : tmpl.frequency === "quarterly" ? " - Q" + (Math.floor(baseDate.getMonth() / 3) + 1) + " " + format(baseDate, "yyyy") : " - FY " + format(now, "yyyy")}`,
            due_date: dueDate,
            status: "pending",
            frequency: tmpl.frequency,
            notes: tmpl.description || "",
            penalty_note: tmpl.penalty_note,
          });
        }
      }

      for (let i = 0; i < items.length; i += 50) {
        await supabase.from("compliance_items").insert(items.slice(i, i + 50));
      }

      await supabase.from("companies").update({ compliance_seeded: true }).eq("id", company.id);
    } catch {}
  };

  const triggerGrantMatching = async () => {
    if (!company) return;
    try {
      await supabase.functions.invoke("grant-match", {
        body: { company_id: company.id },
      });
    } catch {}
  };

  const handleFinish = async () => {
    if (!user || !company) return;
    await saveCompanyProfile();
    await Promise.all([seedComplianceCalendar(), triggerGrantMatching()]);
    await supabase.from("onboarding_progress").upsert({
      company_id: company.id,
      user_id: user.id,
      completed_steps: STEPS.map(s => s.id),
      is_completed: true,
      is_dismissed: false,
      updated_at: new Date().toISOString(),
    } as Database["public"]["Tables"]["onboarding_progress"]["Insert"], { onConflict: "company_id,user_id" });
    toast({ title: "🎉 You're all set!", description: "Your company is capital-ready. Explore your dashboard." });
    setVisible(false);
    refetch();
  };

  const handleDismiss = async () => {
    if (!user || !company) return;
    setVisible(false);
    await supabase.from("onboarding_progress").upsert({
      company_id: company.id,
      user_id: user.id,
      completed_steps: [],
      is_dismissed: true,
      is_completed: false,
      updated_at: new Date().toISOString(),
    } as Database["public"]["Tables"]["onboarding_progress"]["Insert"], { onConflict: "company_id,user_id" });
  };

  const pct = Math.round(((currentStep + 1) / STEPS.length) * 100);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <Card className="w-full max-w-xl mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex flex-col p-6 pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span className="text-lg font-semibold text-foreground">Firmyn Setup</span>
              <span className="text-xs text-muted-foreground ml-1">~3 min</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleDismiss}>
              <X className="h-4 w-4 mr-1" /> Later
            </Button>
          </div>
          <Progress value={pct} className="h-1.5 mt-3" />
          <div className="flex gap-1.5 mt-3">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-1 text-[11px] px-2 py-1 rounded-full font-medium transition-colors ${
                    i === currentStep ? "bg-primary text-primary-foreground"
                      : i < currentStep ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {s.label}
                </div>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <CardContent className="pt-2 pb-6">
          {currentStep === 0 && (
            <IdentityStep
              companyData={companyData}
              setCompanyData={setCompanyData}
              onContinue={() => setCurrentStep(1)}
            />
          )}
          {currentStep === 1 && (
            <ProfileEnrichmentStep
              profileData={profileData}
              setProfileData={setProfileData}
              onContinue={async () => {
                await saveCompanyProfile();
                setCurrentStep(2);
              }}
              onBack={() => setCurrentStep(0)}
            />
          )}
          {currentStep === 2 && (
            <IntelligenceStep
              companyData={companyData}
              profileData={profileData}
              onContinue={() => setCurrentStep(3)}
              onBack={() => setCurrentStep(1)}
            />
          )}
          {currentStep === 3 && (
            <ActionCardsStep
              companyData={companyData}
              profileData={profileData}
              onFinish={handleFinish}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
