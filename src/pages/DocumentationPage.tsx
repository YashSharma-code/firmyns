import { FileText, Presentation, BookOpen, List, Download, Monitor, Shield, Building2, Users, CreditCard } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCompany } from "@/lib/company-context";
import { usePermissions } from "@/lib/permissions";
import { getRoleCategory } from "@/lib/platform-roles";
import PageHeader from "@/components/shared/PageHeader";
import {
  generateSalesPitchPDF,
  generateUserManualPDF,
  generateFeatureReferencePDF,
  generateAllScreensPDF,
  generateVentureProfilePDF,
} from "@/lib/pdf-generator-docs";

interface DocItem {
  title: string;
  description: string;
  icon: any;
  color: string;
  generate?: (name?: string) => void;
  roles: string[]; // 'all', 'startup', 'platform_admin', 'incubator', 'investor'
}

const docs: DocItem[] = [
  // Startup docs
  {
    title: "Sales Pitch",
    description: "A polished overview of the platform's value proposition, modules, multi-role architecture, and key differentiators — ideal for demos and investor conversations.",
    icon: Presentation,
    color: "bg-primary/10 text-primary",
    generate: generateSalesPitchPDF,
    roles: ["startup", "platform_admin"],
  },
  {
    title: "User Manual",
    description: "Step-by-step guide covering navigation, every module, key workflows, and tips — perfect for onboarding new team members.",
    icon: BookOpen,
    color: "bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]",
    generate: generateUserManualPDF,
    roles: ["all"],
  },
  {
    title: "Feature Reference",
    description: "Complete inventory of all features across every module with page locations and classification — useful for technical evaluation and RFP responses.",
    icon: List,
    color: "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]",
    generate: generateFeatureReferencePDF,
    roles: ["startup", "platform_admin"],
  },
  {
    title: "All Screens Guide",
    description: "Comprehensive documentation of every page, tab, sub-view, dialog, and widget in the application — with routes, descriptions, and UI element inventories.",
    icon: Monitor,
    color: "bg-[hsl(var(--accent))]/10 text-accent-foreground",
    generate: generateAllScreensPDF,
    roles: ["startup", "platform_admin"],
  },
  {
    title: "Venture Profile",
    description: "Your startup's problem, solution, technology, market, and impact narrative — auto-populated from Governance → Tech & IP. Used by grant matching and DD reports.",
    icon: FileText,
    color: "bg-primary/10 text-primary",
    generate: generateVentureProfilePDF,
    roles: ["startup"],
  },
  // Platform admin docs
  {
    title: "Platform Admin Guide",
    description: "Complete guide for platform owners — managing startups, user approvals, subscription plans, credit system, stakeholder registrations, and audit logs.",
    icon: Shield,
    color: "bg-destructive/10 text-destructive",
    roles: ["platform_admin"],
  },
  {
    title: "Subscription & Billing Model",
    description: "Detailed breakdown of the hybrid pricing model — Starter/Growth/Scale/Enterprise tiers, credit system, daily/monthly allocation, and overage pricing.",
    icon: CreditCard,
    color: "bg-primary/10 text-primary",
    roles: ["platform_admin"],
  },
  // Incubator docs
  {
    title: "Incubator Dashboard Guide",
    description: "How to use the portfolio overview, review startup metrics, track milestones, and manage programs as an incubation centre administrator.",
    icon: Building2,
    color: "bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]",
    roles: ["incubator"],
  },
  // Investor docs
  {
    title: "Investor Access Guide",
    description: "Understanding data rooms, consented metrics, startup discovery, and how to request access to startup data through the platform.",
    icon: Users,
    color: "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]",
    roles: ["investor", "funding_agency"],
  },
];

export default function DocumentationPage() {
  const { company } = useCompany();
  const { role } = usePermissions();
  const category = getRoleCategory(role);

  const filteredDocs = docs.filter(doc =>
    doc.roles.includes("all") || doc.roles.includes(category)
  );

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Platform Documentation"
        description="Guides and references tailored to your role"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredDocs.map((doc) => {
          const Icon = doc.icon;
          return (
            <Card key={doc.title} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${doc.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-base">{doc.title}</CardTitle>
                  </div>
                  {doc.roles.length === 1 && doc.roles[0] !== "all" && (
                    <Badge variant="outline" className="text-xs capitalize">{doc.roles[0].replace("_", " ")}</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <CardDescription className="text-sm">
                  {doc.description}
                </CardDescription>
                {doc.generate ? (
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => doc.generate?.(company?.name)}
                  >
                    <Download className="h-4 w-4" />
                    Generate PDF
                  </Button>
                ) : (
                  <Button variant="outline" className="w-full gap-2" disabled>
                    <FileText className="h-4 w-4" />
                    Coming Soon
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="rounded-lg border border-muted bg-muted/30 px-4 py-3">
        <p className="text-xs text-muted-foreground">
          <FileText className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
          Documents open in a new tab with the browser's print dialog. Select <strong>"Save as PDF"</strong> to download.
          Your company name is automatically included when available.
        </p>
      </div>
    </div>
  );
}
