import { useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  Search, Building2, IndianRupee, FolderKanban, FileText,
  BarChart3, Settings, Zap, Shield, Users, Landmark, Receipt,
  Upload, BookOpen, HelpCircle, MessageSquareText,
} from "lucide-react";

interface HelpArticle {
  id: string;
  title: string;
  content: string;
  module: string;
  tags: string[];
}

const MODULES = [
  { key: "getting-started", label: "Getting Started", icon: Zap, color: "bg-primary/10 text-primary" },
  { key: "money", label: "Money", icon: IndianRupee, color: "bg-chart-2/10 text-chart-2" },
  { key: "projects", label: "Projects & Grants", icon: FolderKanban, color: "bg-chart-4/10 text-chart-4" },
  { key: "documents", label: "Documents", icon: FileText, color: "bg-warning/10 text-warning" },
  { key: "reports", label: "Reports", icon: BarChart3, color: "bg-chart-1/10 text-chart-1" },
  { key: "compliance", label: "Compliance", icon: Shield, color: "bg-destructive/10 text-destructive" },
  { key: "settings", label: "Settings", icon: Settings, color: "bg-muted-foreground/10 text-muted-foreground" },
  { key: "faq", label: "FAQ", icon: HelpCircle, color: "bg-accent/10 text-accent" },
];

const ARTICLES: HelpArticle[] = [
  // Getting Started
  { id: "gs-1", module: "getting-started", title: "Setting up your company", tags: ["onboarding", "cin", "pan", "setup"], content: "1. Enter your CIN or PAN in the onboarding wizard to auto-fetch company details.\n2. Complete the Profile Enrichment step (sector, revenue band, team size, registrations).\n3. Review your Capital Readiness Snapshot.\n4. Complete the suggested First Actions to boost your readiness score.\n\nIf you don't have a CIN, you can enter details manually. Your profile will be marked 'Unverified' until a CIN is added." },
  { id: "gs-2", module: "getting-started", title: "Understanding the Today dashboard", tags: ["dashboard", "actions", "overview"], content: "The Today page shows:\n- **Financial summary**: Bank balance, operational runway, and grant utilization.\n- **Action items**: Grouped by category (payments, filings, documents, approvals, milestones).\n- **AI Insights**: Automated recommendations from Firmyn AI.\n- **Tasks**: Auto-generated obligations that need your attention.\n\nEach card is clickable and takes you to the relevant module." },
  { id: "gs-3", module: "getting-started", title: "Navigating the platform", tags: ["navigation", "sidebar", "menu"], content: "The sidebar has 6 main sections:\n- **Today**: Your daily dashboard with action items.\n- **Money**: All financial operations (expenses, sales, banking, TDS, assets).\n- **Projects**: Grant/incubation project management with milestones.\n- **Documents**: Upload center and document management.\n- **Reports**: Compliance, readiness, grant radar, and financial reports.\n- **Settings**: Company profile, payroll, cap table, board meetings." },

  // Money
  { id: "m-1", module: "money", title: "Recording expenses", tags: ["expense", "payment", "money out"], content: "1. Go to Money → Spend → Expenses.\n2. Click 'Record Money' → select 'Money Out'.\n3. Enter amount, payee, date, and category.\n4. Optionally link to a project and attach a receipt.\n5. Click Save.\n\nExpenses are auto-linked to TDS calculations if the vendor has TDS settings configured." },
  { id: "m-2", module: "money", title: "Creating GST invoices", tags: ["invoice", "gst", "sales", "billing"], content: "1. Go to Money → Earn → Sales.\n2. Click 'Create Invoice'.\n3. Select project, customer, and enter invoice number.\n4. Add line items with HSN/SAC codes, quantities, rates, and GST rates.\n5. The system auto-calculates CGST/SGST or IGST based on Place of Supply.\n6. Toggle TDS if applicable — select section and rate.\n7. Click Create Invoice.\n\nYou can download the invoice as a PDF from the invoices table." },
  { id: "m-3", module: "money", title: "E-way Bill tracking", tags: ["eway", "transport", "logistics"], content: "For invoices involving goods transport (value > ₹50,000):\n1. Go to the Invoices table.\n2. Click the truck icon next to any invoice.\n3. Enter E-way Bill number, generation date, validity, vehicle number, and distance.\n4. Save to link the E-way Bill to the invoice.\n\nThe system tracks bill status and can alert you before expiry." },
  { id: "m-4", module: "money", title: "Bank reconciliation", tags: ["bank", "reconciliation", "matching"], content: "1. Go to Money → Track → Banking.\n2. Upload your bank statement (CSV/PDF).\n3. The system matches bank transactions with recorded expenses and invoices.\n4. Review and confirm matches.\n5. Flag discrepancies for investigation." },
  { id: "m-5", module: "money", title: "TDS management", tags: ["tds", "tax", "deduction"], content: "TDS is automatically tracked when:\n- A vendor has TDS settings (section, rate) configured in Contacts.\n- Payments are recorded against expenses linked to that vendor.\n\nView the TDS ledger under Money → Track → TDS to see:\n- Deductions by quarter and section.\n- Pending vs. deposited amounts.\n- Filing reminders in the compliance calendar." },
  { id: "m-6", module: "money", title: "How do I add a transaction?", tags: ["transaction", "add", "record", "quick"], content: "There are multiple ways to add a transaction:\n\n1. **Record Money button**: Click 'Record Money' on the Money page → choose 'Money In' or 'Money Out' → fill details → Save.\n2. **Bank statement upload**: Upload a CSV/PDF bank statement on the Money page to auto-import transactions.\n3. **Screenshot import**: Use 'Import Screenshot' to snap a UPI/bank payment and auto-extract details.\n4. **Bulk CSV import**: Use the Advanced → Import option to upload multiple transactions at once.\n\nAll transactions appear in the Activity feed and can be linked to projects for grant tracking." },

  // Projects
  { id: "p-1", module: "projects", title: "Creating a project", tags: ["project", "grant", "incubation"], content: "1. Go to Projects and click 'New Project'.\n2. Enter project name, grant/program details, and timeline.\n3. Set up budget heads and milestones.\n4. Link tranches for phased funding.\n\nAll expenses, documents, and milestones will be linked to this project for compliance reporting." },
  { id: "p-2", module: "projects", title: "Managing milestones", tags: ["milestone", "deliverable", "tracking"], content: "1. Open a project workspace.\n2. Go to the Milestones tab.\n3. Add milestones with titles, due dates, and completion criteria.\n4. Update progress as deliverables are completed.\n5. Upload proof documents for each milestone.\n\nOverdue milestones appear as alerts on your Today dashboard." },
  { id: "p-3", module: "projects", title: "UC/SOE reports", tags: ["utilization", "certificate", "soe"], content: "Utilization Certificates (UC) and Statement of Expenditure (SOE) are generated from:\n- Tranche receipts and expenditure data.\n- Budget head allocations and actual spend.\n\nGo to the UC/SOE tab in any project workspace to generate and download these reports.\n\n**What is a UC?** A Utilization Certificate is a mandatory document submitted to funding agencies (like DST, BIRAC, or state incubators) to certify that grant money was spent as sanctioned.\n\n**What is an SOE?** A Statement of Expenditure is the detailed breakdown of all expenses charged against a grant, listed by date, vendor, and budget head." },

  // Documents
  { id: "d-1", module: "documents", title: "Uploading documents", tags: ["upload", "receipt", "file"], content: "1. Go to Documents or use the Upload Center.\n2. Drag and drop files or click to browse.\n3. Select the document category (financial, legal, compliance, etc.).\n4. Optionally link to an entity (expense, invoice, project).\n5. Add expiry dates for documents that need renewal.\n\nSupported formats: PDF, images (JPG/PNG), Excel, Word." },
  { id: "d-2", module: "documents", title: "Document expiry tracking", tags: ["expiry", "renewal", "alert"], content: "Documents with expiry dates are tracked automatically:\n- 30-day advance reminders are created as tasks.\n- Urgent alerts appear for documents expiring within 7 days.\n- Expired documents are flagged on the dashboard.\n\nSet expiry dates when uploading to enable this tracking." },

  // Reports
  { id: "r-1", module: "reports", title: "Readiness Score", tags: ["readiness", "score", "assessment"], content: "The Readiness Score evaluates your company across 4 dimensions:\n- **Compliance** (30 pts): GST, CIN verification, filing status.\n- **Documentation** (25 pts): DPIIT, MSME, uploaded documents.\n- **Financial Hygiene** (25 pts): Revenue tracking, GST compliance.\n- **Grant Eligibility** (20 pts): Sector alignment, registrations.\n\nComplete suggested actions to improve your score." },
  { id: "r-2", module: "reports", title: "Grant Radar", tags: ["grant", "matching", "eligibility"], content: "Grant Radar automatically matches your company profile against available grant schemes.\n- Matches are scored based on sector, stage, registrations, and eligibility criteria.\n- View detailed eligibility gaps for each scheme.\n- Save interesting grants and track application status.\n\nUpdate your company profile to improve match accuracy." },

  // Compliance
  { id: "c-1", module: "compliance", title: "Compliance calendar", tags: ["filing", "deadline", "calendar"], content: "The compliance calendar is auto-generated based on your entity type and registrations:\n- **GST**: GSTR-1 (11th), GSTR-3B (20th) monthly.\n- **TDS**: Quarterly returns.\n- **MCA/ROC**: Annual filings (AOC-4, MGT-7).\n- **PF/ESI**: Monthly contributions (if employees > 5).\n\nMark items as completed and upload proof documents." },

  // Settings
  { id: "s-1", module: "settings", title: "Company profile", tags: ["company", "profile", "branding"], content: "Update your company details under Settings → Company:\n- Legal name, CIN, PAN, GSTIN.\n- Registered and corporate addresses.\n- Logo upload for invoices and reports.\n- Entity type and registration state.\n\nChanges are tracked in the audit log." },
  { id: "s-2", module: "settings", title: "Team & permissions", tags: ["team", "roles", "access"], content: "Manage team access under Settings → Company → Team:\n- Invite members by email.\n- Assign roles: Admin, Founder, Finance, HR, Viewer.\n- Each role has specific module access permissions.\n\nAdmins can manage all modules; Viewers have read-only access." },
  { id: "s-3", module: "settings", title: "Consent & Privacy", tags: ["consent", "privacy", "gdpr", "policy"], content: "Under Settings → Consent & Privacy:\n- View and accept required policies (Terms, Privacy, Data Retention, Data Sharing).\n- Review your consent history with timestamps.\n- Policies are versioned — you'll be prompted when updates are available.\n\nAll consent actions are logged with IP address and timestamp." },

  // FAQ — new placeholder articles
  { id: "faq-1", module: "faq", title: "How do I add a transaction?", tags: ["transaction", "money", "quick start"], content: "Go to **Money** and click **Record Money**. Choose 'Money In' (revenue) or 'Money Out' (expense), fill in amount, party, date, and category. Optionally link to a project and attach a receipt.\n\nYou can also upload a bank statement (CSV/PDF) to auto-import transactions, or use Screenshot Import to snap a UPI payment." },
  { id: "faq-2", module: "faq", title: "What is a UC/SOE?", tags: ["uc", "soe", "utilization certificate", "grant"], content: "**UC (Utilization Certificate)** is a mandatory document submitted to funding agencies certifying that grant funds were spent as sanctioned. It includes total sanctioned amount, utilized amount, and unspent balance.\n\n**SOE (Statement of Expenditure)** is the detailed breakdown of all expenses charged against a grant — listed by date, vendor, budget head, and voucher reference.\n\nBoth can be generated automatically from the UC/SOE tab in any project workspace." },
  { id: "faq-3", module: "faq", title: "How do I invite my CA or team member?", tags: ["invite", "team", "ca", "access"], content: "Go to **Settings → Access** and click **Invite Users**. Enter the email address(es) and select a role:\n- **Founder/Admin**: Full access to all modules.\n- **Finance/Accountant**: Access to Money, Reports, and Documents.\n- **Viewer**: Read-only access across the platform.\n\nInvited users receive an email with a link to join your company workspace." },
  { id: "faq-4", module: "faq", title: "How is my compliance calendar generated?", tags: ["compliance", "calendar", "auto", "filing"], content: "When you set up your **Compliance Profile** (Settings → Company → Compliance Profile), Firmyn seeds your calendar based on:\n- **Entity type** (Private Ltd, LLP, Partnership, etc.)\n- **GST registration** status\n- **Employee count** (for PF/ESI obligations)\n- **State** (for Professional Tax)\n\nThe system generates 12 months of deadlines with due dates calculated per Indian regulatory rules." },
  { id: "faq-5", module: "faq", title: "How do I track grant utilization?", tags: ["grant", "utilization", "tranche", "project"], content: "1. Create a **Project** linked to your grant.\n2. Add **tranches** with received amounts.\n3. When recording expenses, link them to the project.\n4. The **Grant Utilization** widget on the Money page and Today dashboard shows real-time utilization percentage.\n5. Generate UC/SOE reports from the project workspace.\n\nThe system warns you when utilization exceeds 80% or when milestones are overdue." },
  { id: "faq-6", module: "faq", title: "What does the Readiness Score measure?", tags: ["readiness", "score", "investor", "assessment"], content: "The Readiness Score evaluates your startup across:\n- **Compliance (30%)**: Filing status, CIN/GSTIN verification.\n- **Documentation (25%)**: Key documents like DPIIT certificate, MSME registration.\n- **Financial Hygiene (25%)**: Revenue tracking, bank reconciliation status.\n- **Grant Eligibility (20%)**: Sector alignment, required registrations.\n\nA higher score improves your chances with investors and grant agencies." },
  { id: "faq-7", module: "faq", title: "Can I export my data?", tags: ["export", "csv", "pdf", "download"], content: "Yes! You can export data in multiple formats:\n- **CSV**: Available for compliance calendar, transactions, vendor lists, and employee data.\n- **PDF**: Available for invoices, payslips, UC/SOE reports, compliance calendar, and financial statements.\n- **Print**: Most reports have a 'Print' button that opens a formatted print view.\n\nLook for the Download/Export buttons on each module page." },
  { id: "faq-8", module: "faq", title: "How do I switch between projects?", tags: ["project", "scope", "filter"], content: "On the **Money** page, use the **Project Scope** dropdown at the top right to filter all financial data by a specific project. This shows only expenses, invoices, and utilization for that project.\n\nSelect 'Overall' to see company-wide financials." },
];

export default function HelpCenter() {
  const [search, setSearch] = useState("");
  const [activeModule, setActiveModule] = useState<string | null>(null);

  const filtered = ARTICLES.filter(a => {
    const matchesModule = !activeModule || a.module === activeModule;
    const matchesSearch = !search || 
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.tags.some(t => t.toLowerCase().includes(search.toLowerCase())) ||
      a.content.toLowerCase().includes(search.toLowerCase());
    return matchesModule && matchesSearch;
  });

  const groupedByModule = MODULES.map(m => ({
    ...m,
    articles: filtered.filter(a => a.module === m.key),
  })).filter(m => m.articles.length > 0);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Help Center" description="Learn how to use Firmyn — search or browse by module" />

      {/* Search */}
      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search help articles… e.g. 'how to add transaction', 'UC/SOE'"
          className="pl-10"
        />
      </div>

      {/* Module filter chips */}
      <div className="flex gap-1.5 mb-5 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveModule(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors shrink-0 ${
            !activeModule ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
          }`}
        >
          All
        </button>
        {MODULES.map(m => (
          <button
            key={m.key}
            onClick={() => setActiveModule(activeModule === m.key ? null : m.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5 ${
              activeModule === m.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
            }`}
          >
            <m.icon className="h-3 w-3" />
            {m.label}
          </button>
        ))}
      </div>

      {/* Articles */}
      {groupedByModule.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No articles found. Try a different search term.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {groupedByModule.map(module => (
            <Card key={module.key}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <div className={`flex h-6 w-6 items-center justify-center rounded-md ${module.color}`}>
                    <module.icon className="h-3.5 w-3.5" />
                  </div>
                  {module.label}
                  <Badge variant="secondary" className="ml-auto text-[10px]">{module.articles.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Accordion type="multiple">
                  {module.articles.map(article => (
                    <AccordionItem key={article.id} value={article.id}>
                      <AccordionTrigger className="text-sm font-medium text-left py-3">
                        {article.title}
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="prose prose-sm max-w-none text-muted-foreground">
                          {article.content.split("\n").map((line, i) => {
                            if (line.startsWith("- **")) {
                              const parts = line.match(/- \*\*(.+?)\*\*:?\s*(.*)/);
                              if (parts) return <p key={i} className="ml-4 my-1"><strong className="text-foreground">{parts[1]}</strong>: {parts[2]}</p>;
                            }
                            if (line.match(/^\d+\./)) {
                              return <p key={i} className="ml-4 my-0.5">{line}</p>;
                            }
                            if (line.startsWith("- ")) {
                              return <p key={i} className="ml-4 my-0.5">• {line.slice(2)}</p>;
                            }
                            if (!line.trim()) return <br key={i} />;
                            return <p key={i} className="my-1">{line}</p>;
                          })}
                        </div>
                        <div className="flex gap-1 mt-3">
                          {article.tags.map(t => (
                            <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Contact / Firmyn AI CTA */}
      <Card className="mt-6 border-primary/20">
        <CardContent className="py-6 text-center">
          <MessageSquareText className="h-8 w-8 text-primary mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-foreground">Can't find what you're looking for?</h3>
          <p className="text-xs text-muted-foreground mt-1 mb-3">Ask Firmyn AI — it knows your company data and can answer contextual questions.</p>
          <a href="/ask-firmyn" className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
            <MessageSquareText className="h-3.5 w-3.5" /> Open Firmyn AI Chat
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
