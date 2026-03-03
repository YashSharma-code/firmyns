import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreditCard, Gift, Zap } from "lucide-react";
import { format } from "date-fns";

const PLATFORM_COMPANY_ID = "00000000-0000-0000-0000-000000000001";

interface CompanySub {
  id: string;
  company_id: string;
  plan_id: string;
  status: string;
  is_early_adopter: boolean;
  started_at: string;
  company_name?: string;
  plan_name?: string;
}

interface Plan {
  id: string;
  name: string;
  display_name: string;
  price_monthly: number;
}

export default function SubscriptionManager() {
  const { toast } = useToast();
  const [subs, setSubs] = useState<CompanySub[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [plansRes, subsRes, companiesRes] = await Promise.all([
      supabase.from("subscription_plans").select("id, name, display_name, price_monthly").order("sort_order"),
      supabase.from("company_subscriptions").select("*"),
      supabase.from("companies").select("id, name").neq("id", PLATFORM_COMPANY_ID),
    ]);

    setPlans((plansRes.data ?? []) as Plan[]);
    setCompanies((companiesRes.data ?? []) as { id: string; name: string }[]);

    const subsData = (subsRes.data ?? []) as any[];
    const enriched = subsData.map(s => ({
      ...s,
      company_name: (companiesRes.data ?? []).find((c: any) => c.id === s.company_id)?.name || "Unknown",
      plan_name: (plansRes.data ?? []).find((p: any) => p.id === s.plan_id)?.display_name || "Unknown",
    }));
    setSubs(enriched);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const assignPlan = async (companyId: string, planId: string, earlyAdopter: boolean = false) => {
    const { error } = await supabase.from("company_subscriptions").upsert({
      company_id: companyId,
      plan_id: planId,
      status: "active",
      is_early_adopter: earlyAdopter,
    }, { onConflict: "company_id" });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Plan assigned" });
    load();
  };

  const assignEarlyAdopterScale = async () => {
    const scalePlan = plans.find(p => p.name === "scale");
    if (!scalePlan) return;

    const unsubscribed = companies.filter(c => !subs.find(s => s.company_id === c.id));
    let count = 0;
    for (const c of unsubscribed) {
      await assignPlan(c.id, scalePlan.id, true);
      count++;
    }
    toast({ title: `${count} companies assigned Scale (Early Adopter)` });
    load();
  };

  const scalePlan = plans.find(p => p.name === "scale");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{subs.length} active subscription(s)</p>
        {scalePlan && (
          <Button size="sm" variant="outline" onClick={assignEarlyAdopterScale}>
            <Gift className="h-4 w-4 mr-1" /> Assign Scale to All (Early Adopter)
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Early Adopter</TableHead>
                <TableHead>Since</TableHead>
                <TableHead>Change Plan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subs.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.company_name}</TableCell>
                  <TableCell><Badge variant="outline">{s.plan_name}</Badge></TableCell>
                  <TableCell><Badge variant={s.status === "active" ? "default" : "secondary"} className="capitalize">{s.status}</Badge></TableCell>
                  <TableCell>
                    {s.is_early_adopter ? (
                      <Badge className="bg-gradient-to-r from-primary to-accent text-primary-foreground">🚀 Yes</Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">No</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(s.started_at), "dd MMM yyyy")}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={s.plan_id}
                      onValueChange={newPlanId => assignPlan(s.company_id, newPlanId, s.is_early_adopter)}
                    >
                      <SelectTrigger className="w-28 h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {plans.map(p => <SelectItem key={p.id} value={p.id}>{p.display_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
              {/* Companies without subscriptions */}
              {companies.filter(c => !subs.find(s => s.company_id === c.id)).map(c => (
                <TableRow key={c.id} className="bg-muted/30">
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell><span className="text-muted-foreground text-sm">No plan</span></TableCell>
                  <TableCell>—</TableCell>
                  <TableCell>—</TableCell>
                  <TableCell>—</TableCell>
                  <TableCell>
                    <Select onValueChange={planId => assignPlan(c.id, planId, true)}>
                      <SelectTrigger className="w-28 h-8"><SelectValue placeholder="Assign" /></SelectTrigger>
                      <SelectContent>
                        {plans.map(p => <SelectItem key={p.id} value={p.id}>{p.display_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
