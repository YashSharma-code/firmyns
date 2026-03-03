/**
 * Documentation PDF generators — Sales Pitch, User Manual, Feature Reference.
 * Uses the browser print dialog approach (Save as PDF).
 */

const docStyles = `
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px 50px; color: #1a1a1a; font-size: 13px; line-height: 1.6; }
  h1 { font-size: 26px; margin-bottom: 6px; color: #111; }
  h2 { font-size: 18px; color: #1a1a1a; margin-top: 28px; margin-bottom: 8px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; }
  h3 { font-size: 14px; color: #374151; margin-top: 16px; margin-bottom: 4px; }
  p { margin: 4px 0; }
  ul { padding-left: 20px; margin: 6px 0; }
  li { margin: 3px 0; }
  .subtitle { color: #6b7280; font-size: 14px; margin-bottom: 20px; }
  .hero-box { background: linear-gradient(135deg, #1e293b, #334155); color: #fff; padding: 32px 28px; border-radius: 8px; margin-bottom: 24px; }
  .hero-box h1 { color: #fff; font-size: 28px; margin-bottom: 4px; }
  .hero-box p { color: #cbd5e1; }
  .feature-card { border: 1px solid #e5e7eb; border-radius: 6px; padding: 14px 16px; margin: 8px 0; page-break-inside: avoid; }
  .feature-card h3 { margin-top: 0; color: #111827; }
  .feature-card p { color: #4b5563; font-size: 12px; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 600; margin-right: 4px; }
  .badge-core { background: #dbeafe; color: #1e40af; }
  .badge-advanced { background: #fef3c7; color: #92400e; }
  .badge-ai { background: #ede9fe; color: #6d28d9; }
  .two-col { display: flex; gap: 16px; flex-wrap: wrap; }
  .two-col > div { flex: 1; min-width: 240px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 12px; }
  th, td { border: 1px solid #e5e7eb; padding: 6px 10px; text-align: left; }
  th { background: #f9fafb; font-weight: 600; }
  .page-break { page-break-before: always; }
  .toc a { color: #2563eb; text-decoration: none; }
  .toc li { margin: 5px 0; }
  .footer { margin-top: 40px; padding-top: 12px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 11px; text-align: center; }
  @media print { body { margin: 20px 30px; } .hero-box { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
`;

function openPrint(html: string, title: string) {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>${docStyles}</style></head><body>${html}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 600);
}

const PLATFORM_NAME = "Firmyn";
const TAGLINE = "The Operational Memory Layer for Startups";
const TODAY = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });

// ─── Module definitions ──────────────────────────────────────────

interface Module {
  name: string;
  page: string;
  badge: "core" | "advanced" | "ai";
  salesPitch: string;
  manualDesc: string;
  features: string[];
  subModules?: { name: string; desc: string }[];
}

const MODULES: Module[] = [
  {
    name: "Today — Action Center",
    page: "Today (Home)",
    badge: "core",
    salesPitch: "A single daily dashboard that surfaces what matters most — overdue compliance, pending approvals, upcoming milestones, and AI-driven alerts — so founders never miss a critical deadline.",
    manualDesc: "Your personalized daily command center. It aggregates pending tasks, upcoming compliance deadlines, recent activity, and smart alerts into a single view. Use the Quick Actions bar to jump straight to common workflows like recording expenses or uploading documents.",
    features: [
      "Greeting banner with time-aware context",
      "Quick Actions — one-tap shortcuts to Record Expense, Upload Document, New Project, Generate Report",
      "Start Here Checklist — guided onboarding progress tracker",
      "My Actions panel — pending approvals and tasks",
      "Smart Alerts — proactive notifications for overdue items",
      "AI Insight Panel — contextual tips powered by Firmyn AI",
      "Module Completion Bar — visual progress across all modules",
    ],
  },
  {
    name: "Money — Financial Hub",
    page: "Money",
    badge: "core",
    salesPitch: "Replaces spreadsheets and multiple accounting tools with a founder-friendly unified financial feed. Every rupee in or out is tracked, tagged to projects, and audit-ready with a unique Transaction ID.",
    manualDesc: "The Money page is your central financial nerve center. It shows a real-time Activity Feed of all income and expenses, stat cards for Cash Balance, Net P&L (including depreciation), Cash Flow, and Pending Payables. Use the Project Scope selector to filter by project.",
    features: [
      "Unified Activity Feed with four smart filters: All, Money In, Money Out, Needs Action",
      "Transaction ID column for precise audit trail (first 8 chars of UUID)",
      "Record Money dialog — capture income/expenses with project & grant linking",
      "Auto-detection of active grants for tranche-level utilization tracking",
      "Bank Statement upload (CSV/Excel/PDF) with AI-powered parsing",
      "Screenshot Import — snap a UPI/bank screenshot for instant data entry",
      "Grant Utilization Summary — real-time tranche-wise spend tracking",
      "Smart Alerts — missing receipts, unreconciled transactions, overdue payments",
      "Project Scope selector — filter all financials by project",
      "Cost Center fallbacks — General & Admin, Overheads, Marketing when no project applies",
    ],
    subModules: [
      { name: "Procurement & POs", desc: "Purchase requests, comparative statements, vendor quotes, and purchase order tracking with policy-driven approval workflows." },
      { name: "Vendors", desc: "Vendor master with TDS configuration, MSME flags, PAN/GSTIN validation, and payment acknowledgement tracking." },
      { name: "Banking & Reconciliation", desc: "Bank account management, transaction matching with book entries, and reconciliation status dashboard." },
      { name: "TDS & Compliance", desc: "Section-wise TDS tracking, challan management, and quarterly return preparation." },
      { name: "Assets", desc: "Fixed asset register with straight-line depreciation, custodian tracking, warranty alerts, and net book value computation." },
    ],
  },
  {
    name: "Projects & Grants",
    page: "Projects & Grants",
    badge: "core",
    salesPitch: "Full lifecycle management for funded projects — from grant sanction to utilization certificate. Track milestones, tranches, procurement, and compliance in a single workspace per project.",
    manualDesc: "The Projects page lists all your projects with status, budget, and type. Click any project to enter its dedicated Workspace with tabs for Dashboard, Founder View, Milestones, Procurement, Transactions, UC & SOE (for grant-funded projects), Compliance, Documents, and Audit Log.",
    features: [
      "Project creation wizard with budget, timeline, and funding source",
      "Project Workspace with 9 dedicated tabs",
      "Dashboard tab — KPIs, fund received vs. utilized, burn rate",
      "Founder View — narrative progress tracker",
      "Milestones — deliverable tracking with status and dates",
      "Procurement — project-specific purchase orders and vendor quotes",
      "Transactions — project-scoped financial ledger",
      "UC & SOE — Utilization Certificate and Statement of Expenditure generation",
      "Compliance — project-level regulatory checklist",
      "Documents — project-linked document repository",
      "Audit Log — timestamped change history for every field",
      "Tranche Utilization Widget — visual spend vs. received per tranche",
    ],
  },
  {
    name: "Documents Hub",
    page: "Documents",
    badge: "core",
    salesPitch: "A structured, searchable document vault with 55+ classification types, automatic expiry tracking, and a built-in Data Room for investor due diligence.",
    manualDesc: "Upload and manage all business documents in one place. Documents are auto-classified into functional groups (Legal, Financial, HR, Compliance, etc.) and linked to relevant modules. The Data Room tab lets you control which documents are visible to investors.",
    features: [
      "55+ document classifications across functional groups",
      "Drag-and-drop upload with bulk import",
      "Auto-linking to projects, expenses, and compliance items",
      "Expiry tracking with 30-day and 7-day renewal alerts",
      "Data Room — investor-facing document access controls",
      "Search and filter by type, project, date, and status",
      "Document preview and download",
    ],
  },
  {
    name: "Reports & Intelligence",
    page: "Reports",
    badge: "core",
    salesPitch: "Auto-generated financial statements, readiness scores, and grant-matching intelligence — all derived from your live operational data. No manual report building required.",
    manualDesc: "Access pre-built reports generated from your live data. Includes P&L, Balance Sheet, Trial Balance, Grant Utilization dashboards, Investment Readiness Score, Technology Due Diligence, Loan Readiness, and the Grant Radar for discovering matching government schemes.",
    features: [
      "Profit & Loss statement (accrual basis with depreciation)",
      "Balance Sheet with asset net book values",
      "Trial Balance",
      "Grant Utilization dashboard across all projects",
      "Investment Readiness Score with weighted scoring",
      "Technology Due Diligence checklist",
      "Loan Readiness assessment",
      "Data Quality health check",
      "Grant Radar — AI-powered scheme matching based on company profile",
      "Grant Catalog with detailed eligibility information",
      "Saved Grants for tracking application progress",
      "Portfolio Report for multi-project overview",
    ],
  },
  {
    name: "People & Payroll",
    page: "People & Payroll",
    badge: "core",
    salesPitch: "End-to-end employee lifecycle management with compliant Indian payroll processing — PF, ESI, Professional Tax, and TDS computed automatically.",
    manualDesc: "Manage your team from onboarding to payroll. Add employees with designation, department, CTC breakdown, and statutory details. Run monthly payroll with automatic computation of PF, ESI, Professional Tax, and TDS. Generate payslips as printable PDFs.",
    features: [
      "Employee master with personal, professional, and statutory details",
      "CTC structure — Basic, HRA, Special Allowance breakdown",
      "Monthly payroll run with auto-computed deductions",
      "PF, ESI, Professional Tax, TDS calculation",
      "Payslip PDF generation",
      "Project-wise payroll cost allocation",
      "Reimbursement and travel expense tracking",
    ],
  },
  {
    name: "Governance Hub",
    page: "Governance",
    badge: "core",
    salesPitch: "A single view for board meetings, compliance calendar, risk & contracts, and IP management — ensuring no statutory obligation is overlooked.",
    manualDesc: "The Governance page is a tabbed hub consolidating all statutory, board, and IP obligations. Track board meeting schedules and minutes, monitor your 12-month compliance calendar, manage contracts and risk assessments, and maintain your IP and license registry.",
    features: [
      "Board Meetings — schedule, agenda, attendees, minutes, and resolution tracking",
      "Compliance Calendar — auto-seeded 12-month regulatory checklist based on entity type",
      "Risk & Contracts — contract registry with renewal alerts, NDA tracking, and risk heatmap",
      "Licenses & Tech IP — innovation assets, patents, trademarks, and license management",
      "Venture Profile — structured problem/solution/technology/market narrative used by grant matching, DD reports, and investor data rooms",
    ],
  },
  {
    name: "Ownership & Cap Table",
    page: "Ownership",
    badge: "advanced",
    salesPitch: "Visualize your cap table, track funding rounds, model dilution scenarios, and manage convertible instruments — all in real time as your ownership structure evolves.",
    manualDesc: "The Ownership page provides a complete view of your company's equity structure. See the current cap table with shareholding percentages, track funding rounds with pre/post-money valuations, manage convertible notes and SAFEs, and view an ownership timeline.",
    features: [
      "Cap Table visualization with shareholding percentages",
      "Funding Rounds — pre-money, post-money, price per share",
      "Convertible Instruments — SAFE, CCD, note tracking with conversion triggers",
      "Non-Dilutive Funding — grants and loans separate from equity",
      "Advisors — ESOP and advisory share tracking",
      "Ownership Timeline — historical equity evolution",
    ],
  },
  {
    name: "Ask Firmyn — AI Assistant",
    page: "Ask Firmyn",
    badge: "ai",
    salesPitch: "A context-aware AI assistant trained on your company's data. Ask questions about compliance deadlines, financial metrics, grant eligibility, or get plain-English explanations of complex regulatory requirements.",
    manualDesc: "Ask Firmyn is your AI-powered assistant. Type any question about your company's finances, compliance status, grant eligibility, or operational metrics. Firmyn uses your live data to provide contextual, accurate answers.",
    features: [
      "Natural language queries about company data",
      "Compliance deadline lookups",
      "Financial metric explanations",
      "Grant eligibility assessment",
      "Regulatory requirement summaries",
      "Context-aware responses using live operational data",
    ],
  },
  {
    name: "Settings & Configuration",
    page: "Settings",
    badge: "core",
    salesPitch: "Company profile, team access control with role-based permissions, multi-location GST management, notification preferences, and compliance profile configuration.",
    manualDesc: "Configure your company profile (CIN, PAN, GSTIN, entity type), manage team members with role-based access (Admin, Founder, Accountant, HR, Viewer, etc.), set up multi-location business addresses with GST details, and customize notification preferences.",
    features: [
      "Company profile — CIN verification, PAN, GSTIN, entity type",
      "Team Access — invite members with role-based permissions",
      "Business Locations — multi-branch with state-wise GST configuration",
      "Notification Settings — email and in-app alert preferences",
      "Compliance Profile Wizard — auto-seed obligations based on entity type",
      "Consent History — policy acceptance audit trail",
    ],
  },
  {
    name: "Launch Checklist",
    page: "Launch Checklist",
    badge: "core",
    salesPitch: "A guided pre-onboarding checklist that ensures administrators verify platform readiness before going live — covering company setup, team invitations, compliance seeding, and data migration.",
    manualDesc: "The Launch Checklist walks you through essential setup steps: complete your company profile, invite team members, configure compliance, seed your chart of accounts, and verify integrations. Each step links directly to the relevant settings page.",
    features: [
      "Step-by-step onboarding verification",
      "Direct links to configuration pages",
      "Progress tracking across all setup areas",
      "Admin-only visibility",
    ],
  },
];

// ─── Sales Pitch PDF ─────────────────────────────────────────────

export function generateSalesPitchPDF(companyName?: string) {
  const moduleCards = MODULES.map(m => `
    <div class="feature-card">
      <h3><span class="badge badge-${m.badge}">${m.badge.toUpperCase()}</span> ${m.name}</h3>
      <p>${m.salesPitch}</p>
      ${m.subModules ? `<ul>${m.subModules.map(s => `<li><strong>${s.name}</strong> — ${s.desc}</li>`).join("")}</ul>` : ""}
    </div>
  `).join("");

  const html = `
    <div class="hero-box">
      <h1>${PLATFORM_NAME}</h1>
      <p style="font-size:16px;color:#f1f5f9;margin:4px 0">${TAGLINE}</p>
      <p style="margin-top:12px;color:#94a3b8">The single platform that replaces spreadsheets, disconnected tools, and manual tracking for startup founders managing finances, compliance, grants, and investor readiness.</p>
    </div>

    <h2>Why ${PLATFORM_NAME}?</h2>
    <div class="two-col">
      <div class="feature-card">
        <h3>🎯 Built for Indian Startups</h3>
        <p>GST, TDS, MCA compliance, DPIIT recognition, CSR/grant utilization — all built natively, not bolted on.</p>
      </div>
      <div class="feature-card">
        <h3>📊 Single Source of Truth</h3>
        <p>Every decision, transaction, and document feeds into a unified operational memory that powers reports, readiness scores, and audit trails.</p>
      </div>
      <div class="feature-card">
        <h3>🤖 AI-Powered Intelligence</h3>
        <p>Grant matching, compliance alerts, and contextual insights generated from your live data — no manual analysis needed.</p>
      </div>
      <div class="feature-card">
        <h3>🔒 Audit-Ready from Day One</h3>
        <p>Every record has a Transaction ID, change log, and approval trail. Utilization certificates and SOEs generated in one click.</p>
      </div>
    </div>

    <h2 class="page-break">Platform Modules</h2>
    ${moduleCards}

    <h2 class="page-break">Multi-Role Architecture</h2>
    <table>
      <thead><tr><th>Role</th><th>Dashboard</th><th>Use Case</th></tr></thead>
      <tbody>
        <tr><td>Startup Founder/Admin</td><td>Today (Action Center)</td><td>Full operational management, compliance, and reporting</td></tr>
        <tr><td>Accountant / Finance</td><td>Money Hub</td><td>Bookkeeping, reconciliation, TDS, payroll processing</td></tr>
        <tr><td>Incubator Admin</td><td>Incubator Dashboard</td><td>Portfolio oversight, program management, startup monitoring</td></tr>
        <tr><td>Funding Agency Reviewer</td><td>Funding Dashboard</td><td>Application review, grant disbursement tracking, UC verification</td></tr>
        <tr><td>Investor</td><td>Investor Dashboard</td><td>Portfolio tracking, data room access, readiness assessment</td></tr>
        <tr><td>Super Admin</td><td>Platform Dashboard</td><td>Multi-tenant administration, user management, audit logs</td></tr>
      </tbody>
    </table>

    <h2>Key Differentiators</h2>
    <ul>
      <li><strong>Operational Memory</strong> — Captures context behind every transaction, not just the numbers</li>
      <li><strong>Grant Lifecycle Management</strong> — End-to-end from sanction to UC generation</li>
      <li><strong>Depreciation-Aware P&L</strong> — Asset-based straight-line depreciation computed automatically</li>
      <li><strong>One-Click Reports</strong> — P&L, Balance Sheet, UC, SOE, Readiness Score — all from live data</li>
      <li><strong>Multi-Stakeholder</strong> — Founders, investors, incubators, and agencies on one platform</li>
    </ul>

    <div class="footer">
      ${PLATFORM_NAME} — ${TAGLINE} | Generated on ${TODAY}${companyName ? ` | ${companyName}` : ""}
    </div>
  `;

  openPrint(html, `${PLATFORM_NAME}-Sales-Pitch`);
}

// ─── User Manual PDF ─────────────────────────────────────────────

export function generateUserManualPDF(companyName?: string) {
  const toc = MODULES.map((m, i) => `<li><a href="#mod${i}">${i + 1}. ${m.name}</a> — <em>${m.page}</em></li>`).join("");

  const sections = MODULES.map((m, i) => `
    <h2 id="mod${i}" ${i > 0 ? 'class="page-break"' : ""}>${i + 1}. ${m.name}</h2>
    <p class="subtitle">Page: ${m.page}</p>
    <p>${m.manualDesc}</p>
    <h3>Key Features</h3>
    <ul>${m.features.map(f => `<li>${f}</li>`).join("")}</ul>
    ${m.subModules ? `
      <h3>Sub-Modules (Advanced)</h3>
      ${m.subModules.map(s => `
        <div class="feature-card">
          <h3>${s.name}</h3>
          <p>${s.desc}</p>
        </div>
      `).join("")}
    ` : ""}
  `).join("");

  const html = `
    <div class="hero-box">
      <h1>${PLATFORM_NAME} — User Manual</h1>
      <p>Comprehensive guide to every module and feature</p>
      <p style="font-size:11px;color:#94a3b8">Version 1.0 · ${TODAY}</p>
    </div>

    <h2>Table of Contents</h2>
    <ol class="toc">${toc}</ol>

    <h2>Getting Started</h2>
    <ol>
      <li><strong>Sign Up / Sign In</strong> — Create an account using your email address. You'll receive a verification email before accessing the platform.</li>
      <li><strong>Company Setup</strong> — Enter your company details: name, CIN, PAN, entity type, and registered address. This information powers compliance auto-seeding.</li>
      <li><strong>Invite Your Team</strong> — Go to Settings → Team Access to invite members with appropriate roles (Admin, Accountant, HR, Viewer, etc.).</li>
      <li><strong>Complete the Launch Checklist</strong> — Follow the guided checklist to ensure all modules are configured before going live.</li>
      <li><strong>Start Recording</strong> — Begin by recording your first expense or uploading a bank statement on the Money page.</li>
    </ol>

    <h2>Navigation</h2>
    <p>The left sidebar provides access to all major modules. The sidebar can be collapsed for more screen space. Each page uses a consistent layout:</p>
    <ul>
      <li><strong>Page Header</strong> — Title, description, and action buttons</li>
      <li><strong>Stat Cards</strong> — Key metrics at a glance</li>
      <li><strong>Content Area</strong> — Tables, feeds, and forms</li>
      <li><strong>Smart Alerts</strong> — Contextual warnings and recommendations</li>
    </ul>

    ${sections}

    <h2 class="page-break">Keyboard Shortcuts & Tips</h2>
    <table>
      <thead><tr><th>Action</th><th>How To</th></tr></thead>
      <tbody>
        <tr><td>Record an expense quickly</td><td>Click "Record" button on Money page or use Quick Action on Today dashboard</td></tr>
        <tr><td>Upload a bank statement</td><td>Click "Statement" button on Money page → supports CSV, Excel, PDF</td></tr>
        <tr><td>Screenshot import</td><td>Click camera icon on Money page → paste or upload a UPI/bank screenshot</td></tr>
        <tr><td>Generate UC/SOE</td><td>Go to Project Workspace → UC & SOE tab → click Generate</td></tr>
        <tr><td>Check compliance status</td><td>Go to Governance → Compliance Calendar tab</td></tr>
        <tr><td>Find matching grants</td><td>Go to Reports → Grant Radar tab</td></tr>
        <tr><td>Ask a question</td><td>Click "Ask Firmyn" in the sidebar</td></tr>
      </tbody>
    </table>

    <div class="footer">
      ${PLATFORM_NAME} User Manual · ${TODAY}${companyName ? ` · ${companyName}` : ""}
    </div>
  `;

  openPrint(html, `${PLATFORM_NAME}-User-Manual`);
}

// ─── Feature Reference PDF ──────────────────────────────────────

export function generateFeatureReferencePDF(companyName?: string) {
  let featureCount = 0;
  const rows = MODULES.flatMap(m => {
    const main = m.features.map(f => {
      featureCount++;
      return `<tr><td>${m.name}</td><td>${m.page}</td><td>${f}</td><td><span class="badge badge-${m.badge}">${m.badge}</span></td></tr>`;
    });
    const subs = (m.subModules || []).map(s => {
      featureCount++;
      return `<tr><td>${m.name}</td><td>${m.page} → Advanced → ${s.name}</td><td>${s.desc}</td><td><span class="badge badge-advanced">ADVANCED</span></td></tr>`;
    });
    return [...main, ...subs];
  }).join("");

  const html = `
    <div class="hero-box">
      <h1>${PLATFORM_NAME} — Feature Reference</h1>
      <p>${featureCount} features across ${MODULES.length} modules</p>
      <p style="font-size:11px;color:#94a3b8">${TODAY}</p>
    </div>

    <h2>Complete Feature Inventory</h2>
    <table>
      <thead><tr><th>Module</th><th>Page / Location</th><th>Feature</th><th>Type</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>

    <h2 class="page-break">Module Summary</h2>
    <table>
      <thead><tr><th>Module</th><th>Page</th><th>Features</th><th>Sub-Modules</th><th>Type</th></tr></thead>
      <tbody>
        ${MODULES.map(m => `<tr><td>${m.name}</td><td>${m.page}</td><td>${m.features.length}</td><td>${m.subModules?.length || 0}</td><td><span class="badge badge-${m.badge}">${m.badge}</span></td></tr>`).join("")}
      </tbody>
    </table>

    <div class="footer">
      ${PLATFORM_NAME} Feature Reference · ${TODAY}${companyName ? ` · ${companyName}` : ""}
    </div>
  `;

  openPrint(html, `${PLATFORM_NAME}-Feature-Reference`);
}

// ─── All Screens Guide PDF ──────────────────────────────────────

interface ScreenEntry {
  route: string;
  name: string;
  parent?: string;
  type: "page" | "tab" | "sub-view" | "dialog" | "widget";
  description: string;
  uiElements: string[];
}

const ALL_SCREENS: ScreenEntry[] = [
  // ── Authentication ──
  { route: "/auth", name: "Sign In / Sign Up", type: "page", description: "Authentication page with email/password sign-in and sign-up forms. New users receive a verification email before accessing the platform.", uiElements: ["Email input", "Password input", "Sign In button", "Sign Up toggle", "Forgot password link"] },

  // ── Today ──
  { route: "/", name: "Today — Action Center", type: "page", description: "The personalized daily dashboard for startup founders. Surfaces pending tasks, compliance deadlines, financial stats with sparklines, and AI-powered alerts.", uiElements: ["Greeting Banner (time-aware)", "Quick Actions bar (Record Expense, Upload Doc, New Project, Report)", "Start Here Checklist (onboarding progress)", "My Actions Panel (pending approvals)", "Smart Alerts", "AI Insight Panel", "Module Completion Bar", "Financial stat cards with SVG sparklines"] },

  // ── Money ──
  { route: "/money", name: "Money — Financial Hub", type: "page", description: "Unified financial nerve center. Shows real-time Activity Feed of all income/expenses, stat cards for Cash Balance, Net P&L (with depreciation), Cash Flow, and Pending Payables.", uiElements: ["Project Scope selector (dropdown)", "Bank Statement Upload button", "Screenshot Import button", "Record Money button", "Advanced dropdown menu", "MoneyStatCards (Cash Balance, Net P&L, Cash In, Cash Out, Pending)", "Grant Utilization Summary widget", "Smart Alerts bar", "Activity Feed with filters: All, Money In, Money Out, Needs Action", "Transaction ID column", "Edit/Action buttons per row"] },
  { route: "/money?view=sales", name: "Earn — Sales & Invoices", parent: "Money → Advanced", type: "sub-view", description: "GST-compliant invoicing with HSN/SAC codes, automatic CGST/SGST vs IGST computation, TDS deduction, and PDF invoice generation.", uiElements: ["Stat cards (Total Revenue, Outstanding, Overdue, Customers)", "Tabs: Invoices, Quotations, Customers", "Create Invoice dialog (line items, HSN/SAC, GST rates, Place of Supply, TDS toggle)", "Invoice table with status badges", "E-way Bill dialog (truck icon)", "Download PDF button", "Receive Payment dialog", "Customer management table"] },
  { route: "/money?view=procurement", name: "Procurement & POs", parent: "Money → Advanced", type: "sub-view", description: "Purchase request lifecycle from requisition to PO generation with policy-driven approval workflows and comparative statement management.", uiElements: ["Purchase Request form", "Comparative Statement builder", "Vendor quote comparison table", "Purchase Order generation", "Approval workflow buttons", "Policy threshold configuration"] },
  { route: "/money?view=vendors", name: "Vendors", parent: "Money → Advanced", type: "sub-view", description: "Vendor master with TDS configuration, MSME flags, PAN/GSTIN validation, payment history, and acknowledgement tracking.", uiElements: ["Vendor list table", "Add Vendor dialog", "TDS section/rate configuration", "MSME flag toggle", "PAN/GSTIN fields", "Payment Acknowledgements tab", "Vendor ledger view"] },
  { route: "/money?view=banking", name: "Banking & Reconciliation", parent: "Money → Advanced", type: "sub-view", description: "Bank account management with transaction import, automated matching against book entries, and reconciliation status tracking.", uiElements: ["Bank Accounts list (name, balance, primary flag)", "Add Bank Account dialog", "Bank Transactions table", "Reconciliation matching interface", "Match/Unmatch buttons", "Upload statement button", "Reconciliation status badges"] },
  { route: "/money?view=tds", name: "TDS & Compliance", parent: "Money → Advanced", type: "sub-view", description: "Section-wise TDS tracking with challan management, deductee-wise summary, and quarterly return preparation data.", uiElements: ["TDS summary by section (194C, 194J, 194H, etc.)", "Deductee-wise breakdown table", "Challan recording form", "Quarterly period selector", "TDS certificates tracking"] },
  { route: "/money?view=assets", name: "Assets", parent: "Money → Advanced", type: "sub-view", description: "Fixed asset register with straight-line depreciation computation, custodian assignment, warranty tracking, and net book value display.", uiElements: ["Asset register table", "Add Asset dialog", "Category, serial number, purchase value fields", "Depreciation method selector", "Useful life & salvage value inputs", "Custodian/location assignment", "Warranty expiry date", "Net Book Value column", "Assigned employee dropdown"] },

  // ── Money Dialogs ──
  { route: "/money", name: "Record Money Dialog", parent: "Money", type: "dialog", description: "Universal transaction entry dialog for recording income or expenses. Supports project linking, contact association, grant/tranche auto-detection, and category tagging.", uiElements: ["Direction toggle (Money In / Money Out)", "Amount input", "Party/Contact selector", "Date picker", "Description field", "Category dropdown", "Project selector", "Auto-grant detection prompt", "Save button"] },
  { route: "/money", name: "Bank Statement Upload", parent: "Money", type: "dialog", description: "Upload bank statements in CSV, Excel, or PDF format. AI-powered parsing extracts transactions automatically.", uiElements: ["File upload dropzone (CSV/Excel/PDF)", "Bank account selector", "Preview of parsed transactions", "Confirm import button"] },
  { route: "/money", name: "Screenshot Import", parent: "Money", type: "dialog", description: "Paste or upload a UPI/bank app screenshot for instant AI-powered transaction data extraction.", uiElements: ["Image upload/paste area", "Extracted data preview (amount, date, party)", "Confirm & save button"] },

  // ── Projects ──
  { route: "/projects", name: "Projects & Grants", type: "page", description: "Lists all projects with status, type, budget, and timeline. Supports creating new projects and accessing individual project workspaces.", uiElements: ["Project cards/list with status badges", "New Project button", "Search/filter bar", "Project type badges (Grant, Internal, Client)", "Budget and timeline display", "Click-through to Project Workspace"] },
  { route: "/projects/:id", name: "Project Workspace", type: "page", description: "Dedicated workspace for each project with 9 tabs covering every aspect from financials to audit trail.", uiElements: ["Project header (name, code, type, status, budget)", "Back button to Projects list", "Tab navigation (9 tabs)"] },
  { route: "/projects/:id", name: "Dashboard Tab", parent: "Project Workspace", type: "tab", description: "Project-level KPIs including funds received vs utilized, burn rate, milestone progress, and grant utilization charts.", uiElements: ["Fund Received vs Utilized stat cards", "Burn rate indicator", "Budget utilization progress bar", "Milestone completion percentage", "Grant utilization chart (if grant-funded)"] },
  { route: "/projects/:id", name: "Founder View Tab", parent: "Project Workspace", type: "tab", description: "Narrative progress tracker for founders to document project updates, challenges, and next steps.", uiElements: ["Progress narrative text area", "Timeline of updates", "Key highlights section"] },
  { route: "/projects/:id", name: "Milestones Tab", parent: "Project Workspace", type: "tab", description: "Deliverable tracking with status, target dates, and completion markers.", uiElements: ["Milestone list/table", "Add Milestone button", "Status badges (Pending, In Progress, Completed)", "Target date and actual date columns", "Notes field"] },
  { route: "/projects/:id", name: "Procurement Tab", parent: "Project Workspace", type: "tab", description: "Project-specific purchase orders and vendor quote comparisons.", uiElements: ["Purchase requests table", "Comparative statements", "PO generation buttons"] },
  { route: "/projects/:id", name: "Transactions Tab", parent: "Project Workspace", type: "tab", description: "Project-scoped financial ledger with sub-tabs for Expenses, Payroll allocations, and Inventory movements.", uiElements: ["Sub-tabs: Expenses, Payroll, Inventory", "Expense table (date, description, amount, paid, status)", "Payroll table (employee, gross, deductions, net pay)", "Inventory table (date, item, type, qty, unit cost)"] },
  { route: "/projects/:id", name: "UC & SOE Tab", parent: "Project Workspace", type: "tab", description: "Utilization Certificate and Statement of Expenditure generation for grant-funded projects.", uiElements: ["UC generation form", "SOE generation form", "Head-wise expenditure summary", "PDF download buttons", "Auditor certificate fields"] },
  { route: "/projects/:id", name: "Compliance Tab", parent: "Project Workspace", type: "tab", description: "Project-level regulatory checklist tracking.", uiElements: ["Compliance items table", "Status toggles", "Due date indicators"] },
  { route: "/projects/:id", name: "Documents Tab", parent: "Project Workspace", type: "tab", description: "Project-linked document repository for all related files.", uiElements: ["Document list", "Upload button", "Category filter", "Preview/download links"] },
  { route: "/projects/:id", name: "Audit Log Tab", parent: "Project Workspace", type: "tab", description: "Timestamped change history for every field modification in the project.", uiElements: ["Chronological log entries", "Actor, action, entity, old/new value columns", "Date filter"] },
  { route: "/projects/:id", name: "Tranche Utilization Widget", parent: "Project Workspace", type: "widget", description: "Visual spend vs received breakdown per tranche for grant-funded projects.", uiElements: ["Tranche-wise progress bars", "Received amount vs utilized amount", "Status indicators per tranche"] },

  // ── Documents ──
  { route: "/documents", name: "Documents Hub", type: "page", description: "Central document management with three tabs: Upload, Document Vault, and Data Room.", uiElements: ["Tab navigation: Upload, Document Vault, Data Room"] },
  { route: "/documents", name: "Upload Tab", parent: "Documents Hub", type: "tab", description: "Drag-and-drop upload center with 55+ document classification types organized by functional group.", uiElements: ["Upload dropzone", "Classification selector (55+ types)", "Project linker", "Bulk import dialog", "Expiry date field", "Tags input"] },
  { route: "/documents", name: "Document Vault Tab", parent: "Documents Hub", type: "tab", description: "Searchable repository of all uploaded documents with filtering by type, project, and status.", uiElements: ["Document table/grid", "Search bar", "Category filter", "Project filter", "Preview button", "Download button", "Expiry alerts"] },
  { route: "/documents", name: "Data Room Tab", parent: "Documents Hub", type: "tab", description: "Investor-facing document access control. Select which documents are visible in due diligence.", uiElements: ["Document selection checkboxes", "Visibility toggles", "Category grouping", "Shareable link generation"] },

  // ── Reports ──
  { route: "/reports", name: "Reports Hub", type: "page", description: "Pre-built reports generated from live operational data. Five tabs covering narrative, financial, readiness, grants, and data room.", uiElements: ["Tab navigation: Your Story, Financial, Readiness, Grants, Data Room"] },
  { route: "/reports", name: "Your Story Tab", parent: "Reports Hub", type: "tab", description: "Founder Story Dashboard — a narrative-driven overview of your startup journey with key metrics, milestones, and traction data.", uiElements: ["Company narrative summary", "Key metrics cards", "Milestone highlights", "Traction charts"] },
  { route: "/reports", name: "Financial Tab", parent: "Reports Hub", type: "tab", description: "Financial statements — P&L (accrual basis with depreciation), Balance Sheet with asset NBVs, Trial Balance, and compliance status.", uiElements: ["P&L statement (Revenue, Expenses, Payroll, Depreciation, Net)", "Balance Sheet", "Trial Balance", "Period selector", "Download PDF/CSV buttons", "Compliance calendar integration"] },
  { route: "/reports", name: "Readiness Tab", parent: "Reports Hub", type: "tab", description: "Investment Readiness Score, Technology Due Diligence checklist, Loan Readiness assessment, and Portfolio Report.", uiElements: ["Readiness score gauge", "Weighted scoring breakdown", "Due diligence checklist items", "Loan readiness indicators", "Portfolio overview cards", "PDF export buttons"] },
  { route: "/reports", name: "Grants Tab", parent: "Reports Hub", type: "tab", description: "Grant utilization dashboard and Grant Radar for discovering matching government schemes.", uiElements: ["Grant utilization summary cards", "Scheme-wise breakdown", "Grant Radar AI matching", "Fit score indicators", "Eligibility gap analysis", "Save/Apply buttons"] },
  { route: "/reports", name: "Data Room Tab", parent: "Reports Hub", type: "tab", description: "Investor-facing data room with controlled document access and readiness indicators.", uiElements: ["Document checklist", "Category completion bars", "Share link controls"] },
  { route: "/reports/grants/catalog", name: "Grant Catalog", type: "page", description: "Browsable catalog of government grant schemes with detailed eligibility criteria, funding amounts, and application links.", uiElements: ["Scheme cards with summary", "Filter by sector, stage, amount", "Eligibility details expansion", "Save to watchlist button", "Apply button"] },
  { route: "/reports/grants/saved", name: "Saved Grants", type: "page", description: "Tracking page for grants you've saved or applied to, with status updates and next steps.", uiElements: ["Saved grants table", "Status badges (Saved, Applied, In Review)", "Application date", "Remove button", "Detail link"] },
  { route: "/reports/grants/:id", name: "Grant Detail", type: "page", description: "Detailed view of a specific grant scheme with eligibility criteria, funding details, required documents, and AI-powered fit analysis.", uiElements: ["Scheme overview", "Eligibility checklist", "Funding amount and timeline", "Required documents list", "Fit score with breakdown", "Apply / Save buttons"] },

  // ── People & Payroll ──
  { route: "/people", name: "People & Payroll", type: "page", description: "Employee lifecycle management with tabs for team directory, payroll runs, and payslip history.", uiElements: ["Tabs: Employees, Payroll, Payslips", "Stat cards (Headcount, Monthly Payroll Cost, PF/ESI totals)"] },
  { route: "/people", name: "Employees Tab", parent: "People & Payroll", type: "tab", description: "Employee master with personal, professional, and statutory details including CTC breakdown.", uiElements: ["Employee table (name, code, designation, department, CTC)", "Add Employee dialog", "Edit button per row", "CTC breakdown fields (Basic, HRA, Special Allowance)", "PF/ESI toggles", "Professional Tax and TDS rate inputs", "Primary project assignment"] },
  { route: "/people", name: "Payroll Tab", parent: "People & Payroll", type: "tab", description: "Monthly payroll run with auto-computed deductions for PF, ESI, Professional Tax, and TDS.", uiElements: ["Run Payroll button", "Month/Year selector", "Payroll preview table", "Gross, deductions, net pay columns", "Project allocation", "Confirm & process button"] },
  { route: "/people", name: "Payslips Tab", parent: "People & Payroll", type: "tab", description: "Historical payslip records with PDF generation capability.", uiElements: ["Payslip history table", "Employee filter", "Month filter", "Download PDF button per payslip"] },

  // ── Governance ──
  { route: "/governance", name: "Governance Hub", type: "page", description: "Tabbed hub for board meetings, compliance calendar, risk & contracts, licenses, and IP management.", uiElements: ["Tab navigation: Board Meetings, Compliance Calendar, Risk & Contracts, Licenses, Technology & IP"] },
  { route: "/governance?tab=board", name: "Board Meetings Tab", parent: "Governance", type: "tab", description: "Schedule and track board meetings with agenda, attendees, minutes, and resolution management.", uiElements: ["Meeting list/calendar", "Add Meeting dialog", "Agenda text editor", "Attendee multi-select", "Minutes upload", "Resolution text field", "Reminder settings", "Status badges (Scheduled, Completed, Cancelled)"] },
  { route: "/governance?tab=compliance", name: "Compliance Calendar Tab", parent: "Governance", type: "tab", description: "12-month regulatory checklist auto-seeded based on entity type (Pvt Ltd, LLP, etc.) covering MCA, GST, TDS, PF, ESI, and state-specific filings.", uiElements: ["Monthly calendar grid", "Compliance items by category", "Status toggles (Pending, Completed)", "Due date indicators", "Overdue alerts", "Filter by category", "Mark Complete button", "Add custom item"] },
  { route: "/governance?tab=risk", name: "Risk & Contracts Tab", parent: "Governance", type: "tab", description: "Contract registry with renewal alerts, NDA tracking, deliverables, IP ownership flags, and risk assessments.", uiElements: ["Contracts table", "Add Contract dialog", "Contract type selector", "Start/End dates", "Value field", "NDA signed toggle", "IP ownership flag", "Renewal alert days", "Status badges", "Deliverables text"] },
  { route: "/governance?tab=licenses", name: "Licenses Tab", parent: "Governance", type: "tab", description: "License and registration registry for tracking business licenses, permits, and regulatory registrations.", uiElements: ["License list table", "Add License dialog", "Expiry date tracking", "Renewal reminders", "Document attachment"] },
  { route: "/governance?tab=tech-ip", name: "Technology & IP Tab", parent: "Governance", type: "tab", description: "Intellectual property management for patents, trademarks, copyrights, and technology assets.", uiElements: ["IP register table", "Add IP asset dialog", "Type selector (Patent, Trademark, Copyright, Trade Secret)", "Filing date and status", "Registration number", "Document attachment"] },

  // ── Ownership ──
  { route: "/ownership", name: "Ownership & Cap Table", type: "page", description: "Complete equity structure visualization with tabs for dashboard, cap table, funding rounds, convertibles, non-dilutive funding, advisors, and timeline.", uiElements: ["Tabs: Dashboard, Cap Table, Rounds, Convertibles, Non-Dilutive, Advisors, Timeline"] },
  { route: "/ownership", name: "Dashboard Tab", parent: "Ownership", type: "tab", description: "Summary view with pie chart of shareholding distribution, key metrics, and ownership breakdown.", uiElements: ["Ownership pie chart", "Total shares issued", "Number of shareholders", "Latest valuation", "Key metrics cards"] },
  { route: "/ownership", name: "Cap Table Tab", parent: "Ownership", type: "tab", description: "Detailed shareholding table with shareholder names, types, share counts, and percentages.", uiElements: ["Shareholder table", "Add Shareholder dialog", "Shareholder type (Founder, Investor, ESOP Pool)", "Share type (Equity, Preference)", "Percentage calculator", "Investment amount"] },
  { route: "/ownership", name: "Funding Rounds Tab", parent: "Ownership", type: "tab", description: "Track all funding rounds with pre/post-money valuations, amounts raised, and round types.", uiElements: ["Rounds table", "Add Round dialog", "Round type (Seed, Series A, etc.)", "Pre-money valuation", "Amount raised", "Date field", "Notes"] },
  { route: "/ownership", name: "Convertibles Tab", parent: "Ownership", type: "tab", description: "SAFE, CCD, and convertible note tracking with conversion triggers, caps, and discounts.", uiElements: ["Instruments table", "Add Instrument dialog", "Type selector (SAFE, CCD, Convertible Note)", "Investment amount", "Valuation cap", "Discount percentage", "Interest rate", "Maturity date", "Conversion trigger", "Status (Active, Converted, Expired)"] },
  { route: "/ownership", name: "Non-Dilutive Funding Tab", parent: "Ownership", type: "tab", description: "Grants and loans tracked separately from equity to show total funding picture without dilution impact.", uiElements: ["Funding list", "Grant vs Loan distinction", "Amount and source", "Status tracking"] },
  { route: "/ownership", name: "Advisors Tab", parent: "Ownership", type: "tab", description: "ESOP grants and advisory share allocations with vesting schedules.", uiElements: ["ESOP table (employee, options, strike price, vesting)", "Advisor share table", "Add ESOP dialog", "Vesting schedule (cliff, period, frequency)"] },
  { route: "/ownership", name: "Ownership Timeline", parent: "Ownership", type: "tab", description: "Historical visualization of equity evolution across all funding events.", uiElements: ["Chronological timeline", "Event cards (incorporation, rounds, ESOP grants)", "Ownership percentage changes"] },

  // ── Ask Firmyn ──
  { route: "/ask-firmyn", name: "Ask Firmyn — AI Assistant", type: "page", description: "Context-aware AI chatbot that answers questions about your company's finances, compliance, grants, and operational metrics using live data.", uiElements: ["Chat input field", "Message history", "AI response bubbles", "Context indicators", "Suggested questions"] },

  // ── Settings ──
  { route: "/settings", name: "Settings Hub", type: "page", description: "Company configuration with three tabs: Company profile, Notifications, and Access control.", uiElements: ["Tab navigation: Company, Notifications, Access"] },
  { route: "/settings", name: "Company Tab", parent: "Settings", type: "tab", description: "Company profile with CIN verification, PAN, GSTIN, entity type, addresses, compliance profile wizard, and consent history.", uiElements: ["Company name input", "CIN field with Verify button", "PAN input", "GSTIN input", "Entity type selector", "Registered/Corporate address fields", "Industry type", "Employee range", "Logo upload", "Letterhead upload", "Compliance Profile Wizard section", "Consent History log", "Business Locations sub-section (multi-branch GST)"] },
  { route: "/settings", name: "Notifications Tab", parent: "Settings", type: "tab", description: "Email and in-app notification preferences for compliance alerts, payment reminders, and system events.", uiElements: ["Notification category toggles", "Email preferences", "In-app alert preferences", "Frequency settings"] },
  { route: "/settings", name: "Access Tab", parent: "Settings", type: "tab", description: "Team member management with role-based permissions (Admin, Founder, Accountant, HR, Viewer, etc.).", uiElements: ["Team members table", "Invite button", "Role selector per member", "Active/Inactive toggle", "Remove member button", "Role descriptions"] },

  // ── Help & Documentation ──
  { route: "/help", name: "Help Center", type: "page", description: "Searchable FAQ and how-to guides organized by module with step-by-step instructions.", uiElements: ["Search bar", "Module filter tabs", "FAQ cards with expandable content", "Step-by-step instructions"] },
  { route: "/docs", name: "Documentation", type: "page", description: "PDF documentation generator with three versions: Sales Pitch, User Manual, Feature Reference, and All Screens Guide.", uiElements: ["Document cards (Sales Pitch, User Manual, Feature Reference, All Screens)", "Generate PDF button per card", "Info banner about print dialog"] },

  // ── Launch Checklist ──
  { route: "/pre-onboarding", name: "Launch Checklist", type: "page", description: "Guided pre-onboarding checklist for administrators to verify platform readiness before going live.", uiElements: ["Checklist sections", "Step-by-step verification items", "Direct links to configuration pages", "Progress indicators", "Admin-only visibility"] },

  // ── Role-Specific Dashboards ──
  { route: "/", name: "Incubator Dashboard", type: "page", description: "Portfolio oversight dashboard for incubator administrators showing startup health, program progress, and cohort metrics.", uiElements: ["Portfolio cards", "Startup health indicators", "Program milestones", "Cohort summary metrics"] },
  { route: "/", name: "Funding Agency Dashboard", type: "page", description: "Application review and grant disbursement tracking dashboard for funding agency reviewers.", uiElements: ["Application queue", "Review status tracking", "Disbursement summary", "UC verification checklist"] },
  { route: "/", name: "Investor Dashboard", type: "page", description: "Portfolio tracking dashboard for investors with data room access and readiness assessments.", uiElements: ["Portfolio companies list", "Key metrics per company", "Data room access links", "Readiness score indicators"] },
  { route: "/", name: "Super Admin Dashboard", type: "page", description: "Multi-tenant platform administration dashboard with user management and system-wide audit logs.", uiElements: ["Tenant overview", "User management table", "System audit logs", "Platform metrics"] },

  // ── Confirm Payment (Public) ──
  { route: "/confirm-payment", name: "Confirm Payment", type: "page", description: "Public-facing payment confirmation page linked from email/WhatsApp reminders. Allows vendors/customers to acknowledge payment receipt.", uiElements: ["Payment details display", "Confirmation button", "Acknowledgement form", "Success message"] },

  // ── Founder Applications ──
  { route: "/projects/applications", name: "Founder Applications", type: "page", description: "Application tracker for grants and programs the startup has applied to.", uiElements: ["Applications table", "Status badges", "Application date", "Program/scheme details", "Document checklist"] },

  // ── Orphaned/Hidden (exist but not linked) ──
  { route: "(not linked)", name: "Reimbursements", type: "page", description: "Employee reimbursement claims with approval workflow. Supports travel, office supplies, meals, and other expense types with project allocation.", uiElements: ["Reimbursement claims table", "New Claim dialog", "Employee selector", "Expense type dropdown", "Amount and description", "Project allocation", "Approval status badges", "Stat cards (Total Claims, Pending, Approved)"] },
  { route: "(not linked)", name: "Travel & Expenses", type: "page", description: "Travel request and expense claim management with tabs for Requests and Claims.", uiElements: ["Tabs: Travel Requests, Claims", "New Travel Request dialog (destination, dates, estimated cost)", "New Claim dialog", "Employee selector", "Project assignment", "Approval workflow", "Status tracking"] },
  { route: "(not linked)", name: "Reconciliation Health", type: "page", description: "Dashboard showing reconciliation completeness and health metrics across all bank accounts.", uiElements: ["Health score indicators", "Account-wise reconciliation status", "Unmatched transaction counts"] },
  { route: "(not linked)", name: "Investor Data Room (standalone)", type: "page", description: "Standalone investor-facing data room view (separate from Reports Hub tab).", uiElements: ["Document grid by category", "Access controls", "Download buttons"] },
  { route: "(not linked)", name: "Founder Story Dashboard (standalone)", type: "page", description: "Standalone founder narrative dashboard (also accessible via Reports → Your Story tab).", uiElements: ["Company narrative", "Key metrics", "Traction charts", "Milestone highlights"] },
];

export function generateAllScreensPDF(companyName?: string) {
  const pageScreens = ALL_SCREENS.filter(s => s.type === "page");
  const tabScreens = ALL_SCREENS.filter(s => s.type === "tab");
  const subViewScreens = ALL_SCREENS.filter(s => s.type === "sub-view");
  const dialogScreens = ALL_SCREENS.filter(s => s.type === "dialog");
  const widgetScreens = ALL_SCREENS.filter(s => s.type === "widget");

  const toc = `
    <h2>Table of Contents</h2>
    <ol class="toc">
      <li><a href="#summary">Screen Summary</a></li>
      <li><a href="#pages">Top-Level Pages (${pageScreens.length})</a></li>
      <li><a href="#tabs">Tabs & Panels (${tabScreens.length})</a></li>
      <li><a href="#subviews">Sub-Views (${subViewScreens.length})</a></li>
      <li><a href="#dialogs">Dialogs & Widgets (${dialogScreens.length + widgetScreens.length})</a></li>
    </ol>
  `;

  const renderScreen = (s: ScreenEntry) => `
    <div class="feature-card">
      <h3>${s.name} ${s.parent ? `<span style="font-weight:normal;color:#6b7280;font-size:11px">· ${s.parent}</span>` : ""}</h3>
      <p style="font-size:11px;color:#6b7280;margin-bottom:4px"><code>${s.route}</code> · <span class="badge badge-${s.type === "page" ? "core" : s.type === "tab" ? "advanced" : "ai"}">${s.type.toUpperCase()}</span></p>
      <p>${s.description}</p>
      <h4 style="font-size:11px;margin-top:8px;color:#374151">UI Elements:</h4>
      <ul style="font-size:11px">${s.uiElements.map(el => `<li>${el}</li>`).join("")}</ul>
    </div>
  `;

  const html = `
    <div class="hero-box">
      <h1>${PLATFORM_NAME} — All Screens Guide</h1>
      <p style="font-size:16px;color:#f1f5f9">${ALL_SCREENS.length} screens across ${pageScreens.length} pages</p>
      <p style="font-size:11px;color:#94a3b8">Complete inventory of every page, tab, sub-view, dialog, and widget · ${TODAY}</p>
    </div>

    ${toc}

    <h2 id="summary" class="page-break">Screen Summary</h2>
    <table>
      <thead><tr><th>Type</th><th>Count</th><th>Description</th></tr></thead>
      <tbody>
        <tr><td>Pages</td><td>${pageScreens.length}</td><td>Top-level routes accessible via sidebar or direct URL</td></tr>
        <tr><td>Tabs</td><td>${tabScreens.length}</td><td>Tab panels within hub pages (Governance, Reports, Settings, etc.)</td></tr>
        <tr><td>Sub-Views</td><td>${subViewScreens.length}</td><td>Advanced views loaded within parent pages (Money → Advanced)</td></tr>
        <tr><td>Dialogs</td><td>${dialogScreens.length}</td><td>Modal dialogs for data entry and actions</td></tr>
        <tr><td>Widgets</td><td>${widgetScreens.length}</td><td>Embedded widgets and visualizations</td></tr>
        <tr style="font-weight:600"><td>Total</td><td>${ALL_SCREENS.length}</td><td></td></tr>
      </tbody>
    </table>

    <h2 id="pages" class="page-break">Top-Level Pages</h2>
    ${pageScreens.map(renderScreen).join("")}

    <h2 id="tabs" class="page-break">Tabs & Panels</h2>
    ${tabScreens.map(renderScreen).join("")}

    <h2 id="subviews" class="page-break">Sub-Views</h2>
    ${subViewScreens.map(renderScreen).join("")}

    <h2 id="dialogs" class="page-break">Dialogs & Widgets</h2>
    ${[...dialogScreens, ...widgetScreens].map(renderScreen).join("")}

    <div class="footer">
      ${PLATFORM_NAME} All Screens Guide · ${ALL_SCREENS.length} screens · ${TODAY}${companyName ? ` · ${companyName}` : ""}
    </div>
  `;

  openPrint(html, `${PLATFORM_NAME}-All-Screens-Guide`);
}

// ─── Venture Profile PDF ─────────────────────────────────────────

export async function generateVentureProfilePDF(companyName?: string) {
  const { supabase } = await import("@/integrations/supabase/client");

  // Try to fetch the profile
  let profile: any = null;
  try {
    const { data: companies } = await supabase.from("companies").select("id").limit(1).single();
    if (companies) {
      const { data } = await supabase
        .from("company_profiles")
        .select("*")
        .eq("company_id", companies.id)
        .maybeSingle();
      profile = data;
    }
  } catch {}

  const sections = [
    { label: "Problem Being Solved", value: profile?.problem_statement },
    { label: "Solution", value: profile?.solution_description },
    { label: "Technology / Innovation", value: profile?.technology_description },
    { label: "Target Customers & Market", value: profile?.target_customers },
    { label: "Revenue / Business Model", value: profile?.revenue_model_detail },
    { label: "Competitive Landscape", value: profile?.competitive_landscape },
    { label: "Social / Environmental Impact", value: profile?.social_impact },
    { label: "Use Cases / Traction", value: profile?.use_case_examples },
    { label: "Value Proposition", value: profile?.value_proposition },
    { label: "Differentiation / Moat", value: profile?.differentiation },
    { label: "Sector", value: profile?.sector },
    { label: "Stage", value: profile?.stage },
    { label: "TRL Level", value: profile?.trl_level ? `TRL ${profile.trl_level}` : null },
    { label: "Business Model", value: profile?.business_model },
  ];

  const filled = sections.filter(s => s.value);
  const missing = sections.filter(s => !s.value);

  const html = `
    <div class="hero-box">
      <h1>${companyName || "Venture Profile"}</h1>
      <p style="font-size:16px;color:#f1f5f9;margin:4px 0">Venture Narrative & Technology Profile</p>
      <p style="margin-top:8px;color:#94a3b8">Generated on ${TODAY} · ${filled.length}/${sections.length} sections completed</p>
    </div>

    ${filled.map(s => `
      <div class="feature-card">
        <h3>${s.label}</h3>
        <p>${s.value}</p>
      </div>
    `).join("")}

    ${missing.length > 0 ? `
      <h2 style="margin-top:28px;">Incomplete Sections</h2>
      <p style="color:#6b7280;font-size:12px;">Complete these in Governance → Tech & IP → Venture Profile to strengthen grant applications.</p>
      <ul>${missing.map(s => `<li style="color:#ef4444;">${s.label}</li>`).join("")}</ul>
    ` : ""}

    <div class="footer">
      ${PLATFORM_NAME} Venture Profile · ${TODAY}${companyName ? ` · ${companyName}` : ""}
    </div>
  `;

  openPrint(html, `${PLATFORM_NAME}-Venture-Profile`);
}
