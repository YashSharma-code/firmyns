import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TabSkeleton } from "@/components/shared/PageSkeleton";
import {
  ShieldCheck,
  Lock,
  Database,
  Eye,
  FileCheck,
  Server,
  KeyRound,
  Clock,
  Globe,
  CheckCircle2,
  Construction,
  ScrollText,
} from "lucide-react";

const ConsentHistory = lazy(() => import("./ConsentHistory"));
const DPDPACompliancePanel = lazy(() => import("@/components/settings/DPDPACompliancePanel"));

const PRACTICES = [
  {
    icon: Lock,
    title: "Encryption",
    items: [
      "All data encrypted in transit (TLS 1.2+)",
      "Database encryption at rest (AES-256)",
      "Signed, time-expiring URLs for document access",
    ],
  },
  {
    icon: KeyRound,
    title: "Authentication & Access",
    items: [
      "Email verification required for all accounts",
      "Session timeout on inactivity",
      "Role-based access control (RBAC)",
      "Row-Level Security at database layer",
    ],
  },
  {
    icon: Database,
    title: "Data Isolation",
    items: [
      "Multi-tenant architecture with strict company-level isolation",
      "Database-enforced RLS on every table",
      "No cross-company data leakage possible",
    ],
  },
  {
    icon: Eye,
    title: "Audit & Transparency",
    items: [
      "Field-level change tracking with old/new values",
      "Immutable audit logs with IP tracking",
      "Document access logging for data rooms",
      "Consent records with timestamp + user agent",
    ],
  },
  {
    icon: FileCheck,
    title: "Data Protection (DPDPA 2023)",
    items: [
      "Consent-based onboarding with versioned policies",
      "Data Principal rights: access, correction, erasure",
      "Module-level data sharing consents (revocable)",
      "Designated Grievance Officer",
      "Soft-delete with configurable retention windows",
      "Automated data purge after retention period",
    ],
  },
  {
    icon: Server,
    title: "Infrastructure & Incident Response",
    items: [
      "Hosted on enterprise-grade cloud infrastructure",
      "Rate limiting on all API endpoints",
      "Secret key protection for backend functions",
      "Automated backups with point-in-time recovery",
      "CERT-In compliant incident reporting (6-hour SLA)",
      "Content Security Policy (CSP) enforced",
    ],
  },
];

const CERTIFICATIONS = [
  { name: "DPDPA Self-Assessment", status: "in_progress", target: "Q2 2026" },
  { name: "ISO 27001", status: "planned", target: "Q4 2026" },
  { name: "SOC 2 Type I", status: "planned", target: "Q1 2027" },
  { name: "MeitY Empanelment", status: "evaluating", target: "TBD" },
];

const COMPLIANCE_AREAS = [
  { label: "IT Act 2000", status: "compliant" },
  { label: "DPDPA 2023", status: "in_progress" },
  { label: "IT Rules 2011", status: "compliant" },
  { label: "GST Compliance", status: "compliant" },
  { label: "MCA/ROC Filings", status: "compliant" },
  { label: "TDS/PF/ESI", status: "compliant" },
];

export default function TrustSecurity() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "security";

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Trust & Security"
        description="How we protect your data, consent management, and our certification roadmap."
      />

      <Tabs value={tab} onValueChange={(v) => setSearchParams({ tab: v })} className="mt-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="security" className="gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Security Practices
          </TabsTrigger>
          <TabsTrigger value="consent" className="gap-1.5">
            <ScrollText className="h-3.5 w-3.5" /> Consent & Privacy
          </TabsTrigger>
        </TabsList>

        <TabsContent value="security" className="space-y-8 mt-4">
          {/* Security Practices */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRACTICES.map((p) => (
              <Card key={p.title}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <p.icon className="h-4 w-4 text-primary" />
                    {p.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {p.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Indian Regulatory Compliance */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                Indian Regulatory Compliance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {COMPLIANCE_AREAS.map((c) => (
                  <Badge
                    key={c.label}
                    variant={c.status === "compliant" ? "default" : "secondary"}
                    className="gap-1.5"
                  >
                    {c.status === "compliant" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {c.label}
                    {c.status !== "compliant" && (
                      <span className="text-xs opacity-70">• In Progress</span>
                    )}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Certification Roadmap */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Certification Roadmap
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {CERTIFICATIONS.map((cert) => (
                  <div key={cert.name} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div className="flex items-center gap-3">
                      {cert.status === "in_progress" ? (
                        <Construction className="h-4 w-4 text-warning" />
                      ) : (
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{cert.name}</p>
                        <p className="text-xs text-muted-foreground">Target: {cert.target}</p>
                      </div>
                    </div>
                    <Badge variant={cert.status === "in_progress" ? "default" : "outline"} className="capitalize text-xs">
                      {cert.status.replace("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Vulnerability Disclosure */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Responsible Disclosure</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                If you discover a security vulnerability, please report it responsibly to{" "}
                <span className="font-medium text-foreground">security@firmyn.com</span>.
                We commit to acknowledging reports within 48 hours and providing a resolution timeline within 7 business days.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <Suspense fallback={<TabSkeleton />}>
          <TabsContent value="consent" className="space-y-6 mt-4">
            <ConsentHistory />
            <DPDPACompliancePanel />
          </TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}
