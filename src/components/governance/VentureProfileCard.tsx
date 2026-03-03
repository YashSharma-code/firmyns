import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Save, CheckCircle2, AlertTriangle } from "lucide-react";

const FIELDS = [
  { key: "problem_statement", label: "Problem Being Solved", placeholder: "What specific problem does your startup address? Who faces this problem and how severe is it?", hint: "Required for most grant applications and investor pitches" },
  { key: "solution_description", label: "Your Solution", placeholder: "How does your product/service solve this problem? What is unique about your approach?", hint: "Used in grant proposals and technology DD reports" },
  { key: "technology_description", label: "Technology / Innovation", placeholder: "Describe the core technology, algorithms, or innovation behind your solution. Mention TRL level if applicable.", hint: "Critical for DPIIT, DST, and technology grants" },
  { key: "target_customers", label: "Target Customers & Market", placeholder: "Who are your primary customers? What is the addressable market size (TAM/SAM/SOM)?", hint: "Used in grant matching and investment readiness scoring" },
  { key: "revenue_model_detail", label: "Revenue / Business Model", placeholder: "How do you make money? Describe pricing, subscription, licensing, or transaction-based models.", hint: "Needed for funding applications and financial projections" },
  { key: "competitive_landscape", label: "Competitive Landscape", placeholder: "Who are your competitors? What is your moat or unfair advantage?", hint: "Used in technology DD and investor data rooms" },
  { key: "social_impact", label: "Social / Environmental Impact", placeholder: "Does your solution create social, environmental, or rural impact? Any SDG alignment?", hint: "Essential for CSR grants, NABARD, and impact-focused funding" },
  { key: "use_case_examples", label: "Use Cases / Traction", placeholder: "Describe 2–3 real use cases, pilot deployments, or customer success stories.", hint: "Strengthens grant applications and readiness reports" },
] as const;

type FieldKey = typeof FIELDS[number]["key"];

export default function VentureProfileCard() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, string>>({});
  const [original, setOriginal] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("company_profiles")
        .select("problem_statement, solution_description, technology_description, target_customers, revenue_model_detail, competitive_landscape, social_impact, use_case_examples")
        .eq("company_id", company.id)
        .maybeSingle();
      const mapped: Record<string, string> = {};
      if (data) {
        FIELDS.forEach(f => { mapped[f.key] = (data as any)[f.key] || ""; });
      }
      setValues(mapped);
      setOriginal(mapped);
      setLoading(false);
    })();
  }, [company]);

  const dirty = JSON.stringify(values) !== JSON.stringify(original);
  const filled = FIELDS.filter(f => (values[f.key] || "").trim().length > 20).length;
  const total = FIELDS.length;
  const completionPct = Math.round((filled / total) * 100);

  const save = async () => {
    if (!company) return;
    setSaving(true);
    const { error } = await supabase
      .from("company_profiles")
      .upsert({
        company_id: company.id,
        ...values,
        updated_at: new Date().toISOString(),
      }, { onConflict: "company_id" });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Venture profile saved" });
      setOriginal({ ...values });
    }
    setSaving(false);
  };

  if (loading) return <p className="text-sm text-muted-foreground py-4 text-center">Loading venture profile…</p>;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-base">Venture Profile</CardTitle>
              <CardDescription className="text-xs">These answers power grant matching, DD reports, and investor data rooms</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={completionPct === 100 ? "default" : "secondary"} className="gap-1">
              {completionPct === 100 ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {filled}/{total} complete
            </Badge>
            {dirty && (
              <Button size="sm" onClick={save} disabled={saving}>
                <Save className="h-3.5 w-3.5 mr-1.5" />
                {saving ? "Saving…" : "Save"}
              </Button>
            )}
          </div>
        </div>
        {/* Progress bar */}
        <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {FIELDS.map(f => (
          <div key={f.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <Label className="text-sm font-medium">{f.label}</Label>
              {(values[f.key] || "").trim().length > 20 && (
                <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))]" />
              )}
            </div>
            <Textarea
              value={values[f.key] || ""}
              onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}
              placeholder={f.placeholder}
              rows={3}
              className="text-sm"
            />
            <p className="text-[11px] text-muted-foreground">{f.hint}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
