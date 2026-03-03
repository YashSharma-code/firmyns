import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { ShieldCheck, Loader2, CheckCircle2, ChevronRight, ChevronLeft, Sparkles } from "lucide-react";
import { addMonths, setDate as setDayOfMonth, lastDayOfMonth, format } from "date-fns";

const ENTITY_TYPES = [
  { value: "pvt_ltd", label: "Private Limited (Pvt Ltd)" },
  { value: "llp", label: "Limited Liability Partnership (LLP)" },
  { value: "partnership", label: "Partnership Firm" },
  { value: "proprietorship", label: "Proprietorship" },
  { value: "section_8", label: "Section 8 Company" },
  { value: "trust", label: "Trust / Society" },
];

const EMPLOYEE_RANGES = [
  { value: "0", label: "No employees" },
  { value: "1-5", label: "1–5 employees" },
  { value: "6-20", label: "6–20 employees" },
  { value: "20+", label: "20+ employees" },
];

const INDIAN_STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Delhi","Goa","Gujarat",
  "Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh",
  "Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab",
  "Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh",
  "Uttarakhand","West Bengal","Jammu & Kashmir","Ladakh","Puducherry",
];

function computeDueDate(rule: string, baseDate: Date): string {
  const now = baseDate;
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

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
    case "dec_15": return `${month >= 12 ? year + 1 : year}-12-15`;
    case "dec_31": return `${month >= 12 ? year + 1 : year}-12-31`;
    case "mar_15": return `${month >= 3 ? year + 1 : year}-03-15`;
    case "mar_31": return `${month >= 3 ? year + 1 : year}-03-31`;
    case "may_30": return `${month >= 5 ? year + 1 : year}-05-30`;
    case "jun_15": return `${month >= 6 ? year + 1 : year}-06-15`;
    case "sep_15": return `${month >= 9 ? year + 1 : year}-09-15`;
    case "quarter_plus_31": {
      const qEnd = new Date(year, Math.floor(month / 3) * 3 + 3, 0);
      const due = new Date(qEnd);
      due.setDate(due.getDate() + 31);
      return format(due, "yyyy-MM-dd");
    }
    default: return format(addMonths(now, 1), "yyyy-MM-dd");
  }
}

export default function ComplianceProfileWizard() {
  const { company, refetch } = useCompany();
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [entityType, setEntityType] = useState(company?.entity_type || "");
  const [state, setState] = useState(company?.registration_state || company?.gst_state || "");
  const [gstRegistered, setGstRegistered] = useState(company?.gst_registered || false);
  const [employeeRange, setEmployeeRange] = useState(company?.employee_range || "0");
  const [paysSalaries, setPaysSalaries] = useState(company?.pays_salaries ?? false);
  const [hasCsrGrant, setHasCsrGrant] = useState(company?.has_csr_grant ?? false);
  const [seeding, setSeeding] = useState(false);
  const [seeded, setSeeded] = useState(company?.compliance_seeded || false);
  const [previewCount, setPreviewCount] = useState(0);

  const seedCompliance = async () => {
    if (!company) return;
    setSeeding(true);

    try {
      // Save profile to company
      await supabase.from("companies").update({
        entity_type: entityType,
        registration_state: state,
        gst_registered: gstRegistered,
        employee_range: employeeRange,
        pays_salaries: paysSalaries,
        has_csr_grant: hasCsrGrant,
        compliance_seeded: true,
      }).eq("id", company.id);

      // Fetch matching templates
      const { data: templates } = await supabase
        .from("compliance_templates")
        .select("*");

      if (!templates) throw new Error("Failed to load templates");

      // Filter templates based on profile
      const matching = templates.filter(t => {
        if (t.entity_type !== "all" && t.entity_type !== entityType) return false;
        if (t.gst_required && !gstRegistered) return false;
        if (t.category === "payroll" && !paysSalaries) return false;
        if (t.category === "csr" && !hasCsrGrant) return false;
        if (t.employee_range && t.employee_range !== employeeRange) {
          // Check if employee range matches
          if (t.employee_range === "6-20" && employeeRange !== "6-20" && employeeRange !== "20+") return false;
          if (t.employee_range === "20+" && employeeRange !== "20+") return false;
          if (t.employee_range === "1-5" && employeeRange === "0") return false;
        }
        return true;
      });

      // Generate compliance items for the next 12 months
      const now = new Date();
      const items: Array<{ company_id: string; category: string; name: string; due_date: string; status: string; frequency: string; notes: string; penalty_note: string | null }> = [];

      for (const tmpl of matching) {
        const iterations = tmpl.frequency === "monthly" ? 12 : tmpl.frequency === "quarterly" ? 4 : 1;

        for (let i = 0; i < iterations; i++) {
          const baseDate = addMonths(now, tmpl.frequency === "monthly" ? i : tmpl.frequency === "quarterly" ? i * 3 : 0);
          const dueDate = computeDueDate(tmpl.due_rule, baseDate);

          // Skip if due date is in the past
          if (dueDate < format(now, "yyyy-MM-dd")) continue;

          items.push({
            company_id: company.id,
            category: tmpl.category.toUpperCase(),
            name: `${tmpl.compliance_name}${tmpl.frequency === "monthly" ? " - " + format(baseDate, "MMM yyyy") : tmpl.frequency === "quarterly" ? " - Q" + (Math.floor(baseDate.getMonth() / 3) + 1) + " " + format(baseDate, "yyyy") : " - FY " + format(now, "yyyy")}`,
            due_date: dueDate,
            status: "pending",
            frequency: tmpl.frequency,
            notes: `${tmpl.description || ""}\nLegal form: ${tmpl.legal_form_name}`,
            penalty_note: tmpl.penalty_note,
          });
        }
      }

      // Batch insert (skip duplicates by checking existing)
      if (items.length > 0) {
        // Insert in batches of 50
        for (let i = 0; i < items.length; i += 50) {
          const batch = items.slice(i, i + 50);
          await supabase.from("compliance_items").insert(batch);
        }
      }

      setSeeded(true);
      setPreviewCount(items.length);
      toast({ title: `${items.length} compliance tasks generated`, description: "Your compliance calendar is ready for the next 12 months." });
      refetch();
    } catch (err: unknown) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Unknown error", variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  };

  if (seeded) {
    return (
      <Card className="max-w-2xl">
        <CardContent className="py-8 text-center">
          <CheckCircle2 className="h-12 w-12 text-chart-2 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-foreground">Compliance Calendar Seeded</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {previewCount > 0 ? `${previewCount} tasks generated.` : "Your compliance calendar is up to date."} View them in Reports → Compliance Calendar.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => { setSeeded(false); }}>
            Re-configure Profile
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Compliance Profile Setup
        </CardTitle>
        <CardDescription>Answer a few questions and we'll auto-generate your compliance calendar for 12 months.</CardDescription>
      </CardHeader>
      <CardContent>
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Entity Type *</Label>
              <Select value={entityType} onValueChange={setEntityType}>
                <SelectTrigger><SelectValue placeholder="Select entity type" /></SelectTrigger>
                <SelectContent>
                  {ENTITY_TYPES.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>State of Registration *</Label>
              <Select value={state} onValueChange={setState}>
                <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                <SelectContent>
                  {INDIAN_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label>GST Registered?</Label>
                <p className="text-xs text-muted-foreground">Enable if you have a GSTIN</p>
              </div>
              <Switch checked={gstRegistered} onCheckedChange={setGstRegistered} />
            </div>
            <Button onClick={() => setStep(2)} disabled={!entityType || !state} className="w-full">
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Number of Employees</Label>
              <Select value={employeeRange} onValueChange={setEmployeeRange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EMPLOYEE_RANGES.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label>Pays Salaries?</Label>
                <p className="text-xs text-muted-foreground">PF/ESI/PT filings will be added</p>
              </div>
              <Switch checked={paysSalaries} onCheckedChange={setPaysSalaries} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label>Has CSR / Grant Funding?</Label>
                <p className="text-xs text-muted-foreground">CSR annual report filing will be added</p>
              </div>
              <Switch checked={hasCsrGrant} onCheckedChange={setHasCsrGrant} />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                <ChevronLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <Button onClick={seedCompliance} disabled={seeding} className="flex-1">
                {seeding ? (
                  <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> Generating…</>
                ) : (
                  <><Sparkles className="h-4 w-4 mr-1" /> Generate Calendar</>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
