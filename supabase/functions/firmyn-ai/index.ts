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

  const rl = rateLimitCheck(req, 15, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterMs!, corsHeaders);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) throw new Error("No auth header");

    const token = authHeader.replace("Bearer ", "");

    // Validate user via getUser with the auth header
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await authClient.auth.getUser(token);
    if (userError || !user) throw new Error("Unauthorized");
    const userId = user.id;

    // Use service role client for data queries
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { question, company_id, mode } = await req.json();
    if (!company_id) throw new Error("company_id required");

    // Verify membership
    const { data: membership } = await supabase
      .from("company_users")
      .select("role")
      .eq("user_id", userId)
      .eq("company_id", company_id)
      .eq("is_active", true)
      .single();
    if (!membership) throw new Error("Not a member of this company");

    // Gather company data in parallel
    const [
      companyRes,
      expensesRes,
      invoicesRes,
      employeesRes,
      complianceRes,
      bankRes,
      milestonesRes,
      capTableRes,
      tasksRes,
      payrollRes,
      documentsRes,
      contractsRes,
    ] = await Promise.all([
      supabase.from("companies").select("*").eq("id", company_id).single(),
      supabase.from("expenses").select("id, amount, paid_amount, status, expense_date, due_date, description, budget_head_id, vendor_id, invoice_number, is_voided, is_deleted, project_id").eq("company_id", company_id).eq("is_deleted", false).eq("is_voided", false).order("expense_date", { ascending: false }).limit(200),
      supabase.from("invoices").select("id, invoice_number, total_amount, due_date, status, customer_name").eq("company_id", company_id).order("created_at", { ascending: false }).limit(100),
      supabase.from("employees").select("id, name, designation, department, monthly_salary, status, join_date, employment_type, pf_enabled, esi_enabled").eq("company_id", company_id),
      supabase.from("compliance_items").select("id, name, due_date, status, category").eq("company_id", company_id),
      supabase.from("bank_accounts").select("id, account_name, current_balance, opening_balance").eq("company_id", company_id),
      supabase.from("milestones").select("id, title, due_date, status, completion_percent").eq("company_id", company_id),
      supabase.from("cap_table_entries").select("id, shareholder_name, shares, percentage, share_type, investment_amount").eq("company_id", company_id),
      supabase.from("tasks").select("id, title, status, priority, due_date, linked_module, source").eq("company_id", company_id).eq("status", "pending").limit(50),
      supabase.from("expense_payments").select("id, amount, payment_date").eq("company_id", company_id).eq("is_voided", false).order("payment_date", { ascending: false }).limit(200),
      supabase.from("documents").select("id, entity_type, entity_id, file_name").eq("company_id", company_id).eq("is_deleted", false).limit(500),
      supabase.from("contracts_register").select("id, title, contract_party, status, end_date, value").eq("company_id", company_id),
    ]);

    const company = companyRes.data;
    const expenses = expensesRes.data ?? [];
    const invoices = invoicesRes.data ?? [];
    const employees = employeesRes.data ?? [];
    const compliance = complianceRes.data ?? [];
    const bankAccounts = bankRes.data ?? [];
    const milestones = milestonesRes.data ?? [];
    const capTable = capTableRes.data ?? [];
    const pendingTasks = tasksRes.data ?? [];
    const payments = payrollRes.data ?? [];
    const documents = documentsRes.data ?? [];
    const contracts = contractsRes.data ?? [];

    // Calculate financial metrics
    const activeEmployees = employees.filter(e => e.status === "active");
    const totalMonthlyPayroll = activeEmployees.reduce((s, e) => s + Number(e.monthly_salary || 0), 0);
    const totalBankBalance = bankAccounts.reduce((s, b) => s + Number(b.current_balance || 0), 0);

    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split("T")[0];
    const recentExpenses = expenses.filter(e => e.expense_date >= threeMonthsAgo);
    const totalRecentSpend = recentExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const monthlyBurn = totalRecentSpend / 3;
    const runway = monthlyBurn > 0 ? Math.round(totalBankBalance / monthlyBurn) : null;

    const unpaidExpenses = expenses.filter(e => Number(e.amount) - Number(e.paid_amount || 0) > 0);
    const totalOutstanding = unpaidExpenses.reduce((s, e) => s + (Number(e.amount) - Number(e.paid_amount || 0)), 0);

    const overdueCompliance = compliance.filter(c => c.due_date < now.toISOString().split("T")[0] && c.status !== "completed");
    const overdueInvoices = invoices.filter(i => i.status === "unpaid" && i.due_date && i.due_date < now.toISOString().split("T")[0]);
    const totalReceivables = overdueInvoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);

    // Check for duplicate invoices
    const invoiceNums = expenses.filter(e => e.invoice_number).map(e => `${e.vendor_id}-${e.invoice_number}`);
    const duplicateInvoices = invoiceNums.filter((v, i, a) => a.indexOf(v) !== i).length;

    // Investor readiness score
    let readinessScore = 0;
    let readinessMax = 10;
    const readinessGaps: string[] = [];
    if (capTable.length > 0) readinessScore++; else readinessGaps.push("Cap table not configured");
    if (activeEmployees.length > 0) readinessScore++; else readinessGaps.push("No employees on record");
    if (bankAccounts.length > 0) readinessScore++; else readinessGaps.push("No bank accounts linked");
    if (overdueCompliance.length === 0) readinessScore++; else readinessGaps.push(`${overdueCompliance.length} overdue compliance items`);
    if (contracts.length > 0) readinessScore++; else readinessGaps.push("No contracts documented");
    if (company?.cin) readinessScore++; else readinessGaps.push("CIN not configured");
    if (company?.gstin) readinessScore++; else readinessGaps.push("GSTIN not configured");
    if (company?.pan) readinessScore++; else readinessGaps.push("PAN not configured");
    if (documents.length >= 5) readinessScore++; else readinessGaps.push("Fewer than 5 documents uploaded");
    if (milestones.length > 0) readinessScore++; else readinessGaps.push("No project milestones defined");

    const companySnapshot = {
      name: company?.name,
      industry: company?.industry_type,
      financials: {
        bankBalance: totalBankBalance,
        monthlyBurn,
        runway: runway ? `${runway} months` : "N/A",
        monthlyPayroll: totalMonthlyPayroll,
        outstandingPayables: totalOutstanding,
        overdueReceivables: totalReceivables,
      },
      team: {
        activeEmployees: activeEmployees.length,
        departments: [...new Set(activeEmployees.map(e => e.department).filter(Boolean))],
      },
      compliance: {
        overdueItems: overdueCompliance.length,
        totalItems: compliance.length,
        categories: [...new Set(compliance.map(c => c.category))],
      },
      capTable: {
        shareholders: capTable.length,
        totalInvestment: capTable.reduce((s, c) => s + Number(c.investment_amount || 0), 0),
      },
      pendingTasks: pendingTasks.length,
      duplicateInvoices,
      investorReadiness: {
        score: readinessScore,
        maxScore: readinessMax,
        percentage: Math.round((readinessScore / readinessMax) * 100),
        gaps: readinessGaps,
      },
      contracts: {
        total: contracts.length,
        active: contracts.filter(c => c.status === "active").length,
        expiringSoon: contracts.filter(c => {
          if (!c.end_date) return false;
          const d = new Date(c.end_date);
          return d > now && d < new Date(now.getTime() + 30 * 86400000);
        }).length,
      },
    };

    // For dashboard mode, return structured insights
    if (mode === "dashboard") {
      const insights: any[] = [];

      if (runway !== null && runway < 6) {
        insights.push({
          type: "financial",
          severity: runway < 3 ? "error" : "warning",
          title: `Runway is ${runway} months`,
          description: `At current burn rate of ₹${Math.round(monthlyBurn).toLocaleString("en-IN")}/month, funds will last ~${runway} months. ${runway < 3 ? "Immediate action needed." : "Plan fundraising or reduce expenses."}`,
          icon: "TrendingDown",
        });
      }

      if (duplicateInvoices > 0) {
        insights.push({
          type: "spending",
          severity: "warning",
          title: `${duplicateInvoices} potential duplicate invoice(s)`,
          description: "Same vendor + invoice number found multiple times. Review to avoid double payments.",
          icon: "AlertTriangle",
        });
      }

      if (overdueCompliance.length > 0) {
        insights.push({
          type: "compliance",
          severity: "error",
          title: `${overdueCompliance.length} compliance items overdue`,
          description: "File immediately to avoid penalties. Categories: " + [...new Set(overdueCompliance.map(c => c.category))].join(", "),
          icon: "Shield",
        });
      }

      if (totalMonthlyPayroll > 0 && monthlyBurn > 0) {
        const payrollRatio = Math.round((totalMonthlyPayroll / monthlyBurn) * 100);
        if (payrollRatio > 70) {
          insights.push({
            type: "spending",
            severity: "warning",
            title: `Payroll is ${payrollRatio}% of monthly burn`,
            description: "High payroll-to-burn ratio. Consider if headcount is sustainable.",
            icon: "Users",
          });
        }
      }

      if (totalReceivables > 0) {
        insights.push({
          type: "financial",
          severity: "warning",
          title: `₹${Math.round(totalReceivables).toLocaleString("en-IN")} in overdue receivables`,
          description: `${overdueInvoices.length} invoice(s) past due. Follow up to improve cash flow.`,
          icon: "Receipt",
        });
      }

      const readinessPct = companySnapshot.investorReadiness.percentage;
      if (readinessPct < 70) {
        insights.push({
          type: "readiness",
          severity: readinessPct < 40 ? "error" : "warning",
          title: `Investor readiness: ${readinessPct}%`,
          description: `Gaps: ${readinessGaps.slice(0, 3).join(", ")}${readinessGaps.length > 3 ? ` +${readinessGaps.length - 3} more` : ""}`,
          icon: "Target",
        });
      }

      return new Response(JSON.stringify({ insights, snapshot: companySnapshot }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Chat mode - use AI with streaming
    const systemPrompt = `You are Firmyn AI, an intelligent business advisor for Indian startups and SMEs. You analyze real company data to provide specific, actionable guidance.

COMPANY SNAPSHOT:
${JSON.stringify(companySnapshot, null, 2)}

RULES:
1. Always base answers on the actual company data provided above.
2. Be specific with numbers - use ₹ amounts, percentages, and concrete metrics.
3. If asked "Can I hire?", analyze: current burn, runway, payroll ratio, and headcount.
4. If asked "Can I afford this?", analyze: bank balance, burn rate, outstanding payables.
5. If asked about funding readiness, reference the investor readiness score and gaps.
6. For compliance questions, reference specific overdue items and categories.
7. Give actionable recommendations, not generic advice.
8. Format responses with clear sections using markdown headings, bullet points, and bold text.
9. If data is insufficient, say what's missing and why it matters.
10. Keep responses concise but thorough - max 400 words.`;

    const messages = Array.isArray(question) ? question : [{ role: "user", content: question }];

    const aiResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GEMINI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        max_tokens: 1024,
        temperature: 0.3,
        stream: true,
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI API error: ${aiResponse.status} - ${errText}`);
    }

    return new Response(aiResponse.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});