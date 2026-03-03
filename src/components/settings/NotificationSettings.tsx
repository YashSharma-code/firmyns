import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { untypedFrom } from "@/lib/supabase-untyped";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Bell, MessageSquare, CheckCircle2, Loader2, Mail } from "lucide-react";

const NOTIFICATION_CATEGORIES = [
  { key: "compliance", label: "Compliance deadlines", description: "Filing due in 3 days", defaultOn: true },
  { key: "receipt", label: "Missing receipts", description: "Upload receipt reminders", defaultOn: true },
  { key: "milestone", label: "Milestone alerts", description: "Overdue project milestones", defaultOn: true },
  { key: "runway", label: "Runway warnings", description: "Cash runway below 3 months", defaultOn: true },
  { key: "payroll", label: "Payroll reminders", description: "Monthly payroll confirmation", defaultOn: true },
  { key: "transaction", label: "Transaction confirmations", description: "Unconfirmed bank transactions", defaultOn: false },
];

export default function NotificationSettings() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();

  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [mutedCategories, setMutedCategories] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [isNew, setIsNew] = useState(true);

  useEffect(() => {
    if (!company || !user) return;
    untypedFrom("notification_preferences")
      .select("*")
      .eq("company_id", company.id)
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }: { data: Record<string, unknown> | null }) => {
        if (data) {
          setWhatsappNumber((data.whatsapp_number as string) || "");
          setEnabled((data.whatsapp_enabled as boolean) || false);
          setMutedCategories((data.muted_categories as string[]) || []);
          setIsNew(false);
        } else {
          // Pre-populate defaults: all critical categories ON, transaction OFF
          const defaultMuted = NOTIFICATION_CATEGORIES.filter(c => !c.defaultOn).map(c => c.key);
          setMutedCategories(defaultMuted);
          setEnabled(false);
          setIsNew(true);
        }
        setLoaded(true);
      });
  }, [company, user]);

  const toggleCategory = (key: string) => {
    setMutedCategories(prev =>
      prev.includes(key) ? prev.filter(c => c !== key) : [...prev, key]
    );
  };

  const handleSave = async () => {
    if (!company || !user) return;
    setSaving(true);

    const { error } = await untypedFrom("notification_preferences").upsert({
      company_id: company.id,
      user_id: user.id,
      whatsapp_number: whatsappNumber || null,
      whatsapp_enabled: enabled,
      muted_categories: mutedCategories,
      updated_at: new Date().toISOString(),
    }, { onConflict: "company_id,user_id" });

    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Notification settings saved" });
      setIsNew(false);
    }
  };

  if (!loaded) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Email Notifications — always on */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-5 w-5 text-primary" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Critical alerts are always sent to your registered email. These cannot be turned off.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {NOTIFICATION_CATEGORIES.filter(c => c.defaultOn).map(cat => (
              <div key={cat.key} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{cat.label}</p>
                  <p className="text-xs text-muted-foreground">{cat.description}</p>
                </div>
                <Badge variant="default" className="text-[10px]">Always On</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp / Category Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-5 w-5 text-primary" />
            WhatsApp & Category Preferences
          </CardTitle>
          <CardDescription>
            Configure WhatsApp reminders for important actions. Only critical alerts are sent — no spam.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* WhatsApp Number */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-chart-2" />
                <Label className="text-sm font-medium">WhatsApp Reminders</Label>
              </div>
              <Switch checked={enabled} onCheckedChange={setEnabled} />
            </div>

            {enabled && (
              <div className="space-y-2 pl-6">
                <Label className="text-xs text-muted-foreground">WhatsApp Number (with country code)</Label>
                <Input
                  value={whatsappNumber}
                  onChange={e => setWhatsappNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">
                  Messages will be sent via WhatsApp Business API.
                  <Badge variant="outline" className="ml-1 text-[9px]">Integration required</Badge>
                </p>
              </div>
            )}
          </div>

          {/* Category Toggles */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Alert Categories</Label>
            <div className="space-y-2">
              {NOTIFICATION_CATEGORIES.map(cat => (
                <div key={cat.key} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">{cat.label}</p>
                    <p className="text-xs text-muted-foreground">{cat.description}</p>
                  </div>
                  <Switch
                    checked={!mutedCategories.includes(cat.key)}
                    onCheckedChange={() => toggleCategory(cat.key)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Sample Message */}
          {enabled && (
            <div className="rounded-lg bg-muted/50 border p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1">Sample message:</p>
              <p className="text-sm text-foreground italic">
                "Firmyn Reminder: GST return (GSTR-3B) due in 3 days. File before 20th to avoid ₹50/day penalty."
              </p>
            </div>
          )}

          <Button onClick={handleSave} disabled={saving} size="sm">
            {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-1" />}
            Save Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
