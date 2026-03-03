import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CreditCard, Zap, Database, Users, Brain } from "lucide-react";

interface PlanInfo {
  name: string;
  display_name: string;
  price_monthly: number;
  max_users: number;
  storage_gb: number;
  monthly_credits: number;
  daily_credits: number;
  ai_queries_monthly: number;
  max_projects: number;
  features: any;
}

interface SubscriptionInfo {
  plan: PlanInfo;
  is_early_adopter: boolean;
  status: string;
  started_at: string;
}

interface CreditBalance {
  credit_type: string;
  credits_total: number;
  credits_used: number;
}

export default function SubscriptionCard() {
  const { company } = useCompany();
  const [sub, setSub] = useState<SubscriptionInfo | null>(null);
  const [credits, setCredits] = useState<CreditBalance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      // Get subscription with plan details
      const { data: subData } = await supabase
        .from("company_subscriptions")
        .select("*, plan:subscription_plans(*)")
        .eq("company_id", company.id)
        .single();

      if (subData) {
        setSub({
          plan: subData.plan as any,
          is_early_adopter: subData.is_early_adopter,
          status: subData.status,
          started_at: subData.started_at,
        });
      }

      // Get current credits
      const today = new Date().toISOString().split("T")[0];
      const { data: creditData } = await supabase
        .from("company_credits")
        .select("credit_type, credits_total, credits_used")
        .eq("company_id", company.id)
        .lte("period_start", today)
        .gte("period_end", today);

      setCredits((creditData ?? []) as CreditBalance[]);
      setLoading(false);
    };
    load();
  }, [company]);

  if (loading) return null;

  const plan = sub?.plan;
  const monthlyCredits = credits.find(c => c.credit_type === "monthly");
  const dailyCredits = credits.find(c => c.credit_type === "daily");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="h-4 w-4" /> Subscription & Credits
            </CardTitle>
            <CardDescription>Your current plan and usage</CardDescription>
          </div>
          {sub?.is_early_adopter && (
            <Badge className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
              🚀 Early Adopter
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Plan info */}
        <div className="flex items-center justify-between rounded-lg border border-input px-4 py-3">
          <div>
            <p className="font-semibold">{plan?.display_name || "Starter"} Plan</p>
            <p className="text-sm text-muted-foreground">
              {sub?.is_early_adopter ? (
                <span className="text-primary font-medium">Free — Early Adopter Benefit</span>
              ) : (
                plan?.price_monthly ? `₹${plan.price_monthly.toLocaleString()}/mo` : "Free"
              )}
            </p>
          </div>
          <Badge variant="outline" className="capitalize">{sub?.status || "active"}</Badge>
        </div>

        {/* Plan limits */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-input p-3 text-center">
            <Users className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
            <p className="text-lg font-bold">{plan?.max_users === -1 ? "∞" : plan?.max_users || 3}</p>
            <p className="text-xs text-muted-foreground">Max Users</p>
          </div>
          <div className="rounded-lg border border-input p-3 text-center">
            <Database className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
            <p className="text-lg font-bold">{plan?.storage_gb === -1 ? "∞" : `${plan?.storage_gb || 0.5}GB`}</p>
            <p className="text-xs text-muted-foreground">Storage</p>
          </div>
          <div className="rounded-lg border border-input p-3 text-center">
            <Brain className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
            <p className="text-lg font-bold">{plan?.ai_queries_monthly === -1 ? "∞" : plan?.ai_queries_monthly || 20}</p>
            <p className="text-xs text-muted-foreground">AI Queries/mo</p>
          </div>
          <div className="rounded-lg border border-input p-3 text-center">
            <Zap className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
            <p className="text-lg font-bold">{plan?.max_projects === -1 ? "∞" : plan?.max_projects || 1}</p>
            <p className="text-xs text-muted-foreground">Projects</p>
          </div>
        </div>

        {/* Credit usage */}
        {monthlyCredits && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span>Monthly Credits</span>
              <span className="font-mono">{monthlyCredits.credits_used} / {monthlyCredits.credits_total}</span>
            </div>
            <Progress value={(monthlyCredits.credits_used / monthlyCredits.credits_total) * 100} className="h-2" />
          </div>
        )}
        {dailyCredits && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span>Daily Credits</span>
              <span className="font-mono">{dailyCredits.credits_used} / {dailyCredits.credits_total}</span>
            </div>
            <Progress value={(dailyCredits.credits_used / dailyCredits.credits_total) * 100} className="h-2" />
          </div>
        )}

        {!monthlyCredits && !dailyCredits && (
          <p className="text-sm text-muted-foreground text-center py-2">No credit data for the current period.</p>
        )}
      </CardContent>
    </Card>
  );
}
