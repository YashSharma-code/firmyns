import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import { rateLimitCheck, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const rl = rateLimitCheck(req, 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterMs!, corsHeaders);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const lovableApiKey = process.env.GEMINI_API_KEY;
    if (!lovableApiKey) throw new Error("GEMINI_API_KEY not configured");

    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) throw new Error("No auth header");
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await authClient.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");
    const userId = user.id;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { mode, company_id, context } = await req.json();
    if (!company_id) throw new Error("company_id required");

    // Verify membership
    const { data: membership } = await supabase
      .from("company_users").select("role").eq("user_id", userId).eq("company_id", company_id).eq("is_active", true).single();
    if (!membership) throw new Error("Not a member of this company");

    // Route to handler
    const result = await handleMode(supabase, mode, company_id, context || {}, lovableApiKey);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function callAI(prompt: string, systemPrompt: string, apiKey: string) {
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      max_tokens: 2048,
      temperature: 0.2,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 429) throw new Error("Rate limited. Please try again shortly.");
    if (res.status === 402) throw new Error("AI credits exhausted. Please add credits.");
    throw new Error(`AI error: ${res.status} - ${errText}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

function parseJsonFromAI(text: string): any {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = match ? match[1].trim() : text.trim();
  try { return JSON.parse(raw); } catch { return null; }
}

async function handleMode(supabase: any, mode: string, companyId: string, context: any, apiKey: string) {
  switch (mode) {
    case "cashflow_forecast": return cashflowForecast(supabase, companyId, apiKey);
    case "smart_categorize": return smartCategorize(supabase, companyId, context, apiKey);
    case "invoice_prediction": return invoicePrediction(supabase, companyId, apiKey);
    case "compliance_risk": return complianceRisk(supabase, companyId, apiKey);
    case "document_expiry": return documentExpiry(supabase, companyId, apiKey);
    case "board_agenda": return boardAgenda(supabase, companyId, context, apiKey);
    case "regulatory_alerts": return regulatoryAlerts(supabase, companyId, apiKey, context);
    case "smart_reconciliation": return smartReconciliation(supabase, companyId, context, apiKey);
    case "recurring_patterns": return recurringPatterns(supabase, companyId, apiKey);
    case "guided_actions": return guidedActions(supabase, companyId, context, apiKey);
    case "auto_fill": return autoFill(supabase, companyId, context, apiKey);
    case "readiness_coach": return readinessCoach(supabase, companyId, apiKey);
    case "digest": return aiDigest(supabase, companyId, apiKey);
    case "gst_explain": return gstExplain(context, apiKey);
    default: throw new Error(`Unknown mode: ${mode}`);
  }
}

// ──── 1. Cash Flow Forecasting ────
async function cashflowForecast(supabase: any, companyId: string, apiKey: string) {
  const [bankRes, expensesRes, invoicesRes, tranchesRes, employeesRes, leasesRes] = await Promise.all([
    supabase.from("bank_accounts").select("current_balance").eq("company_id", companyId),
    supabase.from("expenses").select("amount, paid_amount, expense_date, description, status").eq("company_id", companyId).eq("is_deleted", false).eq("is_voided", false).order("expense_date", { ascending: false }).limit(300),
    supabase.from("invoices").select("total_amount, paid_amount, due_date, status, customer_name").eq("company_id", companyId).order("created_at", { ascending: false }).limit(100),
    supabase.from("csr_tranches").select("amount, expected_date, received_date").eq("company_id", companyId),
    supabase.from("employees").select("monthly_salary, status").eq("company_id", companyId).eq("status", "active"),
    supabase.from("leases").select("rent_amount, next_due_date, status").eq("company_id", companyId).eq("status", "active"),
  ]);

  const bankBalance = (bankRes.data ?? []).reduce((s: number, b: any) => s + Number(b.current_balance || 0), 0);
  const monthlyPayroll = (employeesRes.data ?? []).reduce((s: number, e: any) => s + Number(e.monthly_salary || 0), 0);
  const monthlyRent = (leasesRes.data ?? []).reduce((s: number, l: any) => s + Number(l.rent_amount || 0), 0);

  // Monthly expense trend (last 6 months)
  const now = new Date();
  const monthlySpend: Record<string, number> = {};
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlySpend[key] = 0;
  }
  (expensesRes.data ?? []).forEach((e: any) => {
    const key = e.expense_date?.substring(0, 7);
    if (key && monthlySpend[key] !== undefined) monthlySpend[key] += Number(e.paid_amount || 0);
  });

  const upcomingTranches = (tranchesRes.data ?? []).filter((t: any) => t.expected_date && !t.received_date && t.expected_date > now.toISOString().split("T")[0]);
  const pendingReceivables = (invoicesRes.data ?? []).filter((i: any) => i.status !== "paid").reduce((s: number, i: any) => s + Math.max(0, Number(i.total_amount) - Number(i.paid_amount || 0)), 0);

  const prompt = `Analyze this company's cash flow data and forecast the next 6 months. Return JSON:
{
  "forecast": [{"month": "YYYY-MM", "projected_balance": number, "inflows": number, "outflows": number}],
  "alerts": [{"month": "YYYY-MM", "severity": "error"|"warning", "message": "string"}],
  "summary": "2-3 sentence summary",
  "recommendations": ["actionable recommendation strings"]
}

Data:
- Current bank balance: ₹${bankBalance}
- Monthly payroll: ₹${monthlyPayroll}
- Monthly rent: ₹${monthlyRent}
- Monthly spend trend: ${JSON.stringify(monthlySpend)}
- Upcoming grant tranches: ${JSON.stringify(upcomingTranches.map((t: any) => ({ amount: t.amount, expected: t.expected_date })))}
- Pending receivables: ₹${pendingReceivables}
- Unpaid invoices: ${(invoicesRes.data ?? []).filter((i: any) => i.status !== "paid").length}`;

  const raw = await callAI(prompt, "You are a financial analyst. Forecast cash flow precisely based on historical trends. Always return valid JSON.", apiKey);
  return { mode: "cashflow_forecast", data: parseJsonFromAI(raw) || { summary: raw } };
}

// ──── 2. Smart Categorization ────
async function smartCategorize(supabase: any, companyId: string, context: any, apiKey: string) {
  // Get past categorization patterns
  const { data: pastExpenses } = await supabase.from("expenses").select("description, purpose_note, budget_head_id").eq("company_id", companyId).eq("is_deleted", false).not("purpose_note", "is", null).order("created_at", { ascending: false }).limit(100);
  const { data: budgetHeads } = await supabase.from("csr_budget_heads").select("id, head_name").eq("company_id", companyId);
  const { data: coa } = await supabase.from("chart_of_accounts").select("id, account_code, account_name, account_type").eq("company_id", companyId).eq("is_active", true);

  const prompt = `Categorize this expense based on the company's past patterns. Return JSON:
{
  "category": "best matching category",
  "budget_head": "matching budget head name or null",
  "coa_account": "matching chart of accounts name or null",
  "confidence": 0.0-1.0,
  "reasoning": "why this category"
}

Expense to categorize:
- Description: "${context.description || ""}"
- Amount: ₹${context.amount || 0}
- Vendor: "${context.vendor || ""}"

Past patterns (description → category):
${(pastExpenses ?? []).slice(0, 30).map((e: any) => `"${e.description}" → "${e.purpose_note}"`).join("\n")}

Available budget heads: ${(budgetHeads ?? []).map((h: any) => h.head_name).join(", ") || "None"}
Available accounts: ${(coa ?? []).map((a: any) => `${a.account_name} (${a.account_type})`).join(", ") || "None"}`;

  const raw = await callAI(prompt, "You are an expense categorization engine. Learn from past patterns. Return valid JSON.", apiKey);
  return { mode: "smart_categorize", data: parseJsonFromAI(raw) || { category: "Other" } };
}

// ──── 3. Invoice Payment Prediction ────
async function invoicePrediction(supabase: any, companyId: string, apiKey: string) {
  const [invoicesRes, paymentsRes] = await Promise.all([
    supabase.from("invoices").select("id, invoice_number, customer_name, customer_id, total_amount, paid_amount, due_date, invoice_date, status").eq("company_id", companyId).order("created_at", { ascending: false }).limit(200),
    supabase.from("invoice_payments").select("invoice_id, amount, payment_date").eq("company_id", companyId).eq("is_voided", false),
  ]);

  // Calculate payment delays per customer
  const invoices = invoicesRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const customerHistory: Record<string, { avgDelay: number; totalInvoices: number; lateCount: number }> = {};

  invoices.filter((i: any) => i.status === "paid").forEach((inv: any) => {
    const invPayments = payments.filter((p: any) => p.invoice_id === inv.id);
    if (invPayments.length === 0 || !inv.due_date) return;
    const lastPayment = invPayments.sort((a: any, b: any) => b.payment_date.localeCompare(a.payment_date))[0];
    const delay = Math.floor((new Date(lastPayment.payment_date).getTime() - new Date(inv.due_date).getTime()) / 86400000);
    const key = inv.customer_name || inv.customer_id || "Unknown";
    if (!customerHistory[key]) customerHistory[key] = { avgDelay: 0, totalInvoices: 0, lateCount: 0 };
    customerHistory[key].totalInvoices++;
    if (delay > 0) customerHistory[key].lateCount++;
    customerHistory[key].avgDelay = (customerHistory[key].avgDelay * (customerHistory[key].totalInvoices - 1) + delay) / customerHistory[key].totalInvoices;
  });

  const unpaid = invoices.filter((i: any) => i.status !== "paid" && Number(i.total_amount) - Number(i.paid_amount || 0) > 0);

  const prompt = `Predict payment behavior for these unpaid invoices. Return JSON:
{
  "predictions": [
    {
      "invoice_number": "string",
      "customer": "string",
      "amount_due": number,
      "due_date": "YYYY-MM-DD",
      "risk_level": "high"|"medium"|"low",
      "predicted_delay_days": number,
      "recommended_action": "string"
    }
  ],
  "summary": "brief summary"
}

Customer payment history:
${JSON.stringify(customerHistory, null, 2)}

Unpaid invoices:
${JSON.stringify(unpaid.map((i: any) => ({ number: i.invoice_number, customer: i.customer_name, amount: Number(i.total_amount) - Number(i.paid_amount || 0), due: i.due_date })), null, 2)}`;

  const raw = await callAI(prompt, "You are a credit risk analyst. Predict late payments based on historical patterns. Return valid JSON.", apiKey);
  return { mode: "invoice_prediction", data: parseJsonFromAI(raw) || { summary: raw } };
}

// ──── 4. Compliance Risk Scoring ────
async function complianceRisk(supabase: any, companyId: string, apiKey: string) {
  const { data: items } = await supabase.from("compliance_items").select("id, name, category, due_date, status, frequency, penalty_note, location_name, gstin").eq("company_id", companyId).neq("status", "completed");
  const { data: completions } = await supabase.from("compliance_completions").select("compliance_item_id, completed_on").eq("company_id", companyId).order("completed_on", { ascending: false });

  const today = new Date().toISOString().split("T")[0];
  const prompt = `Score each compliance item by risk. Return JSON:
{
  "scored_items": [
    {
      "id": "uuid",
      "name": "string",
      "risk_score": 1-100,
      "penalty_severity": "high"|"medium"|"low",
      "miss_likelihood": "high"|"medium"|"low",
      "days_until_due": number,
      "recommended_priority": 1-N,
      "action": "string"
    }
  ],
  "summary": "brief risk summary"
}

Today: ${today}
Pending compliance items:
${JSON.stringify((items ?? []).map((i: any) => ({
  id: i.id, name: i.name, category: i.category, due: i.due_date,
  penalty: i.penalty_note, frequency: i.frequency, location: i.location_name
})), null, 2)}

Past completion history (recent):
${JSON.stringify((completions ?? []).slice(0, 50).map((c: any) => ({ item: c.compliance_item_id, completed: c.completed_on })), null, 2)}`;

  const raw = await callAI(prompt, "You are an Indian compliance risk analyst. Score items by penalty severity × likelihood of missing deadline. GST late fees, MCA penalties, TDS interest — use real Indian penalty structures.", apiKey);
  return { mode: "compliance_risk", data: parseJsonFromAI(raw) || { summary: raw } };
}

// ──── 5. Document Expiry Prediction ────
async function documentExpiry(supabase: any, companyId: string, apiKey: string) {
  const [docsRes, companyRes, contractsRes] = await Promise.all([
    supabase.from("documents").select("id, file_name, category, notes, created_at").eq("company_id", companyId).eq("is_deleted", false).limit(200),
    supabase.from("companies").select("entity_type, industry_type, gst_registered, registration_state").eq("id", companyId).single(),
    supabase.from("contracts_register").select("title, end_date, status").eq("company_id", companyId),
  ]);

  const prompt = `Based on this company profile and document inventory, identify which critical documents are likely MISSING or OUTDATED. Return JSON:
{
  "missing_documents": [
    {"document_type": "string", "why_needed": "string", "urgency": "high"|"medium"|"low", "regulatory_requirement": "string or null"}
  ],
  "expiring_soon": [
    {"document_name": "string", "predicted_expiry": "YYYY-MM-DD or null", "action": "string"}
  ],
  "summary": "brief assessment"
}

Company: ${JSON.stringify(companyRes.data)}
Existing documents: ${JSON.stringify((docsRes.data ?? []).map((d: any) => ({ name: d.file_name, category: d.category, notes: d.notes, uploaded: d.created_at?.substring(0, 10) })))}
Contracts: ${JSON.stringify((contractsRes.data ?? []).map((c: any) => ({ title: c.title, ends: c.end_date, status: c.status })))}`;

  const raw = await callAI(prompt, "You are an Indian business document compliance expert. Know which documents are required for Pvt Ltd, LLP, OPC etc. Consider industry-specific licenses.", apiKey);
  return { mode: "document_expiry", data: parseJsonFromAI(raw) || { summary: raw } };
}

// ──── 6. Board Meeting Agenda Generator ────
async function boardAgenda(supabase: any, companyId: string, context: any, apiKey: string) {
  const [complianceRes, milestonesRes, financialRes, tasksRes, contractsRes, capRes] = await Promise.all([
    supabase.from("compliance_items").select("name, due_date, status, category").eq("company_id", companyId).neq("status", "completed").order("due_date").limit(20),
    supabase.from("milestones").select("title, due_date, status, completion_percent").eq("company_id", companyId).eq("status", "active").limit(20),
    supabase.from("bank_accounts").select("current_balance").eq("company_id", companyId),
    supabase.from("tasks").select("title, priority, linked_module").eq("company_id", companyId).eq("status", "pending").eq("priority", "high").limit(10),
    supabase.from("contracts_register").select("title, end_date, status, value").eq("company_id", companyId).limit(20),
    supabase.from("cap_table_entries").select("shareholder_name, percentage, share_type").eq("company_id", companyId),
  ]);

  const bankBalance = (financialRes.data ?? []).reduce((s: number, b: any) => s + Number(b.current_balance || 0), 0);
  const meetingType = context.meeting_type || "board";
  const meetingDate = context.meeting_date || new Date().toISOString().split("T")[0];

  const prompt = `Generate a comprehensive board meeting agenda. Return JSON:
{
  "agenda": [
    {"item_number": 1, "title": "string", "description": "string", "time_minutes": number, "presenter": "string or null", "requires_resolution": boolean}
  ],
  "key_decisions_needed": ["string"],
  "pre_read_documents": ["string"],
  "estimated_duration_minutes": number
}

Meeting type: ${meetingType}, Date: ${meetingDate}
Bank balance: ₹${bankBalance}
Overdue compliance: ${JSON.stringify((complianceRes.data ?? []).filter((c: any) => c.due_date < meetingDate))}
Active milestones: ${JSON.stringify(milestonesRes.data ?? [])}
High-priority tasks: ${JSON.stringify(tasksRes.data ?? [])}
Expiring contracts: ${JSON.stringify((contractsRes.data ?? []).filter((c: any) => c.end_date && c.end_date <= new Date(new Date(meetingDate).getTime() + 90 * 86400000).toISOString().split("T")[0]))}
Cap table: ${(capRes.data ?? []).length} shareholders`;

  const raw = await callAI(prompt, "You are a company secretary for an Indian company. Generate professional board meeting agendas following Companies Act 2013 requirements. Include statutory items.", apiKey);
  return { mode: "board_agenda", data: parseJsonFromAI(raw) || { summary: raw } };
}

// ──── 7. Regulatory License Advisor ────
async function regulatoryAlerts(supabase: any, companyId: string, apiKey: string, context?: any) {
  // Single license enrichment mode
  if (context?.enrich_single && context?.license_name) {
    const [companyRes, profileRes] = await Promise.all([
      supabase.from("companies").select("entity_type, industry_type, gst_registered, registration_state, employee_range, food_related, handles_chemicals, uses_machinery").eq("id", companyId).single(),
      supabase.from("company_profiles").select("sector, sector_tags, legal_type, export_oriented").eq("company_id", companyId).maybeSingle(),
    ]);
    const company = companyRes.data || {};
    const profile = profileRes.data || {};

    const prompt = `You are an Indian regulatory license expert. For this specific license, provide detailed information. Return a JSON array with exactly one object:
[
  {
    "name": "${context.license_name}",
    "category": "${context.license_category || "Other"}",
    "authority": "Full name of the issuing authority/department",
    "reason": "Why this license is required and key compliance notes",
    "timeline_days": number (realistic estimated days to obtain),
    "required_documents": [
      {"name": "Document Name", "description": "Brief description of what this document is", "is_public": true|false}
    ]
  }
]

Company context: Entity: ${company.entity_type || "Unknown"}, Industry: ${company.industry_type || "Unknown"}, Sector: ${profile.sector || "Unknown"}, State: ${company.registration_state || "Unknown"}

Be specific and accurate. Include ALL commonly required documents (application forms, identity proofs, address proofs, NOCs, fees receipts, etc.). Mark "is_public" true for government forms freely downloadable.`;

    const raw = await callAI(prompt, "You are an Indian regulatory license expert. Return a JSON array with detailed, accurate information about the specific license including all required documents, the exact issuing authority, and realistic processing timelines.", apiKey);
    const parsed = parseJsonFromAI(raw);
    return { mode: "regulatory_alerts", data: Array.isArray(parsed) ? parsed : parsed?.licenses || parsed?.data || [] };
  }

  const [companyRes, profileRes, licensesRes, locationsRes] = await Promise.all([
    supabase.from("companies").select("entity_type, industry_type, gst_registered, registration_state, employee_range, food_related, handles_chemicals, uses_machinery").eq("id", companyId).single(),
    supabase.from("company_profiles").select("sector, sector_tags, legal_type, export_oriented, climate_impact, rural_focus").eq("company_id", companyId).maybeSingle(),
    supabase.from("regulatory_licenses").select("license_name, license_category, status").eq("company_id", companyId),
    supabase.from("business_locations").select("state, location_type").eq("company_id", companyId).eq("is_active", true),
  ]);

  const company = companyRes.data || {};
  const profile = profileRes.data || {};
  const existingLicenses = (licensesRes.data ?? []).map((l: any) => l.license_name);
  const states = [...new Set((locationsRes.data ?? []).map((l: any) => l.state).filter(Boolean))];

  const prompt = `You are an Indian regulatory license advisor. Based on the company profile below, identify ALL required and recommended licenses/certifications this business needs. 

IMPORTANT: Do NOT include licenses the company already has. Return JSON array:
[
  {
    "name": "License Name",
    "category": "Environmental|Factory & Labour|Trade & Municipal|Food Safety|Fire & Safety|Import/Export|Industry Specific|Certifications|Other",
    "authority": "Issuing Authority Name",
    "mandatory": true|false,
    "reason": "Why this license is needed",
    "timeline_days": number (estimated days to obtain),
    "required_documents": [
      {"name": "Document Name", "description": "Brief description", "is_public": true|false}
    ]
  }
]

Company Profile:
- Entity: ${company.entity_type || "Unknown"} | Industry: ${company.industry_type || "Unknown"}
- Sector: ${profile.sector || "Unknown"} | Tags: ${(profile.sector_tags || []).join(", ")}
- GST Registered: ${company.gst_registered} | State(s): ${states.join(", ") || company.registration_state || "Unknown"}
- Employees: ${company.employee_range || "Unknown"}
- Food Related: ${company.food_related || false} | Handles Chemicals: ${company.handles_chemicals || false}
- Uses Machinery: ${company.uses_machinery || false} | Export Oriented: ${profile.export_oriented || false}

Already tracked licenses (DO NOT suggest these):
${existingLicenses.join(", ") || "None"}

Include at minimum: Shop & Establishment, Professional Tax, GST Registration, MSME/Udyam registration, and any industry-specific licenses (e.g., FSSAI for food, Pollution Control CTE/CTO for manufacturing, Factory License for machinery, IEC for exports). Mark "is_public" as true for documents that are publicly/freely available forms.`;

  const raw = await callAI(prompt, "You are an Indian regulatory license expert. Return a JSON array of license recommendations with detailed document requirements and realistic timelines. Be specific to the company's industry and state.", apiKey);
  const parsed = parseJsonFromAI(raw);
  return { mode: "regulatory_alerts", data: Array.isArray(parsed) ? parsed : parsed?.licenses || parsed?.data || [] };
}

// ──── 8. Smart Reconciliation ────
async function smartReconciliation(supabase: any, companyId: string, context: any, apiKey: string) {
  const bankTxnId = context.bank_txn_id;
  if (!bankTxnId) throw new Error("bank_txn_id required");

  const [txnRes, paymentsRes, expensesRes] = await Promise.all([
    supabase.from("bank_transactions").select("*").eq("id", bankTxnId).single(),
    supabase.from("expense_payments").select("id, amount, payment_date, reference, expense:expenses(description, vendor_id)").eq("company_id", companyId).eq("is_voided", false).limit(200),
    supabase.from("expenses").select("id, description, amount, paid_amount, expense_date, vendor_id").eq("company_id", companyId).eq("is_deleted", false).eq("is_voided", false).limit(200),
  ]);

  const txn = txnRes.data;
  if (!txn) throw new Error("Transaction not found");

  // Also get past reconciliation patterns
  const { data: pastReconciled } = await supabase.from("bank_transactions").select("description, reconciled_entity_type, reconciled_entity_id").eq("company_id", companyId).eq("is_reconciled", true).limit(100);

  const prompt = `Match this bank transaction to the most likely payment or expense. Return JSON:
{
  "suggestions": [
    {"entity_id": "uuid", "entity_type": "payment"|"expense", "confidence": 0.0-1.0, "reasoning": "string"}
  ]
}

Bank transaction:
- Date: ${txn.transaction_date}
- Amount: ${Number(txn.debit) > 0 ? txn.debit : txn.credit} (${Number(txn.debit) > 0 ? "debit" : "credit"})
- Description: "${txn.description}"
- Reference: "${txn.reference}"

Unmatched payments:
${JSON.stringify((paymentsRes.data ?? []).slice(0, 30).map((p: any) => ({ id: p.id, amount: p.amount, date: p.payment_date, ref: p.reference, desc: p.expense?.description })))}

Unpaid expenses:
${JSON.stringify((expensesRes.data ?? []).filter((e: any) => Number(e.amount) - Number(e.paid_amount || 0) > 0).slice(0, 30).map((e: any) => ({ id: e.id, amount: e.amount, balance: Number(e.amount) - Number(e.paid_amount || 0), date: e.expense_date, desc: e.description })))}

Past reconciliation patterns:
${JSON.stringify((pastReconciled ?? []).slice(0, 20).map((r: any) => ({ desc: r.description, type: r.reconciled_entity_type })))}`;

  const raw = await callAI(prompt, "You are a bank reconciliation engine. Match transactions based on amount, date, reference, and description patterns. Return valid JSON.", apiKey);
  return { mode: "smart_reconciliation", data: parseJsonFromAI(raw) || { suggestions: [] } };
}

// ──── 9. Recurring Pattern Detection ────
async function recurringPatterns(supabase: any, companyId: string, apiKey: string) {
  const { data: txns } = await supabase.from("bank_transactions").select("description, debit, credit, transaction_date, reference").eq("company_id", companyId).order("transaction_date", { ascending: false }).limit(500);
  const { data: expenses } = await supabase.from("expenses").select("description, amount, expense_date, purpose_note").eq("company_id", companyId).eq("is_deleted", false).order("expense_date", { ascending: false }).limit(300);

  const prompt = `Analyze these transactions for recurring patterns (salary, rent, subscriptions, EMIs). Return JSON:
{
  "patterns": [
    {
      "name": "string",
      "type": "salary"|"rent"|"subscription"|"emi"|"utility"|"other",
      "amount": number,
      "frequency": "monthly"|"quarterly"|"weekly",
      "last_occurrence": "YYYY-MM-DD",
      "next_expected": "YYYY-MM-DD",
      "confidence": 0.0-1.0,
      "description_pattern": "string"
    }
  ],
  "summary": "brief overview of recurring costs"
}

Recent bank transactions:
${JSON.stringify((txns ?? []).slice(0, 100).map((t: any) => ({ desc: t.description, debit: t.debit, credit: t.credit, date: t.transaction_date })))}

Recent expenses:
${JSON.stringify((expenses ?? []).slice(0, 100).map((e: any) => ({ desc: e.description, amount: e.amount, date: e.expense_date, cat: e.purpose_note })))}`;

  const raw = await callAI(prompt, "You are a financial pattern recognition engine. Detect recurring transactions. Return valid JSON.", apiKey);
  return { mode: "recurring_patterns", data: parseJsonFromAI(raw) || { patterns: [] } };
}

// ──── 10. Guided Next Actions ────
async function guidedActions(supabase: any, companyId: string, context: any, apiKey: string) {
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const dayOfMonth = now.getDate();
  const monthName = now.toLocaleString("en-IN", { month: "long" });

  const [tasksRes, complianceRes, expensesRes, bankRes, milestonesRes] = await Promise.all([
    supabase.from("tasks").select("title, priority, due_date, linked_module, source").eq("company_id", companyId).eq("status", "pending").order("due_date").limit(20),
    supabase.from("compliance_items").select("name, due_date, category, status").eq("company_id", companyId).neq("status", "completed").lte("due_date", new Date(now.getTime() + 30 * 86400000).toISOString().split("T")[0]).limit(20),
    supabase.from("expenses").select("id, amount, paid_amount").eq("company_id", companyId).eq("is_deleted", false).eq("is_voided", false),
    supabase.from("bank_accounts").select("current_balance").eq("company_id", companyId),
    supabase.from("milestones").select("title, due_date, status").eq("company_id", companyId).eq("status", "active").limit(10),
  ]);

  const bankBalance = (bankRes.data ?? []).reduce((s: number, b: any) => s + Number(b.current_balance || 0), 0);
  const userRole = context.role || "admin";

  const prompt = `Generate a prioritized "What to do next" list for this ${userRole} user. Today is ${today} (${monthName}, day ${dayOfMonth}). Return JSON:
{
  "actions": [
    {
      "priority": 1-10,
      "title": "string",
      "reason": "string",
      "module": "string",
      "effort_minutes": number,
      "impact": "high"|"medium"|"low"
    }
  ],
  "daily_focus": "one sentence focus for today"
}

Context:
- Role: ${userRole}
- Day of month: ${dayOfMonth} (relevant for GST/TDS deadlines)
- Bank balance: ₹${bankBalance}
- Pending tasks: ${JSON.stringify((tasksRes.data ?? []).slice(0, 10))}
- Upcoming compliance: ${JSON.stringify((complianceRes.data ?? []).slice(0, 10))}
- Unpaid expenses: ${(expensesRes.data ?? []).filter((e: any) => Number(e.amount) - Number(e.paid_amount || 0) > 0).length}
- Active milestones: ${JSON.stringify((milestonesRes.data ?? []).slice(0, 5))}`;

  const raw = await callAI(prompt, "You are a startup operations coach for Indian companies. Prioritize actions based on urgency, regulatory deadlines, and business impact. Consider Indian tax calendar.", apiKey);
  return { mode: "guided_actions", data: parseJsonFromAI(raw) || { actions: [] } };
}

// ──── 11. Auto-Fill from Context ────
async function autoFill(supabase: any, companyId: string, context: any, apiKey: string) {
  const { data: pastExpenses } = await supabase.from("expenses").select("description, amount, purpose_note, vendor_id, budget_head_id, project_id").eq("company_id", companyId).eq("is_deleted", false).order("created_at", { ascending: false }).limit(100);
  const { data: contacts } = await supabase.from("contacts").select("id, name").eq("company_id", companyId).eq("type", "vendor").limit(50);
  const { data: budgetHeads } = await supabase.from("csr_budget_heads").select("id, head_name").eq("company_id", companyId);

  const partialInput = context.partial_input || {};

  const prompt = `Based on past expense patterns, suggest auto-fill values for this new expense. Return JSON:
{
  "vendor_name": "string or null",
  "vendor_id": "uuid or null",
  "amount": number or null,
  "category": "string or null",
  "budget_head": "string or null",
  "description": "string or null",
  "confidence": 0.0-1.0
}

Partial input so far: ${JSON.stringify(partialInput)}

Past expenses:
${JSON.stringify((pastExpenses ?? []).slice(0, 30).map((e: any) => ({ desc: e.description, amount: e.amount, cat: e.purpose_note, vendor: e.vendor_id })))}

Known vendors: ${JSON.stringify((contacts ?? []).map((c: any) => ({ id: c.id, name: c.name })))}
Budget heads: ${JSON.stringify((budgetHeads ?? []).map((h: any) => ({ id: h.id, name: h.head_name })))}`;

  const raw = await callAI(prompt, "You are an expense auto-fill engine. Suggest values based on similarity to past expenses. Return valid JSON.", apiKey);
  return { mode: "auto_fill", data: parseJsonFromAI(raw) || {} };
}

// ──── 12. Investor Readiness Coach ────
async function readinessCoach(supabase: any, companyId: string, apiKey: string) {
  const [companyRes, capRes, docsRes, complianceRes, bankRes, employeesRes, contractsRes, milestonesRes, profileRes] = await Promise.all([
    supabase.from("companies").select("*").eq("id", companyId).single(),
    supabase.from("cap_table_entries").select("shareholder_name, shares, percentage, share_type, investment_amount").eq("company_id", companyId),
    supabase.from("documents").select("file_name, category").eq("company_id", companyId).eq("is_deleted", false).limit(200),
    supabase.from("compliance_items").select("name, status, category").eq("company_id", companyId),
    supabase.from("bank_accounts").select("current_balance").eq("company_id", companyId),
    supabase.from("employees").select("id").eq("company_id", companyId).eq("status", "active"),
    supabase.from("contracts_register").select("title, status").eq("company_id", companyId),
    supabase.from("milestones").select("title, status").eq("company_id", companyId),
    supabase.from("company_profiles").select("*").eq("company_id", companyId).maybeSingle(),
  ]);

  const company = companyRes.data;
  const overdueCompliance = (complianceRes.data ?? []).filter((c: any) => c.status !== "completed").length;

  const prompt = `Analyze this company's investor readiness and provide specific, actionable steps. Return JSON:
{
  "overall_score": 0-100,
  "pillars": [
    {"name": "string", "score": 0-100, "weight": number, "gaps": ["string"]}
  ],
  "action_plan": [
    {"step": number, "title": "string", "description": "string", "effort": "1 hour"|"1 day"|"1 week"|"2 weeks", "impact_on_score": number, "module": "string"}
  ],
  "summary": "2-3 sentence investor readiness assessment"
}

Company: ${JSON.stringify({ name: company?.name, entity: company?.entity_type, industry: company?.industry_type, cin: !!company?.cin, pan: !!company?.pan, gstin: !!company?.gstin })}
Profile: ${JSON.stringify(profileRes.data ? { stage: profileRes.data.stage, sector: profileRes.data.sector, tam: profileRes.data.tam } : null)}
Cap table: ${(capRes.data ?? []).length} shareholders, total investment: ₹${(capRes.data ?? []).reduce((s: number, c: any) => s + Number(c.investment_amount || 0), 0)}
Documents: ${(docsRes.data ?? []).length} uploaded
Compliance: ${overdueCompliance} pending items
Bank balance: ₹${(bankRes.data ?? []).reduce((s: number, b: any) => s + Number(b.current_balance || 0), 0)}
Employees: ${(employeesRes.data ?? []).length} active
Contracts: ${(contractsRes.data ?? []).length} documented
Milestones: ${(milestonesRes.data ?? []).length} defined`;

  const raw = await callAI(prompt, "You are a startup fundraising advisor. Assess investor readiness comprehensively — legal, financial, governance, traction, documentation. Be specific with effort estimates.", apiKey);
  return { mode: "readiness_coach", data: parseJsonFromAI(raw) || { summary: raw } };
}

// ──── 13. AI Digest ────
async function aiDigest(supabase: any, companyId: string, apiKey: string) {
  const today = new Date().toISOString().split("T")[0];
  const [tasksRes, complianceRes, expensesRes, bankRes, milestonesRes, invoicesRes] = await Promise.all([
    supabase.from("tasks").select("title, priority, due_date, linked_module").eq("company_id", companyId).eq("status", "pending").order("due_date").limit(10),
    supabase.from("compliance_items").select("name, due_date, category").eq("company_id", companyId).neq("status", "completed").lte("due_date", new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]).limit(10),
    supabase.from("expenses").select("amount, paid_amount").eq("company_id", companyId).eq("is_deleted", false).eq("is_voided", false),
    supabase.from("bank_accounts").select("current_balance").eq("company_id", companyId),
    supabase.from("milestones").select("title, due_date, status").eq("company_id", companyId).eq("status", "active").limit(5),
    supabase.from("invoices").select("total_amount, paid_amount, status, due_date").eq("company_id", companyId),
  ]);

  const bankBalance = (bankRes.data ?? []).reduce((s: number, b: any) => s + Number(b.current_balance || 0), 0);
  const totalOutstanding = (expensesRes.data ?? []).reduce((s: number, e: any) => s + Math.max(0, Number(e.amount) - Number(e.paid_amount || 0)), 0);
  const overdueReceivables = (invoicesRes.data ?? []).filter((i: any) => i.status !== "paid" && i.due_date && i.due_date < today).reduce((s: number, i: any) => s + Math.max(0, Number(i.total_amount) - Number(i.paid_amount || 0)), 0);

  const prompt = `Generate a concise daily digest for the business owner. Return JSON:
{
  "subject": "string (email subject line)",
  "greeting": "string",
  "financial_snapshot": {"bank_balance": number, "outstanding_payables": number, "overdue_receivables": number},
  "urgent_items": [{"title": "string", "deadline": "string", "category": "string"}],
  "this_week": [{"title": "string", "due": "string"}],
  "tip_of_the_day": "string",
  "whatsapp_summary": "string (max 300 chars, plain text for WhatsApp)"
}

Today: ${today}
Bank balance: ₹${bankBalance}
Outstanding payables: ₹${totalOutstanding}
Overdue receivables: ₹${overdueReceivables}
Pending tasks: ${JSON.stringify((tasksRes.data ?? []).slice(0, 5))}
Upcoming compliance: ${JSON.stringify((complianceRes.data ?? []).slice(0, 5))}
Active milestones: ${JSON.stringify((milestonesRes.data ?? []).slice(0, 3))}`;

  const raw = await callAI(prompt, "You are a business operations assistant. Create concise, actionable daily digests. Keep WhatsApp summary under 300 characters.", apiKey);
  return { mode: "digest", data: parseJsonFromAI(raw) || { summary: raw } };
}

// ──── GST Explain ────
async function gstExplain(context: any, apiKey: string) {
  const returnType = context.return_type || "GSTR-3B";

  const prompt = `Explain the Indian GST return "${returnType}" to a startup founder who is not a tax expert.

Cover these points in simple, conversational language:
1. What is ${returnType}? (2-3 sentences)
2. Why is it required? Who needs to file it?
3. What documents/data do you need to file it?
4. What is the due date and frequency?
5. Common mistakes founders make
6. What happens if you miss the deadline? (late fees, penalties)
7. Quick tips to make filing easier

Keep the tone simple, non-legal, and practical. Use bullet points. Avoid jargon. Maximum 400 words.`;

  const explanation = await callAI(prompt, "You are a friendly Indian tax compliance advisor. Explain GST concepts in plain language for startup founders. Be practical and actionable.", apiKey);
  return { explanation };
}
