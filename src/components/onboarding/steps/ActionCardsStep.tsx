import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Shield, FileText, Landmark, Clock, ChevronRight,
  Sparkles, CheckCircle2, Zap, TrendingUp,
} from "lucide-react";

interface ActionCard {
  icon: any;
  title: string;
  why: string;
  time: string;
  impact: string;
  href: string;
}

interface ActionCardsStepProps {
  companyData: Record<string, any>;
  profileData: Record<string, any>;
  onFinish: () => void;
}

export default function ActionCardsStep({ companyData, profileData, onFinish }: ActionCardsStepProps) {
  const cards = useMemo(() => {
    const actions: ActionCard[] = [];

    if (!profileData.dpiit) {
      actions.push({
        icon: Shield,
        title: "Complete DPIIT Recognition",
        why: "Unlocks 8+ government grants and tax benefits",
        time: "~15 min",
        impact: "+8 grants",
        href: "/settings",
      });
    }

    if (!profileData.gst) {
      actions.push({
        icon: FileText,
        title: "Confirm GST Registration Status",
        why: "Required for 5 matched grant schemes",
        time: "~2 min",
        impact: "+5 schemes",
        href: "/settings",
      });
    }

    actions.push({
      icon: Landmark,
      title: "Upload Last 6 Months Bank Statement",
      why: "Improves readiness score and enables financial health analysis",
      time: "~5 min",
      impact: "+10 readiness",
      href: "/documents",
    });

    if (!profileData.msme) {
      actions.push({
        icon: Zap,
        title: "Register on Udyam (MSME)",
        why: "Opens access to MSME Champions, CGTMSE, and state subsidies",
        time: "~20 min",
        impact: "+6 grants",
        href: "/settings",
      });
    }

    if (!companyData.cin) {
      actions.push({
        icon: FileText,
        title: "Add CIN / Certificate of Incorporation",
        why: "Verifies your company identity and unlocks all features",
        time: "~2 min",
        impact: "Profile verified",
        href: "/settings",
      });
    }

    actions.push({
      icon: TrendingUp,
      title: "Upload Audited P&L for Latest FY",
      why: "Needed for financial readiness assessment and loan eligibility",
      time: "~5 min",
      impact: "+15 readiness",
      href: "/documents",
    });

    return actions.slice(0, 5);
  }, [companyData, profileData]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Your First Actions
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Complete these to boost your capital readiness. We've prioritized by impact.
        </p>
      </div>

      <div className="space-y-3">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <Card key={i} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{card.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{card.why}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <Badge variant="outline" className="text-[10px]">
                        <Clock className="h-3 w-3 mr-1" />{card.time}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {card.impact}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Button onClick={onFinish} className="w-full" size="lg">
        <CheckCircle2 className="h-4 w-4 mr-2" />
        Go to Dashboard
      </Button>
    </div>
  );
}
