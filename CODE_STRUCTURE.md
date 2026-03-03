# 📁 Firmyn — Code Structure & File Reference

> Detailed breakdown of every source file: what it does, what data it reads/writes, and key features. Use this as the technical companion to `README.md`.

---

## Table of Contents

1. [Root Files](#-root-files)
2. [Entry Points](#-entry-points)
3. [Pages (Routes)](#-pages-routes)
4. [Components](#-components)
5. [Lib — Business Logic](#-lib--business-logic)
6. [Hooks](#-hooks)
7. [Integrations](#-integrations)
8. [Types](#-types)
9. [Supabase Edge Functions](#-supabase-edge-functions)
10. [Database Migrations Overview](#-database-migrations-overview)
11. [Dependency Map](#-dependency-map)

---

## 🗂️ Root Files

| File | Purpose |
|------|---------|
| `index.html` | App shell — contains CSP, OG tags, Twitter card, favicon, meta description. Renders `<div id="root">`. |
| `package.json` | Defines 60+ dependencies, scripts: `dev`, `build`, `lint`, `test`, `test:watch` |
| `vite.config.ts` | Vite build config — uses `@vitejs/plugin-react-swc`, `lovable-tagger`, path alias `@/` → `./src/` |
| `tailwind.config.ts` | Tailwind theme extending shadcn/ui design tokens — custom CSS variables for colors, radius, chart colors |
| `tsconfig.json` / `tsconfig.app.json` | TypeScript config — strict mode, path aliases |
| `postcss.config.js` | PostCSS using tailwindcss + autoprefixer |
| `vitest.config.ts` | Vitest setup for unit tests — uses jsdom environment |
| `components.json` | shadcn/ui config — style: "default", RSC: false, TSX: true, icon library: lucide |
| `.env` | ⚠️ Supabase project ID + anon key — **Should NOT be committed to git** |
| `supabase/config.toml` | Local Supabase CLI configuration |
| `bun.lockb` | Bun package manager lockfile |

---

## 🚀 Entry Points

### `src/main.tsx`
- React 18 `ReactDOM.createRoot` entry
- Wraps `<App />` with `<QueryClientProvider>` (TanStack Query)
- Sets up `<BrowserRouter>` for routing
- Imports global CSS

### `src/App.tsx`
The **heart of the application** — defines all routing, providers, and access control.

**Key Components Defined:**
- `ProtectedRoutes` — checks `auth.session`; redirects to `/auth` if not logged in
- `HomePage` — reads user role from `usePermissions()` → renders role-specific dashboard
- `ApprovalGate` — checks `approval_status`; redirects `pending`/`rejected` users
- `App` — assembles all providers in order:
  ```
  QueryClientProvider
  → AuthProvider
  → CompanyProvider
  → PermissionsProvider
  → Toaster/Sonner
  → Router (BrowserRouter in main.tsx)
  → Routes
  ```

**Route Structure:**
- Public: `/auth`, `/reset-password`, `/confirm-payment`
- Protected: All 40+ routes wrapped in `<ProtectedRoutes>` → `<ApprovalGate>` → `<AppLayout>`
- Legacy redirects: ~25 `<Navigate replace>` entries for backward compatibility

---

## 📄 Pages (Routes)

### `src/pages/TodayDashboard.tsx`
**Route**: `/` (for all startup roles)  
**Purpose**: Smart daily command center  
**Data Fetched** (all via direct Supabase queries):
- `bank_accounts` — sum of balances
- `expenses` (last 30 days) — compute monthly burn
- `payroll_runs` + `payslips` — monthly payroll cost
- `invoices` (overdue) — outstanding receivables
- `compliance_items` — next compliance deadlines
- `milestones` — upcoming milestones
- `grants` + `grant_tranches` — total funded vs received
- `tasks` (pending) — action items
- Supabase Edge Function `firmyn-ai` (mode: `dashboard`) — AI insights
- `activity_log` — recent activity feed

**Key Features**:
- Operational runway calculation (`bank_balance / monthly_burn`)
- Cash exhaustion date projection
- Grant utilization % (received vs sanctioned)
- Tranche risk classification (RED/AMBER/GREEN)
- Dynamic action feed (overdue invoices, missing receipts, compliance deadlines)
- Weekly reflection card with Supabase upsert

---

### `src/pages/Finance.tsx` (MoneyPage wrapper)
**Route**: `/money`  
**Purpose**: Complete financial management hub  
**Tabs**: Chart of Accounts | P&L | Cashflow | Bank Reconciliation | Receivables | GST | Assets | Procurement

**Sub-components:**
- `src/components/finance/PLStatement.tsx` — Revenue − Expenses − Payroll − Depreciation
- `src/components/finance/CashflowStatement.tsx` — Derived from bank transactions
- `src/components/finance/BankReconciliation.tsx` — Matches bank CSV imports to ledger
- `src/components/finance/ReceivablesAging.tsx` — Aging buckets, invoice status
- `src/components/finance/GSTReport.tsx` — GSTR-1 + GSTR-3B summaries
- `src/components/finance/AssetDepreciation.tsx` — Straight-line depreciation calculator
- `src/components/finance/ProcurementManager.tsx` — PO creation, vendor linking
- `src/components/finance/LeaseManager.tsx` — Rent tracking
- `src/components/finance/VendorAcknowledgements.tsx` — Payment confirmations

**Data Fetched**: `chart_of_accounts`, `bank_accounts`, `bank_transactions`, `expenses`, `invoices`, `invoice_items`, `invoice_payments`, `payments`, `employees`, `payslips`, `payroll_runs`, `assets`

---

### `src/pages/Payroll.tsx`
**Route**: `/people`  
**Purpose**: Full HR & payroll management  
**Tabs**: Employees | Payroll Runs | Payslips | PF/ESI

**Core Features**:
- Employee CRUD with full profile (PAN, bank, UPI, salary structure)
- Payroll run generation — iterates all active employees, calls `calculateMonthlyDeductions()`
- Payslip PDF generation using `generatePayslipPDF()` (lib utility)
- PF challan PDF via `generatePFChallanPDF()`
- ESI challan PDF via `generateESIChallanPDF()`
- ECR (Electronic Challan cum Return) export for EPFO portal
- Finalize payroll → creates compliance items for PF/ESI payment due dates
- Salary structure: Basic (40% gross), HRA (20%), LTA, Special Allowance

**Data**: `employees`, `payroll_runs`, `payslips`, `reimbursements`, `projects`

---

### `src/pages/Projects.tsx`
**Route**: `/projects`  
**Purpose**: Project management hub with grant management  
**Tabs**: Projects | Grant Finder | Non-Dilutive Funding | CSR Grants | Applications

**Features**:
- Create projects with budget heads and milestones
- Gantt-style timeline via `ProjectGantt` component
- Grant search and application tracking
- CSR grant finder with scheme details
- Founder applications to incubator programs
- Budget utilization progress bars
- Sub-project support (parent_project_id)

**Data**: `projects`, `milestones`, `project_budget_heads`, `grants`, `grant_tranches`, `csr_grants`, `tasks`

---

### `src/pages/ProjectWorkspace.tsx`
**Route**: `/projects/:projectId`  
**Purpose**: Deep-dive into a single project  
**Tabs**: Overview | Budget | Milestones | Tasks | Documents | Team | Timeline

**Features**:
- Real-time budget utilization (budget_total vs actuals from expenses)
- Milestone completion updates
- Task management (CRUD)
- Document linking to project
- Team member assignment to milestones
- Tranche utilization history

**Data**: `projects`, `project_budget_heads`, `milestones`, `tasks`, `expenses`, `documents`, `employees`

---

### `src/pages/Ownership.tsx`
**Route**: `/ownership`  
**Purpose**: Cap table, equity, ESOP, funding rounds  
**Tabs**: Dashboard | Timeline | Cap Table | Convertibles | Rounds | Non-Dilutive | Founders | ESOP | Advisors

**Features**:
- Pie chart ownership visualization (Recharts)
- Vesting calculation: `(months_elapsed / vesting_months) * 100` (with cliff check)
- Founder equity split with vesting schedules
- ESOP grant management with vested options calculator
- Convertible instrument tracking (SAFEs, notes)
- Equity event timeline (chronological)
- Advisor equity promise tracking

**Sub-components**: `OwnershipDashboard`, `OwnershipTimeline`, `AdvisorsTab`, `ConvertiblesTab`, `NonDilutiveFundingTab`

**Data**: `cap_table_entries`, `funding_rounds`, `founder_agreements`, `esop_grants`, `equity_events`, `external_contributors`, `convertible_instruments`, `csr_grants`

---

### `src/pages/Compliance.tsx`
**Route**: `/compliance`  
**Purpose**: Compliance calendar, tracking, and AI risk scoring  
**Tabs**: Upcoming | Overdue | Completed

**Features**:
- Auto-seed 13 standard compliance templates (GST, MCA, TDS, Payroll) in one click
- Per-GSTIN compliance tracking (links to `business_locations`)
- AI risk scoring via `useAIInsight({ mode: "compliance_risk" })`
- Regulatory alerts via `useAIInsight({ mode: "regulatory_alerts" })`
- Document expiry prediction via `useAIInsight({ mode: "document_expiry" })`
- Export compliance calendar to CSV via `ComplianceExport`
- Color-coded urgency: red (overdue), yellow (≤7 days), green (upcoming)

**Data**: `compliance_items`, `compliance_completions`, `business_locations`

---

### `src/pages/FirmynAI.tsx`
**Route**: `/ask-firmyn`  
**Purpose**: AI chat interface with real company data context  

**Features**:
- Streaming Server-Sent Events (SSE) parser — reads token-by-token from `firmyn-ai` Edge Function
- Company data snapshot loaded on mount (financials, compliance, team, investor readiness)
- Quick question shortcuts
- Dynamic suggested follow-ups based on actual company data
- Markdown rendering of AI responses via `react-markdown`
- Financial health panel (bank balance, burn, runway, payroll, payables)
- Investor readiness gap list

**External Call**: `fetch(CHAT_URL, { method: "POST", ... })` with `Authorization: Bearer ${token}`

---

### `src/pages/SuperAdminDashboard.tsx`
**Route**: `/` (super_admin role only)  
**Purpose**: Platform-wide administration  
**Tabs**: Startups | Users | Stakeholders | Subscriptions | Usage & Analytics | Programs | Policies | Audit Logs | Settings

**Features**:
- Onboard new startups (creates company + seeds COA + invites founder)
- Approve/reject/suspend companies
- Manage all platform users (role changes, activate/deactivate)
- Create incubation programs
- Manage policy versions (ToS, Privacy Policy, etc.)
- View audit logs (last 50 entries)
- Edit platform settings (key-value store)
- Usage analytics: active companies, total actions (30d), dormant companies

**Lazy-loaded sub-components**: `StakeholderRegistrations`, `SubscriptionManager`, `InviteStakeholderDialog`

**Data**: `companies`, `company_users`, `incubation_programs`, `audit_log`, `platform_settings`, `policy_versions`, `activity_log`, `documents`

---

### `src/pages/DocumentsHub.tsx`
**Route**: `/documents`  
**Purpose**: Document vault, upload center, data room  
**Tabs**: Vault | Upload Center | Data Room | Investor Data Room

**Features**:
- Upload documents linked to entities (expense, invoice, project, employee, payment)
- Auto-classification of document type
- Document expiry alerts
- Investor data room with controlled access
- Search and filter by entity type

**Data**: `documents`, Supabase Storage

---

### `src/pages/GovernancePage.tsx`
**Route**: `/governance`  
**Purpose**: Corporate governance tools  
**Tabs**: Board Meetings | Resolutions | Risk Register | Contracts | IP Assets | Business Locations | Decision Log

**Features**:
- Board meeting minutes and attendance
- Board resolution tracking
- Risk register with severity ratings
- Contract repository by type
- IP asset registry (patent, trademark, copyright, etc.)
- Multi-GSTIN business location management

**Data**: `board_meetings`, `board_resolutions`, `risk_items`, `contracts`, `ip_assets`, `business_locations`

---

### `src/pages/ReportsHub.tsx`
**Route**: `/reports`  
**Purpose**: Investment readiness, loan readiness, and portfolio reports  
**Tabs**: Investment Readiness | Loan Readiness | Portfolio | Data Room

**Features**:
- Investment Readiness Score (0–100, across financial health, compliance, team, IP)
- BRL (Business Readiness Level) snapshot calculation
- Loan readiness indicator with CIBIL-style score
- Portfolio report generation (for incubators)
- PDF report generation

**Data**: `readiness_brl_snapshots`, `investment_readiness_reports`, `readiness_tech`, `readiness_signals`

---

### `src/pages/IncubatorDashboard.tsx`
**Route**: `/` (incubator_admin role)  
**Purpose**: Portfolio management for incubator managers  

**Features**:
- Overview of all managed startups
- Per-startup financial health snapshot
- Program management (applications, review, cohort tracking)
- Portfolio-level analytics
- Unified compliance view across all portfolio companies

---

### `src/pages/InvestorDashboard.tsx`
**Route**: `/` (investor role)  
**Purpose**: Portfolio view for investors  

**Features**:
- Portfolio company list
- Investment summary (amount deployed, ownership %)
- Startup health indicators
- Data room access
- Investment contacts CRM

**Data**: `investor_contacts`, `cap_table_entries`, `funding_rounds`, `investment_readiness_reports`

---

### `src/pages/SettingsHub.tsx`
**Route**: `/settings`  
**Purpose**: All company and user settings  
**Tabs**: Company | Users | Billing | Subscription | Notifications | API/Integrations | Security | Danger Zone

**Features**:
- Edit company profile (name, GSTIN, address, financial year start)
- Invite users by email (calls Edge Function `invite-users`)
- User role management
- Approve/reject pending users
- Module permission matrix editor
- Subscription plan display
- Danger zone: delete company data

---

### `src/pages/TeamPage.tsx`
**Route**: `/team`  
**Purpose**: Team overview, org chart, skill programs  
**Tabs**: Org Chart | Skills | Reimbursements

**Features**:
- Visual org chart (`OrgChart` component)
- Skill development program management
- Reimbursement request and approval workflow
- Department overview

---

### `src/pages/Auth.tsx`
**Route**: `/auth` (public)  
**Purpose**: Authentication — login and registration  

**Features**:
- Login with email + password (Supabase Auth)
- Registration with company name auto-creation
- Forgot password flow (sends Supabase magic link)
- Error messaging from Supabase auth errors
- Redirect to originally intended page after login

---

### Other Pages (smaller)
| File | Route | Purpose |
|------|-------|---------|
| `HelpCenter.tsx` | `/help` | FAQ, support articles, contact form |
| `DocumentationPage.tsx` | `/docs` | Developer/user documentation |
| `TrustSecurity.tsx` | `/trust` | Cookie consent, privacy policy, consent history |
| `PreOnboardingChecklist.tsx` | `/pre-onboarding` | Step-by-step setup guide for new companies |
| `ResetPassword.tsx` | `/reset-password` | Password reset via Supabase OTP |
| `ConfirmPayment.tsx` | `/confirm-payment` | External vendor payment confirmation (public) |
| `SavedGrants.tsx` | `/reports/grants/saved` | Bookmarked grant schemes |
| `GrantCatalog.tsx` | `/reports/grants/catalog` | Browse government schemes |
| `GrantDetail.tsx` | `/reports/grants/:schemeId` | Single scheme detail page |
| `FounderApplications.tsx` | `/projects/applications` | Track incubator program applications |
| `FundingAgencyDashboard.tsx` | `/` (funding_reviewer) | Application review, disbursement |
| `PendingApproval.tsx` | (gate component) | Shown to users awaiting approval |
| `NotFound.tsx` | `*` | 404 page |

---

## 🧩 Components

### Layout
| File | Purpose |
|------|---------|
| `AppLayout.tsx` | Main shell — sidebar, topbar, content area |
| `AppSidebar.tsx` | Role-aware navigation sidebar with icons |
| `TopBar.tsx` | Company selector, user menu, AI shortcut, theme toggle |
| `SidebarNavItem.tsx` | Individual sidebar navigation item with active state |
| `MobileNav.tsx` | Bottom navigation for mobile viewports |
| `AppBreadcrumb.tsx` | Dynamic breadcrumb based on current path |

### Shared / Reusable
| File | Purpose |
|------|---------|
| `PageHeader.tsx` | Consistent page title + description |
| `StatCard.tsx` | KPI card with icon, value, trend |
| `EmptyState.tsx` | Empty state with icon, title, description, optional CTA button |
| `ActionPageHint.tsx` | Contextual hints at the top of action pages |
| `RequiredFieldLabel.tsx` | Label with asterisk for required form fields |
| `PageSkeleton.tsx` | Full-page loading skeleton |
| `ResponsiveTable.tsx` | Horizontally scrollable table wrapper for mobile |
| `AIInsightPanel.tsx` | Reusable AI insight card (title, loading, error, run button) |
| `ErrorBoundary.tsx` | React class-based error boundary |

### Finance Components (`components/finance/`)
| File | Purpose |
|------|---------|
| `PLStatement.tsx` | P&L report with Recharts bar visualization |
| `CashflowStatement.tsx` | Operating/investing/financing cashflow |
| `BankReconciliation.tsx` | Bank statement upload + transaction matching |
| `ReceivablesAging.tsx` | Invoice aging analysis with bucket charts |
| `GSTReport.tsx` | GSTR-1 (taxable supplies) + GSTR-3B (liability) |
| `AssetDepreciation.tsx` | Asset lifecycle + depreciation schedule |
| `ProcurementManager.tsx` | Purchase order creation and tracking |
| `LeaseManager.tsx` | Lease/rent due date tracking |
| `VendorAcknowledgements.tsx` | Payment confirmation from vendors |
| `AddBankAccountDialog.tsx` | Dialog to add bank account |
| `UploadBankStatementDialog.tsx` | CSV bank statement import |
| `AddCoaDialog.tsx` | Chart of accounts entry dialog |

### Admin Components (`components/admin/`)
| File | Purpose |
|------|---------|
| `StakeholderRegistrations.tsx` | List of registered investors/incubators (lazy loaded) |
| `SubscriptionManager.tsx` | Platform-wide subscription management (lazy loaded) |
| `InviteStakeholderDialog.tsx` | Invite investor/incubator by email (lazy loaded) |

### Ownership Components (`components/ownership/`)
| File | Purpose |
|------|---------|
| `OwnershipDashboard.tsx` | Summary: dilution, ESOP pool, vesting milestones |
| `OwnershipTimeline.tsx` | Chronological equity events list |
| `AdvisorsTab.tsx` | Advisor equity promises vs ESOP pool |
| `ConvertiblesTab.tsx` | SAFE/convertible note management and conversion simulation |
| `NonDilutiveFundingTab.tsx` | Grants and government funding (non-equity) |

### Settings Components (`components/settings/`)
| File | Purpose |
|------|---------|
| `InviteUsersDialog.tsx` | Invite users by email to the company |
| `UserPermissionsMatrix.tsx` | Visual grid editor for module permissions |
| `CompanyProfileForm.tsx` | Edit company details |
| `SubscriptionCard.tsx` | Display current subscription plan |
| `DangerZone.tsx` | Nuclear options — delete data |

### Compliance Components (`components/compliance/`)
| File | Purpose |
|------|---------|
| `ComplianceExport.tsx` | Export compliance items to CSV/Excel |

### Reports Components (`components/reports/`)
| File | Purpose |
|------|---------|
| `InvestmentReadinessScore.tsx` | Score visualization + gap analysis |
| `LoanReadinessReport.tsx` | Loan score and recommendation |
| `PortfolioReport.tsx` | Multi-startup portfolio report (incubators) |
| `InvestorDataRoom.tsx` | Investor-facing document access |

### UI Components (`components/ui/`)
Complete shadcn/ui library — 40+ components:
`accordion`, `alert`, `alert-dialog`, `avatar`, `badge`, `button`, `calendar`, `card`, `carousel`, `checkbox`, `collapsible`, `command`, `context-menu`, `dialog`, `drawer`, `dropdown-menu`, `form`, `hover-card`, `input`, `label`, `menubar`, `navigation-menu`, `pagination`, `popover`, `progress`, `radio-group`, `resizable`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `slider`, `sonner`, `switch`, `table`, `tabs`, `textarea`, `toast`, `toaster`, `toggle`, `toggle-group`, `tooltip`

---

## 🔧 Lib — Business Logic

### `src/lib/auth.tsx`
**Context Provider**: `AuthProvider` + `useAuth()` hook

**Exported Values**:
```typescript
user: User | null       // Supabase User object
session: Session | null // Active JWT session
loading: boolean        // Initial auth check
signOut: () => void     // Signs out + calls stopSessionMonitor()
```

**Behavior**:
- Subscribes to `supabase.auth.onAuthStateChange()`
- On sign-in: starts `startSessionMonitor(signOut)` — 30-min inactivity timeout
- On sign-out: calls `stopSessionMonitor()`
- Restores session from `supabase.auth.getSession()` on mount

---

### `src/lib/permissions.tsx`
**Context Provider**: `PermissionsProvider` + `usePermissions()` hook

**Exported Values**:
```typescript
role: string | null          // User's company role (e.g., "founder")
approvalStatus: string       // "pending" | "approved" | "rejected"
isPending: boolean           // true if approval_status = "pending"
modulePermissions: object[]  // Per-module permission matrix from DB
userOverrides: object[]      // Per-user permission overrides
can(module, action): boolean // Check if user can perform action on module
hasScope(type, id): boolean  // Check if user has scoped access
scopeType: string | null     // "company" | "project"
scopeIds: string[]           // Allowed project/entity IDs
loading: boolean
```

**Behavior**:
- Fetches `company_users` to get role and approval_status
- Fetches `module_permissions` for role-level permissions
- Fetches `user_module_overrides` for user-specific exceptions
- Fetches `scoped_access` for project-scoped limitations

---

### `src/lib/platform-roles.ts`
**Exported Functions**:
- `getRoleCategory(role)` — Maps role string to category: `"startup"`, `"incubator"`, `"funding_agency"`, `"investor"`, `"platform_admin"`
- `getNavForRole(role)` — Returns navigation items array for the given role

**Role Navigation Mapping**:
- `startup` roles: Full sidebar (Money, Projects, People, Reports, Governance, Compliance, Ownership, Team, Ask Firmyn)
- `incubator_admin`: Portfolio, Programs, Reports, Documents, Settings
- `funding_reviewer`: Applications, Disbursements, Reports
- `investor`: Portfolio, Data Room, Contacts, Reports
- `super_admin`: Startups, Users, Programs, Subscriptions, Audit, Settings

---

### `src/lib/company-context.tsx`
**Context Provider**: `CompanyProvider` + `useCompany()` hook

**Exported Values**:
```typescript
company: Company | null     // Currently selected company record
companies: Company[]        // All companies user belongs to
setCompanyId: (id) => void  // Switch active company
loading: boolean
```

**Behavior**:
- Fetches all `companies` the user is a member of via `company_users`
- Stores selected `company_id` in `localStorage`
- Provides `company` throughout the entire app

---

### `src/lib/indian-tax-engine.ts`
**Pure TypeScript** — no React dependencies. All functions are deterministic.

**Exported Functions**:

| Function | Input | Output | Purpose |
|----------|-------|--------|---------|
| `calculateIncomeTax(input)` | Annual gross, basic, HRA, rent, PF deduction | New/Old regime tax, monthly TDS, rebate 87A | Full income tax calculation FY 2025-26 |
| `calculatePF(basicMonthly)` | Monthly basic salary | Employee 12%, employer split (3.67% EPF + 8.33% EPS), admin charges | PF breakdown |
| `calculateESI(grossMonthly)` | Monthly gross | Employee 0.75%, employer 3.25%, applicable flag | ESI calculation (only if ≤₹21,000/month) |
| `calculateProfessionalTax(gross, state)` | Monthly gross, state name | Monthly PT amount | State-wise professional tax lookup |
| `calculateMonthlyDeductions(input)` | Full employee pay input | Comprehensive deduction summary + net pay | Master function used in payroll |
| `getTdsRate(section, isCompany)` | TDS section code, entity type | TDS rate % | Vendor TDS rate lookup |

**Tax Slabs (FY 2025-26)**:
- New Regime: 0% (0–4L), 5% (4–8L), 10% (8–12L), 15% (12–16L), 20% (16–20L), 25% (20–24L), 30% (24L+)
- Old Regime: 0% (0–2.5L), 5% (2.5–5L), 20% (5–10L), 30% (10L+)
- Section 87A rebate: New regime (≤₹12L taxable), Old regime (≤₹5L taxable)

---

### `src/lib/session-manager.ts`
**Module-level singleton** — single instance per browser tab.

```typescript
startSessionMonitor(onTimeout: () => void) // Starts 30-min inactivity timer
stopSessionMonitor()                        // Clears timer + removes event listeners
```

**Tracked Events**: `mousedown`, `mousemove`, `keypress`, `scroll`, `touchstart`, `click`

**Timeout**: 30 minutes (`INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000`)

---

### `src/lib/supabase-untyped.ts`
Helper that provides access to Supabase client without strict TypeScript types — used for tables not yet in the generated types file.

```typescript
export function untypedFrom(table: string) {
  return (supabase as any).from(table);
}
```

⚠️ **Security Note**: This bypasses type checking. All usage should eventually be replaced with typed queries.

---

### `src/lib/seed-coa.ts`
**Purpose**: Seeds the Chart of Accounts for a new company.

```typescript
seedChartOfAccounts(supabase, companyId)
```

Inserts standard Indian accounting categories (Revenue, Expenses, Assets, Liabilities, Equity) with predefined account codes. Called by `SuperAdminDashboard` when a new startup is onboarded.

---

### `src/lib/pdf-generators.ts`
**Purpose**: Client-side PDF generation utilities.

Functions:
- `generatePayslipPDF(payslip, employee, company, month)` — Full payslip PDF
- `generatePFChallanPDF(payrollRun, payslips, employees, company)` — PF challan
- `generateESIChallanPDF(payrollRun, payslips, employees, company)` — ESI challan
- `generateECR(payrollRun, payslips, employees)` — ECR text file for EPFO portal

Implementation uses browser-native `window.print()` with a hidden iframe, or a custom canvas-based renderer.

---

### `src/lib/utils.ts`
```typescript
cn(...args): string   // tailwind-merge + clsx for class merging
```

Standard shadcn/ui utility function.

---

### Other Lib Files
| File | Purpose |
|------|---------|
| `src/lib/handleSupabaseError.ts` | Centralized Supabase error → user-friendly message mapping |
| `src/lib/date-utils.ts` | Financial year helpers, date formatting |
| `src/lib/format-utils.ts` | INR currency formatting, number abbreviations |
| `src/lib/compliance-seeder.ts` | Generates standard compliance items array |
| `src/lib/grant-utilization.ts` | Calculates grant utilization % from tranches/expenses |

---

## 🪝 Hooks

### `src/hooks/use-toast.ts`
TanStack Query-integrated toast hook — exposes `{ toast, dismiss }`.

### `src/hooks/use-mobile.tsx`
```typescript
useIsMobile(): boolean  // true if window width < 768px
```

### `src/hooks/use-ai-insight.ts`
**Purpose**: Generic hook for AI-powered insight panels.

```typescript
const insight = useAIInsight({ mode: "compliance_risk" | "cashflow_forecast" | ... });
// Returns: { data, loading, error, run: () => Promise<void> }
```

Calls `supabase.functions.invoke("firmyn-ai", { body: { mode, company_id } })`.

### `src/hooks/use-company-data.ts`
Cached TanStack Query hooks for common company data (eliminates duplicate fetches across components).

### `src/hooks/use-permissions-check.ts`
Convenience wrapper around `usePermissions()` for common permission checks.

### `src/hooks/use-outside-click.ts`
Closes dropdowns/modals when clicking outside a ref element.

---

## 🔌 Integrations

### `src/integrations/supabase/client.ts`
```typescript
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
```

Single Supabase client instance used throughout the app.

### `src/integrations/supabase/types.ts`
Auto-generated TypeScript types from `supabase gen types typescript`.

**Structure**:
```typescript
export type Database = {
  public: {
    Tables: {
      companies: { Row: ...; Insert: ...; Update: ... };
      employees: { Row: ...; Insert: ...; Update: ... };
      // ... all tables
    };
    Functions: {
      is_company_member: ...;
      calculate_grant_utilization: ...;
    };
    Enums: {
      app_role: "admin" | "founder" | ...;
      expense_status: "draft" | "submitted" | ...;
    };
  };
};
```

---

## 📐 Types

### `src/types/domain.ts`
Application-level domain types (not auto-generated):

```typescript
interface AuditLogEntry {
  id: string;
  company_id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

interface IncubationProgram { id, name, organization_name, program_type, status, created_at }
interface PolicyVersion { id, policy_type, version, title, content, is_current, created_at }
interface PlatformSetting { key, value, description, updated_by, updated_at }
```

---

## ⚡ Supabase Edge Functions

### `firmyn-ai`
**Location**: `supabase/functions/firmyn-ai/`  
**Runtime**: Deno/TypeScript  
**Auth**: Requires Bearer JWT token  

**Modes**:
| Mode | Input | Output |
|------|-------|--------|
| `dashboard` | `company_id` | `{ snapshot: {...} }` — company data snapshot |
| `chat` | `company_id`, `question` (message array) | SSE stream of Gemini tokens |
| `cashflow_forecast` | `company_id`, `question` | JSON insight + recommendation |
| `compliance_risk` | `company_id`, `question` | `{ summary, scored_items[] }` |
| `regulatory_alerts` | `company_id`, `question` | `{ alerts[] }` |
| `guided_actions` | `company_id`, `question` | `{ actions[] }` |
| `recurring_patterns` | `company_id`, `question` | Spending pattern analysis |
| `document_expiry` | `company_id`, `question` | `{ missing_documents[] }` |

**Security**: Validates `auth.uid()` against `company_users` before returning any data.

### `invite-users`
**Location**: `supabase/functions/invite-users/`  
**Purpose**: Send email invitations to join the platform  

**Input**:
```json
{
  "emails": ["user@startup.com"],
  "company_id": "uuid",
  "role": "founder"
}
```

**Process**: Calls `supabase.auth.admin.inviteUserByEmail()` → creates auth user → creates `company_users` record with `approval_status: "pending"`

---

## 🗃️ Database Migrations Overview

62 migration files in chronological order. Key groups:

### Foundation (Migration 1 — `20260210125419`)
Creates: `companies`, `company_users`, `projects`, `project_budget_heads`, `milestones`, `contacts`, `expense_categories`, `expenses`, `invoices`, `invoice_items`, `payments`, `ewaybills`, `employees`, `payroll_runs`, `payslips`, `assets`, `items`, `stock_moves`, `documents`, `approvals`, `audit_log`, `grants`, `grant_tranches`, `tranche_links`, `company_profiles`, `readiness_tech`, `readiness_tech_evidence`, `readiness_brl_snapshots`, `readiness_signals`, `ip_assets`, `ip_evidence`, `investment_readiness_reports`

**RLS Functions**: `is_company_member(cid uuid)`, `has_role(_user_id, _role)`

### Subsequent Migrations add:
- `bank_accounts`, `bank_transactions`, `chart_of_accounts`
- `compliance_items`, `compliance_completions`, `business_locations`
- `cap_table_entries`, `funding_rounds`, `founder_agreements`, `esop_grants`, `equity_events`
- `convertible_instruments`, `external_contributors`
- `board_meetings`, `board_resolutions`, `risk_items`, `contracts`
- `tasks`, `reimbursements`, `salary_revisions`
- `module_permissions`, `user_module_overrides`, `scoped_access`
- `platform_settings`, `policy_versions`, `policy_acceptances`
- `incubation_programs`, `stakeholder_registrations`, `subscriptions`
- `investor_contacts`, `weekly_reflections`
- `csr_grants`, `activity_log`, `payment_acknowledgements`
- `skill_development_programs`, `skill_program_participants`
- Various RLS policy additions and column alterations

**RLS Pattern** — all tables use:
```sql
CREATE POLICY "Members can manage X" ON public.X
  FOR ALL USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));
```

---

## 🕸️ Dependency Map

```
App.tsx
├── AuthProvider (lib/auth.tsx)
│   └── uses: supabase.auth.onAuthStateChange
│   └── uses: session-manager.ts (startSessionMonitor / stopSessionMonitor)
├── CompanyProvider (lib/company-context.tsx)
│   └── reads: companies, company_users
├── PermissionsProvider (lib/permissions.tsx)
│   └── reads: company_users, module_permissions, user_module_overrides, scoped_access
│
├── TodayDashboard.tsx
│   ├── reads: bank_accounts, expenses, invoices, payslips, milestones, compliance_items, grants, tasks, activity_log
│   └── invokes: firmyn-ai (mode: dashboard)
│
├── Finance.tsx (MoneyPage)
│   ├── PLStatement ← expenses, invoices, payslips, assets
│   ├── CashflowStatement ← bank_transactions
│   ├── BankReconciliation ← bank_accounts, bank_transactions, expenses
│   ├── ReceivablesAging ← invoices, invoice_payments
│   ├── GSTReport ← invoices, expenses
│   └── AssetDepreciation ← assets
│
├── Payroll.tsx
│   ├── reads/writes: employees, payroll_runs, payslips, reimbursements
│   └── uses: indian-tax-engine.ts (calculateMonthlyDeductions)
│         uses: pdf-generators.ts (generatePayslipPDF, etc.)
│
├── Compliance.tsx
│   ├── reads/writes: compliance_items, compliance_completions, business_locations
│   └── uses: useAIInsight (compliance_risk, regulatory_alerts, document_expiry)
│
├── Ownership.tsx
│   └── reads/writes: cap_table_entries, funding_rounds, founder_agreements, esop_grants, equity_events, convertible_instruments, external_contributors, csr_grants
│
├── FirmynAI.tsx
│   └── invokes: firmyn-ai Edge Function (mode: chat, SSE streaming)
│
└── SuperAdminDashboard.tsx
    └── reads: companies, company_users, incubation_programs, audit_log, platform_settings, policy_versions, activity_log, documents
    └── invokes: invite-users Edge Function
```

---

## 📊 Enums Reference

### Database Enums
```sql
app_role:        admin | founder | accountant | hr | project_manager | viewer
project_type:    project | admin | capital | research | program
contact_type:    customer | vendor
expense_status:  draft | submitted | approved | paid | rejected
document_entity: expense | invoice | project | employee | payment | other
approval_status: draft | submitted | approved | rejected | locked
evidence_status: self_declared | evidence_backed | reviewer_verified
share_scope:     internal | incubator | investor
report_status:   draft | final
ip_type:         patent | provisional_patent | trademark | copyright | design | trade_secret | license | research_mou
stock_move_type: in | out | issue_to_project | adjustment
```

### Extended Roles (TypeScript, not DB enum)
```typescript
"finance" | "csr_grantor" | "incubator_admin" | "funding_reviewer"
| "investor" | "super_admin" | "auditor" | "employee" | "vendor"
```

---

## 🎨 Design System

### Color Tokens (CSS Variables — `src/index.css`)
```css
--background        /* Page background */
--foreground        /* Primary text */
--card              /* Card background */
--primary           /* Brand color (blue) */
--secondary         /* Secondary UI elements */
--muted             /* Muted text and backgrounds */
--accent            /* Hover states */
--destructive       /* Error states (red) */
--warning           /* Warning states (amber) */
--border            /* Border color */
--chart-1 ... --chart-5  /* Data visualization colors */
```

### Typography
- Font: System default / Geist (applied in CSS body)
- Sizes follow Tailwind scale (xs, sm, base, lg, xl, 2xl, 3xl)

### Animation Classes
- `animate-fade-in` — All page-level components use this for appears
- `animate-spin` — Loading spinners
- Framer Motion used for sidebar transitions and card animations

---

## 🧪 Testing

### Structure
```
src/
└── __tests__/
    ├── components/
    │   └── (component tests)
    └── lib/
        └── (utility tests)
```

### Running Tests
```bash
npm run test          # Run all tests once
npm run test:watch    # Watch mode with hot reload
```

### Test Setup (`vitest.config.ts`)
- Environment: `jsdom`
- Setup file: `src/test/setup.ts`
- Coverage: `@vitest/coverage-v8`

> **Note**: Test coverage is minimal (mostly scaffolded). Core business logic in `indian-tax-engine.ts` is the highest-priority area for unit tests.

---

*For features and user-facing documentation, see [README.md](./README.md)*  
*Platform: Firmyn — Built for the Indian startup ecosystem*
