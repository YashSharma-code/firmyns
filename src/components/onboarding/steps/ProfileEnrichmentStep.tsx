import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ChevronRight } from "lucide-react";

const SECTORS = [
  "SaaS", "Fintech", "Healthtech", "Agritech", "Climate / CleanTech", "EV / Mobility",
  "Manufacturing", "EdTech", "D2C / E-commerce", "Deep Tech", "AI / ML",
  "Social Impact", "IoT / Hardware", "Biotech", "Media / Content", "Other",
];

const REVENUE_BANDS = [
  { value: "pre_revenue", label: "Pre-revenue" },
  { value: "below_50l", label: "< ₹50 Lakhs" },
  { value: "50l_2cr", label: "₹50L – ₹2 Cr" },
  { value: "above_2cr", label: "₹2 Cr+" },
];

const EMPLOYEE_BANDS = [
  { value: "1-5", label: "1–5" },
  { value: "6-20", label: "6–20" },
  { value: "21-50", label: "21–50" },
  { value: "50+", label: "50+" },
];

const HELP_OPTIONS = [
  { value: "compliance", label: "Compliance" },
  { value: "grants", label: "Grants" },
  { value: "loans", label: "Loans" },
  { value: "all", label: "All of the above" },
];

interface ProfileData {
  sectors: string[];
  revenue_band: string;
  employee_band: string;
  dpiit: boolean;
  msme: boolean;
  gst: boolean;
  women_led: boolean;
  has_prior_grant: boolean;
  help_with: string;
}

interface ProfileEnrichmentStepProps {
  profileData: ProfileData;
  setProfileData: (data: ProfileData) => void;
  onContinue: () => void;
  onBack: () => void;
}

export default function ProfileEnrichmentStep({ profileData, setProfileData, onContinue, onBack }: ProfileEnrichmentStepProps) {
  const [data, setData] = useState<ProfileData>(profileData);

  const toggleSector = (s: string) => {
    const next = data.sectors.includes(s) ? data.sectors.filter(x => x !== s) : [...data.sectors, s];
    setData({ ...data, sectors: next });
  };

  const handleContinue = () => {
    setProfileData(data);
    onContinue();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Help us match the right capital & grants</h2>
        <p className="text-sm text-muted-foreground mt-1">6 quick questions — takes about 60 seconds.</p>
      </div>

      {/* 1. Sectors */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">What sector(s) are you in?</Label>
        <div className="flex flex-wrap gap-1.5">
          {SECTORS.map(s => (
            <button
              key={s}
              onClick={() => toggleSector(s)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                data.sectors.includes(s)
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-accent"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Revenue band */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Current revenue band</Label>
        <div className="flex gap-2">
          {REVENUE_BANDS.map(r => (
            <button
              key={r.value}
              onClick={() => setData({ ...data, revenue_band: r.value })}
              className={`flex-1 px-2 py-2 rounded-lg border text-xs font-medium text-center transition-colors ${
                data.revenue_band === r.value
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/30"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Employees */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Team size</Label>
        <div className="flex gap-2">
          {EMPLOYEE_BANDS.map(e => (
            <button
              key={e.value}
              onClick={() => setData({ ...data, employee_band: e.value })}
              className={`flex-1 px-2 py-2 rounded-lg border text-xs font-medium text-center transition-colors ${
                data.employee_band === e.value
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/30"
              }`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Registrations */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Registrations</Label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { key: "dpiit", label: "DPIIT Recognized" },
            { key: "msme", label: "MSME / Udyam" },
            { key: "gst", label: "GST Registered" },
            { key: "women_led", label: "Women-led" },
          ].map(r => (
            <div key={r.key} className="flex items-center justify-between rounded-lg border px-3 py-2">
              <span className="text-xs font-medium text-foreground">{r.label}</span>
              <Switch
                checked={data[r.key as keyof typeof data] as boolean}
                onCheckedChange={v => setData({ ...data, [r.key]: v })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 5. Prior grant */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Have you received a grant before?</Label>
        <div className="flex gap-2">
          {[true, false].map(v => (
            <button
              key={String(v)}
              onClick={() => setData({ ...data, has_prior_grant: v })}
              className={`flex-1 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                data.has_prior_grant === v
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/30"
              }`}
            >
              {v ? "Yes" : "No"}
            </button>
          ))}
        </div>
      </div>

      {/* 6. Help with */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">What do you need help with?</Label>
        <div className="flex gap-2">
          {HELP_OPTIONS.map(h => (
            <button
              key={h.value}
              onClick={() => setData({ ...data, help_with: h.value })}
              className={`flex-1 px-2 py-2 rounded-lg border text-xs font-medium text-center transition-colors ${
                data.help_with === h.value
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/30"
              }`}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <Button variant="outline" onClick={onBack} className="flex-1">Back</Button>
        <Button onClick={handleContinue} className="flex-1" size="lg">
          Generate My Snapshot <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}
