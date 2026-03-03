# 🚀 Firmyn — Startup Operations & Compliance Platform

> **Unified startup operating system for Indian startups** — Finance, Payroll, Governance, Compliance, Ownership, Projects, and AI-powered insights all in one place.

[![Built with Vite](https://img.shields.io/badge/Vite-5.x-646CFF?logo=vite)](https://vitejs.dev/)
[![React 18](https://img.shields.io/badge/React-18.x-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?logo=supabase)](https://supabase.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)

---

## 📖 What Is Firmyn?

**Firmyn** (branded as *Startup Ledger Pro* in the repo) is a **multi-role SaaS platform** purpose-built for the Indian startup ecosystem. It serves as the single operational nerve-center for startups that receive government grants, work within incubators, or are pursuing investment readiness.

### Who Is It For?

| User Type | What They Get |
|-----------|--------------|
| **Startup Founders / Admins** | Full operations: finance, payroll, compliance, documents, governance |
| **Accountants / Finance Teams** | P&L, GST, bank reconciliation, TDS tracker |
| **HR Managers** | Employee master, payroll runs, PF/ESI, reimbursements |
| **Project Managers** | Milestone tracking, grant tranche management, procurement |
| **Incubator Admins** | Portfolio dashboard, startup monitoring, program management |
| **Investors** | Data room access, portfolio view, startup discovery |
| **Funding Agencies** | Application review, grant disbursement tracking |
| **Platform Super Admins** | User management, audit logs, platform settings, policies |

---

## 🔥 Key Features

### 💰 Money & Finance
- **Chart of Accounts (COA)** — Full double-entry accounting setup
- **Profit & Loss Statement** — Accrual basis; Revenue ‑ Expenses ‑ Payroll ‑ Depreciation
- **Cashflow Report** — Derived from real bank statement transactions
- **Bank Reconciliation** — Import bank statements, match to expenses/invoices
- **GST Reports** — GSTR-1 (outward supplies) and GSTR-3B (tax liability) summaries
- **Receivables Aging** — 0–30, 31–60, 61–90, 90+ day buckets
- **Procurement Module** — Purchase orders, vendor management, payment tracking
- **Sales / Invoicing** — GST-compliant invoice generation, partial payments
- **TDS Tracker** — Section 194C, 194J, 194H, 194I, 194A, 194Q, 194R
- **Expense Management** — Draft → Submitted → Approved → Paid workflow
- **Reimbursements** — Employee expense claim approval flow
- **Asset Management** — Depreciation (straight-line), lifecycle tracking
- **Lease Management** — Rent due alerts, lease tracking
- **Vendor Acknowledgements** — Payment confirmation from vendors

### 👥 People & Payroll
- **Employee Master** — Full profile including PAN, bank details, UPI, salary structure
- **Indian Tax Engine** — Auto-calculates PF (12%), ESI (0.75%/3.25%), PT (state-wise), TDS (Old & New regime)
- **Payroll Runs** — Generate payslips for all active employees in one click
- **Payslip PDFs** — Downloadable payslips with full salary breakdown
- **PF/ESI Challans** — ECR downloads, PF & ESI challan PDF generation
- **Salary Revision History** — Increment tracking with effective dates
- **Skill Development Programs** — Training programs with pre/post assessment scores
- **Org Structure** — Visual organization chart
- **Reimbursements Inline** — Manage within the payroll section

### 📋 Projects & Grants
- **Project Workspace** — Budget heads, milestones, tasks, documents per project
- **Grant Management** — Tranches, utilization tracking, tranche risk (RED/AMBER/GREEN)
- **Milestone Tracking** — Completion %, due dates, project linkages
- **CSR Grant Finder** — Search and apply for CSR grants from MNC CSR programs
- **Grant Catalog** — Government scheme discovery
- **Founder Applications** — Apply to incubator programs from within the platform
- **Grant Utilization RPC** — Backend stored procedure for utilization % calculation

### 📊 Reports & Readiness
- **Investment Readiness Score** — Calculated across financials, compliance, team, documents
- **Loan Readiness Report** — CIBIL-style readiness indicator
- **Portfolio Report** — For incubators: holistic portfolio PDF generation
- **Investor Data Room** — Share curated documents with investors (access control)
- **Due Diligence Checklist** — Pre-investment checklist with evidence tracking

### 🏛️ Governance
- **Board Meetings** — Minutes, resolutions, attendance tracking
- **Risk & Contracts** — Risk register, contract repository
- **IP Assets** — Patents, trademarks, copyrights tracker
- **Decision Log** — Board-level decisions with timestamps
- **Business Locations** — Multi-GSTIN location management

### ✅ Compliance
- **Compliance Calendar** — GST, MCA/ROC, TDS, Payroll, License deadlines
- **Auto-seed Templates** — One-click generation of all standard Indian compliance items
- **Multi-location GSTIN** — Per-GSTIN compliance tracking
- **Compliance Export** — Export calendar to CSV/Excel
- **Compliance Completions** — Mark items complete with history

### 🗂️ Documents & Upload Center
- **Document Vault** — Categorized storage linked to expenses, invoices, employees
- **Upload Center** — Drag-and-drop with automatic classification
- **Data Room** — Investor-accessible curated document sharing
- **Document Expiry Alerts** — AI-powered reminders for expiring documents

### 🤖 Firmyn AI Advisor
- **Streaming Chat** — Real-time Gemini-powered AI responses
- **Company Data Snapshot** — AI reads your actual financials before answering
- **Quick Questions** — Pre-built prompts: burn rate, investor readiness, compliance
- **Dashboard Insights** — Automated AI insights on the Today page
- **Specialized Modes** — `dashboard`, `cashflow_forecast`, `compliance_risk`, `regulatory_alerts`, `guided_actions`, `recurring_patterns`, `document_expiry`

### 👁️ Ownership & Cap Table
- **Cap Table** — Shareholder registry with equity %, shares, investment amount
- **Ownership Pie Chart** — Visual equity distribution
- **Funding Rounds** — Pre-seed, Seed, Series A/B, Bridge, Debt
- **Founder Vesting** — Cliff + vesting schedule with auto-calculated vested %
- **ESOP Grants** — Employee stock options with vesting tracker
- **Convertible Instruments** — SAFEs, convertible notes
- **Non-Dilutive Funding** — Grants and government funding (separate from equity)
- **Advisors / External Contributors** — Equity-for-advisory tracking
- **Ownership Timeline** — Chronological equity event log

### 🔐 Trust & Security Page
- **Consent History** — GDPR-style data consent management
- **Cookie Consent Banner** — Persistent cookie consent
- **Data Policies** — Privacy policy, terms of use display

### 📡 Today Dashboard (Smart Command Center)
- **Greeting Banner** — Personalized, shows operational runway
- **Financial Summary Cards** — Cash in bank, runway, cash exhaustion date, grant utilization
- **Required Actions Feed** — Overdue tasks, payments, filings, missing receipts, investor follow-ups
- **Compliance Deadlines Widget** — Next 30 days at a glance
- **Milestone Quick Updates** — Mark milestones done from the home screen
- **Grant Tranche Risk** — RED/AMBER status surfaced on dashboard
- **AI Insights Panel** — Firmyn AI recommendations
- **Activity Feed** — Recent platform activity
- **Weekly Reflection Card** — Founder weekly check-in

---

## 🗺️ Application Routes

### Public Routes
| Route | Component | Description |
|-------|-----------|-------------|
| `/auth` | `Auth.tsx` | Login / Registration |
| `/reset-password` | `ResetPassword.tsx` | Password reset flow |
| `/confirm-payment` | `ConfirmPayment.tsx` | External payment confirmation (unauthenticated) |

### Protected Routes (Role-Aware)
| Route | Component | Visible To |
|-------|-----------|------------|
| `/` | `HomePage` → role-based dashboard | All authenticated users |
| `/money` | `MoneyPage.tsx` | Startup roles |
| `/projects` | `Projects.tsx` | Startup roles |
| `/projects/:projectId` | `ProjectWorkspace.tsx` | Startup roles |
| `/documents` | `DocumentsHub.tsx` | All roles |
| `/reports` | `ReportsHub.tsx` | Startup roles |
| `/people` | `Payroll.tsx` | Startup roles (HR/Admin/Founder) |
| `/governance` | `GovernancePage.tsx` | Startup roles |
| `/compliance` | `CompliancePage.tsx` | Startup roles |
| `/ownership` | `Ownership.tsx` | Startup roles |
| `/team` | `TeamPage.tsx` | Startup roles |
| `/settings` | `SettingsHub.tsx` | All roles |
| `/ask-firmyn` | `FirmynAI.tsx` | All roles |
| `/help` | `HelpCenter.tsx` | All roles |
| `/docs` | `DocumentationPage.tsx` | All roles |
| `/trust` | `TrustSecurity.tsx` | All roles |
| `/pre-onboarding` | `PreOnboardingChecklist.tsx` | Startup roles |
| `/stakeholder-views` | `StakeholderViewsTab` | Admin/Founder |
| `/reports/grants/saved` | `SavedGrants.tsx` | Startup roles |
| `/reports/grants/catalog` | `GrantCatalog.tsx` | Startup roles |
| `/reports/grants/:schemeId` | `GrantDetail.tsx` | Startup roles |
| `/projects/applications` | `FounderApplications.tsx` | Startup roles |

### Role-Specific Dashboards (rendered at `/`)
| Role | Dashboard Component |
|------|---------------------|
| `incubator_admin` | `IncubatorDashboard.tsx` |
| `funding_reviewer` | `FundingAgencyDashboard.tsx` |
| `investor` | `InvestorDashboard.tsx` |
| `super_admin` | `SuperAdminDashboard.tsx` |
| All others | `TodayDashboard.tsx` |

### Legacy Redirects (backward compatibility)
`/grants` → `/projects?tab=grant-finder`, `/payroll` → `/people`, `/consent` → `/trust?tab=consent`, and ~20 more redirect mappings.

---

## 🧑‍🤝‍🧑 User Roles & Access Control

### Platform Roles
```
admin | founder | accountant | hr | project_manager | viewer | auditor |
investor | vendor | employee | finance | csr_grantor |
incubator_admin | funding_reviewer | super_admin
```

### Role Categories
| Category | Roles | Default Home |
|----------|-------|-------------|
| `startup` | admin, founder, accountant, hr, project_manager, viewer, auditor, employee, finance, vendor, csr_grantor | TodayDashboard |
| `incubator` | incubator_admin | IncubatorDashboard |
| `funding_agency` | funding_reviewer | FundingAgencyDashboard |
| `investor` | investor | InvestorDashboard |
| `platform_admin` | super_admin | SuperAdminDashboard |

### Permission System
Permissions are checked at **three layers**:
1. **Role-level** (`module_permissions` table) — base permissions per role
2. **Per-user overrides** (`user_module_overrides` table) — granular per-user exceptions
3. **Scoped access** (`scoped_access` table) — restrict user to specific projects/data

Actions: `can_read`, `can_create`, `can_approve`, `can_export`

### Approval Workflow
New users start as `pending` approval status → redirect to `PendingApproval` page → `super_admin` or `admin` approves → full access granted.

---

## 🔄 User Flow / Workflow

### New User Onboarding
```
1. Register at /auth (email + password)
2. Join/create company → status: "pending"
3. See PendingApproval page
4. Admin approves in Settings or SuperAdmin Dashboard
5. Full access granted → redirect to Today Dashboard
6. Pre-Onboarding Checklist guides setup:
   - Add company details
   - Set up bank accounts
   - Add first project/grant
   - Enter employees
   - Seed compliance calendar
   - Upload key documents
```

### Payroll Workflow
```
1. Add employees with salary structure, PAN, bank details
2. Enable PF/ESI per employee
3. Click "Run Payroll" → select month → preview (auto-calculates deductions)
4. Confirm → payslips generated for all active employees
5. Finalize payroll run → PF/ESI compliance reminders auto-created
6. Download individual payslip PDFs
7. Download ECR (for PF portal) + PF/ESI challans
```

### Expense & Payment Workflow
```
1. Create expense → status: "draft"
2. Attach receipt via Upload Center
3. Submit for approval
4. Approver reviews → approve or reject
5. Payment recorded → status: "paid"
6. Bank transaction matched in reconciliation
7. Vendor sends payment acknowledgement
```

### Grant Management Workflow
```
1. Create project with budget heads
2. Link grant to project → add tranches
3. Record received tranches with dates/amounts
4. Expenses automatically tracked against project budget
5. Grant utilization % tracked in real-time
6. Milestone updates trigger tranche risk recalculation
7. Export grant utilization report for donor
```

### Compliance Workflow
```
1. Auto-seed all standard compliance items (one click)
2. Compliance calendar shows upcoming/overdue items
3. Color-coded urgency (red = overdue, yellow = due soon)
4. Mark items complete → completion history logged
5. Payroll finalization auto-creates PF/ESI compliance items
6. AI risk scores prioritize which items need attention first
```

### Investor Data Room Workflow
```
1. Upload documents to vault
2. Mark select documents for investor sharing
3. Investor can view via InvestorDataRoom component
4. Consent history tracks who accessed what and when
5. Investment readiness score visible to investors
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| **React** | 18.3.x | UI framework |
| **TypeScript** | 5.8.x | Type safety |
| **Vite** | 5.4.x | Build tool & dev server |
| **TailwindCSS** | 3.4.x | Utility-first styling |
| **shadcn/ui** | Latest | Component library (Radix UI + Tailwind) |
| **Radix UI** | Multiple | Accessible primitives (Dialog, Select, Tabs, etc.) |
| **Framer Motion** | 12.x | Page & component animations |
| **React Router DOM** | 6.30.x | Client-side routing |
| **TanStack Query** | 5.83.x | Server state management, caching |
| **React Hook Form** | 7.x | Form state management |
| **Zod** | 3.x | Form validation schemas |
| **Recharts** | 2.x | Charts (Line, Pie, Bar) |
| **date-fns** | 3.x | Date manipulation |
| **Lucide React** | 0.462.x | Icon library |
| **React Markdown** | 10.x | Render AI responses as markdown |
| **Sonner** | 1.7.x | Toast notifications |
| **next-themes** | 0.3.x | Dark/light mode |
| **cmdk** | 1.x | Command palette |
| **embla-carousel-react** | 8.x | Carousel component |
| **vaul** | 0.9.x | Drawer/sheet component |
| **input-otp** | 1.x | OTP input |
| **react-resizable-panels** | 2.x | Panel layouts |
| **react-day-picker** | 8.x | Date picker |

### Backend & Database
| Technology | Purpose |
|-----------|---------|
| **Supabase** | BaaS — Postgres + Auth + Storage + Edge Functions |
| **PostgreSQL** | Primary database (managed by Supabase) |
| **Row Level Security (RLS)** | Multi-tenant data isolation |
| **Supabase Auth** | Email/password authentication, JWT tokens |
| **Supabase Edge Functions** | Serverless functions (Deno/TypeScript) |
| **Supabase Storage** | File uploads (documents, PDFs) |
| **Supabase Realtime** | Live subscriptions (activity feed) |

### AI
| Technology | Purpose |
|-----------|---------|
| **Google Gemini** | AI Advisor (via Supabase Edge Function `firmyn-ai`) |
| **Server-Sent Events (SSE)** | Streaming AI responses token-by-token |

### Development Tools
| Tool | Purpose |
|------|---------|
| **ESLint** | Code linting |
| **Vitest** | Unit testing |
| **@testing-library/react** | Component testing |
| **jsdom** | DOM simulation for tests |
| **PostCSS** | CSS processing |
| **Bun** | Package manager (lockfile present) |
| **lovable-tagger** | Component metadata |

---

## 🗄️ Database Schema Overview

The database has **62 migration files** and contains **~60+ tables**. Key tables:

### Core
| Table | Description |
|-------|-------------|
| `companies` | Multi-tenant root — every row belongs to a company |
| `company_users` | User ↔ Company membership with role & approval status |
| `module_permissions` | Role-based permission matrix |
| `user_module_overrides` | Per-user permission overrides |
| `scoped_access` | User data access scoping |
| `audit_log` | Immutable audit trail of all significant actions |
| `activity_log` | Platform usage events |

### Finance
| Table | Description |
|-------|-------------|
| `expenses` | All business expenses with GST, approval workflow |
| `invoices` | Sales invoices with GST, due dates |
| `invoice_items` | Line items per invoice (HSN/SAC, quantities) |
| `invoice_payments` | Partial payment records |
| `bank_accounts` | Company bank accounts with running balance |
| `bank_transactions` | Imported bank statement lines |
| `chart_of_accounts` | Double-entry accounting COA |
| `payments` | Payment records |
| `payment_acknowledgements` | Vendor payment confirmations |

### Payroll
| Table | Description |
|-------|-------------|
| `employees` | Full employee records with salary structure |
| `payroll_runs` | Monthly payroll batches |
| `payslips` | Individual payslips per employee per run |
| `reimbursements` | Employee expense claims |
| `salary_revisions` | Salary history and increment tracking |
| `skill_development_programs` | Training programs |
| `skill_program_participants` | Employee participation records |

### Projects & Grants
| Table | Description |
|-------|-------------|
| `projects` | All projects (admin, capital, research, program) |
| `project_budget_heads` | Budget categories per project |
| `milestones` | Project milestones with completion % |
| `tasks` | Auto-generated and manual tasks |
| `grants` | Government / CSR grants |
| `grant_tranches` | Phased grant disbursements |
| `tranche_links` | Link tranches to specific expenses |
| `csr_grants` | CSR-specific grant applications |

### Ownership
| Table | Description |
|-------|-------------|
| `cap_table_entries` | Shareholder register |
| `funding_rounds` | Investment rounds (equity + non-dilutive) |
| `founder_agreements` | Founder vesting schedules |
| `esop_grants` | Employee stock options |
| `equity_events` | Timeline of ownership changes |
| `convertible_instruments` | SAFEs, convertible notes |
| `external_contributors` | Advisors with equity promises |

### Compliance & Governance
| Table | Description |
|-------|-------------|
| `compliance_items` | All compliance deadlines with status |
| `compliance_completions` | Completion history log |
| `business_locations` | Multi-location GSTIN management |
| `board_meetings` | Meeting records with minutes |
| `board_resolutions` | Formal resolutions |
| `ip_assets` | Patents, trademarks, copyrights |
| `risk_items` | Risk register |
| `contracts` | Contract repository |

### Platform (Super Admin)
| Table | Description |
|-------|-------------|
| `incubation_programs` | Programs run by incubators |
| `platform_settings` | Key-value platform configuration |
| `policy_versions` | Terms of service, privacy policy versioning |
| `policy_acceptances` | User consent to policies |
| `stakeholder_registrations` | Investor/incubator registrations |
| `subscriptions` | Subscription plans per company |
| `investor_contacts` | Portfolio CRM for investors |

### Documents & Reports
| Table | Description |
|-------|-------------|
| `documents` | File references (Supabase Storage paths) |
| `readiness_tech` | Technology Readiness Level (TRL 1–9) |
| `readiness_brl_snapshots` | Business Readiness Level snapshots |
| `investment_readiness_reports` | Generated readiness reports |
| `weekly_reflections` | Founder weekly check-ins |

---

## 🔒 Security Measures

| Measure | Implementation |
|---------|---------------|
| **Row Level Security (RLS)** | Every table has RLS enabled; users can only access data for their company |
| **JWT Authentication** | Supabase JWT tokens; token refresh handled automatically |
| **Session Inactivity Timeout** | 30-minute inactivity auto-logout via `session-manager.ts` |
| **Content Security Policy** | CSP header in `index.html` restricting script/style/connect sources |
| **X-Frame-Options: DENY** | Prevents clickjacking |
| **X-Content-Type-Options: nosniff** | Prevents MIME sniffing |
| **Strict Referrer Policy** | `strict-origin-when-cross-origin` |
| **Approval Gate** | New users see `PendingApproval` until manually approved |
| **Role-Based Access** | Each action checked against `module_permissions` + overrides |
| **Scoped Access** | Users can be restricted to specific projects/data |
| **Error Boundary** | Global `ErrorBoundary` component prevents full app crashes |
| **Supabase Error Handler** | Centralized error handling with user-friendly messages |
| **Auth Guards** | `ProtectedRoutes` → `ApprovalGate` → `AppLayout` pipeline |
| **PKCE Auth Flow** | Supabase uses PKCE for secure OAuth |
| **No Secret Keys in Client** | Only `VITE_SUPABASE_PUBLISHABLE_KEY` (anon key) exposed; secrets in Edge Functions |

---

## ⚙️ SEO Optimizations

| Element | Implementation |
|---------|---------------|
| **Title Tag** | `Firmyn — Startup Operations & Compliance` |
| **Meta Description** | "Unified startup operations, CSR/grant utilization, compliance, and investment readiness platform for Indian startups." |
| **Open Graph Tags** | `og:title`, `og:description`, `og:image`, `og:type` |
| **Twitter Card** | `twitter:card` (summary_large_image), `twitter:title`, `twitter:description`, `twitter:image` |
| **Author Meta** | `name="author" content="Firmyn"` |
| **Viewport Meta** | `initial-scale=1.0` |
| **Favicon** | `/favicon.png` |
| **Semantic HTML** | `<html lang="en">` declared |

> **Note**: Since this is a React SPA, most content is behind authentication. SEO is intentionally focused on the auth landing page rather than inner pages — a common B2B SaaS pattern. Server-Side Rendering (SSR) is not used, which limits organic search indexability.

---

## 🚨 Known Issues & Security Vulnerabilities

### Critical / High Risk

1. **`.env` File Contains Live Supabase Anon Key Committed to Git**
   - `VITE_SUPABASE_PUBLISHABLE_KEY` is committed in `.env`. While the anon key is "public" by design (it's rate-limited by Supabase), having the project ID and URL committed enables targeted attacks on the Supabase project.
   - *Fix*: Add `.env` to `.gitignore`; use `.env.example` instead.

2. **No Input Sanitization for Free-Text Fields**
   - Employee names, expense descriptions, company names, etc. are inserted directly into Supabase without server-side sanitization beyond what Supabase's parameterized queries provide. Supabase does prevent SQL injection, but XSS via stored malicious content rendered as raw HTML is possible if any field ever gets rendered with `dangerouslySetInnerHTML`.
   - *Fix*: Audit all fields rendered as HTML; add DOMPurify for any markdown/rich-text.

3. **No Rate Limiting on Client-Side Supabase Calls**
   - All Supabase queries are direct from the browser. An authenticated user with DevTools can run unlimited queries per second.
   - *Fix*: Implement API Gateway or Supabase rate limiting rules.

4. **Firmyn AI Endpoint Uses Bearer Token from Client**
   - The AI endpoint receives the user's Supabase JWT directly. If the token is intercepted or the Edge Function has a bug, it could expose company data.
   - *Fix*: Validate JWT and company membership inside every Edge Function.

5. **`company_id` Trusts Client-Supplied Value**
   - In `TodayDashboard.tsx` and other pages, `company.id` comes from client-side context. If `company-context.tsx` has a bug where a user can switch company context, they could query another company's data (the RLS `is_company_member()` check would catch this, but only if RLS is correctly configured on every table).
   - *Fix*: Periodic RLS audit; never bypass RLS for admin convenience.

6. **Super Admin Supabase Queries Are Not Filtered by Admin-Only RLS**
   - `SuperAdminDashboard.tsx` queries `companies`, `company_users`, `audit_log`, etc. The only protection is the `role === "super_admin"` check in the React component. If the client-side role check is bypassed (user edits localStorage/JWT), and the RLS policies allow `super_admin` to see all companies, they could see all platform data.
   - *Fix*: Add server-side function/view accessible only to super admins.

7. **Anon Supabase Key Exposed in OG Image URL**
   - The `index.html` OG image URL contains a signed Google Storage URL with expiry and credentials. This expires but is still a minor information leak.

### Medium Risk

8. **No CSRF Protection on Edge Function Calls**
   - AI and invite Edge Functions are called with Bearer tokens. No CSRF token is verified, though the `Authorization` header requirement mitigates most CSRF attacks.

9. **Bank Account Numbers Stored in Plaintext**
   - Employee bank account numbers, IFSC codes, and PAN numbers are stored in the `employees` table as plaintext. These are sensitive PII/financial data.
   - *Fix*: Use Supabase Vault or column-level encryption for sensitive fields.

10. **PAN Number Shown in Forms Without Masking**
    - Employee PAN is displayed in forms without any masking (e.g., `ABCDE1234F` shown fully).
    - *Fix*: Mask PAN display: `ABCDE####F`; only show full value to HR/Admin on demand.

11. **No File Type Validation on Document Upload**
    - Upload Center sends files directly to Supabase Storage without strict MIME type validation visible in the code, risking malicious file uploads.
    - *Fix*: Validate file types both client-side and in Edge Function; scan for malware.

12. **Unlimited User Invitation Without Quota Enforcement in Client**
    - `max_users` per company is set in the DB, but it's not enforced in the invite-users Edge Function call from the client.
    - *Fix*: Check current user count vs `max_users` inside the invite Edge Function.

### Low Risk / Improvements

13. **No Audit Log for Read Operations**
    - Audit log only captures writes. Someone reading sensitive investor data or payroll data leaves no trace.

14. **Session Monitor Has a Race Condition**
    - `session-manager.ts` uses a module-level singleton. Multiple provider renders could create conflicting timers.

15. **`untypedFrom()` Bypasses TypeScript Type Safety**
    - Several tables are queried via `supabase-untyped.ts` which uses `as any` casts, silently swallowing type errors.

16. **No Pagination on Large Data Sets**
    - `TodayDashboard.tsx` fetches ALL expenses, ALL invoices, ALL compliance items for a company at once. For large companies this causes slow load times and could hit Supabase row limits.
    - *Fix*: Add server-side pagination or cursor-based loading.

17. **Weekly Reflection Data Exposed to All Company Members**
    - Weekly reflections may be personal thoughts that other team members shouldn't see.

18. **No 2FA / MFA Support**
    - Only email+password login. No TOTP/FIDO2 support.

---

## 💡 Improvements That Can Be Made

### Feature Improvements
1. **Multi-currency Support** — Currently hardcoded to INR; add USD/EUR for international startups
2. **Invoice E-way Bill Integration** — Direct e-way bill generation via NIC API
3. **GST Return Filing** — Direct GSTN API integration for filing GSTR-1 and GSTR-3B
4. **Bank API Integration** — Direct bank feeds via Account Aggregator (Finvu, Perfios) instead of manual CSV upload
5. **Automated TDS Challan Filing** — Integration with NSDL/TIN for 26AS reconciliation
6. **MCA Portal Integration** — Auto-fetch ROC filing status
7. **EPFO Portal Integration** — Auto-submit ECR via API
8. **Real Board Meeting Scheduling** — Calendar integration (Google Calendar, Outlook)
9. **E-signature** — DocuSign/Digio integration for contracts and founder agreements
10. **Vendor Portal** — Separate login for vendors to submit invoices and track payments
11. **Employee Self-Service Portal** — Employees view payslips, apply for reimbursements themselves
12. **Subscription Billing** — Stripe/Razorpay integration for platform subscription payments
13. **Mobile App** — React Native companion for on-the-go expense capture and approvals
14. **Webhooks** — Notify external systems (Slack, email) on compliance deadlines

### Performance Improvements
1. **Virtual Scrolling** — For large employee/expense tables
2. **React Query Infinite Queries** — Cursor-based pagination for all list views
3. **Supabase Edge Caching** — Cache AI snapshots for 5 minutes instead of re-fetching
4. **Code Splitting** — Additional lazy loading beyond OrgStructure and FounderProfile
5. **Progressive Loading** — Load dashboard cards independently, not all-or-nothing

### Code Quality Improvements
1. **Remove `any` casts** — Replace all `supabase-untyped.ts` usage with proper typed queries
2. **Shared form components** — Employee form appears twice (Add + Edit); extract to a single component
3. **API layer abstraction** — Move Supabase calls to a service layer, not directly in components
4. **Error boundaries per page** — Currently one global error boundary; add per-module boundaries
5. **Comprehensive test coverage** — Only scaffold tests exist; add integration tests for core flows
6. **Environment validation** — Use Zod to validate env vars at startup

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or Bun
- Supabase project (or use the existing project ID in `.env`)

### Installation
```bash
# Install dependencies
npm install
# or
bun install

# Start development server
npm run dev
# → Runs at http://localhost:8080
```

### Environment Variables
```env
VITE_SUPABASE_PROJECT_ID=your_project_id
VITE_SUPABASE_URL=https://your_project_id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
```

### Database Setup
```bash
# Apply all migrations to your Supabase project
supabase db push
# or use the Supabase dashboard -> SQL editor to run migrations in order
```

### Build for Production
```bash
npm run build
# Output in /dist directory
```

### Run Tests
```bash
npm run test        # Single run
npm run test:watch  # Watch mode
```

---

## 📁 Project Structure

> See `CODE_STRUCTURE.md` for a detailed file-by-file breakdown.

```
startup-ledger-pro/
├── src/
│   ├── App.tsx              # Router, auth providers, route definitions
│   ├── main.tsx             # React entry point
│   ├── pages/               # 59 page-level components
│   ├── components/          # 26 component categories
│   ├── lib/                 # Business logic, utilities, engines
│   ├── hooks/               # Custom React hooks
│   ├── integrations/        # Supabase client + generated types
│   └── types/               # Domain type definitions
├── supabase/
│   ├── migrations/          # 62 SQL migration files
│   └── functions/           # Edge Functions (AI, invite, etc.)
├── public/                  # Static assets
├── index.html               # Entry HTML with SEO + CSP headers
└── vite.config.ts           # Build configuration
```

---

## 🏆 Core Benefits

1. **All-in-one for Indian Startups** — Replaces 8–10 separate tools (Tally, Razorpay Payroll, Zoho Compliance, etc.)
2. **Grant-First Design** — Built specifically for startups receiving government/CSR grants; tracks utilization with tranche risk
3. **Indian Tax Compliance Built-In** — PF, ESI, Professional Tax (state-wise), TDS sections, GST — all automated
4. **Multi-Role Platform** — Serves the entire startup ecosystem: founders, incubators, investors, government in one platform
5. **AI-Powered Advisor** — Real-time company data fed to Gemini AI for specific, actionable answers
6. **Investor-Ready Data Room** — Structured document sharing that demonstrates financial discipline to investors
7. **Audit Trail** — Every significant action logged; ready for statutory audits and incubator reviews
8. **Investment Readiness Score** — Objective, data-driven score that motivates startups to complete their operations

---

*Built with ❤️ for the Indian startup ecosystem | Platform: Firmyn*
