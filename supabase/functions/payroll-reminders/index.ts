import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Authenticate: require CRON_SECRET_KEY in Authorization header
  const authHeader = req.headers.get("Authorization");
  const expectedKey = Deno.env.get("CRON_SECRET_KEY");
  if (!expectedKey || !authHeader || authHeader !== `Bearer ${expectedKey}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  const now = new Date();
  const today = now.toISOString().split("T")[0];

  // Calculate 3 days before month end
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const threeDaysBefore = new Date(lastDay);
  threeDaysBefore.setDate(lastDay.getDate() - 3);
  const isThreeDaysBefore = today === threeDaysBefore.toISOString().split("T")[0];
  const isLastDay = today === lastDay.toISOString().split("T")[0];

  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const results: string[] = [];

  // Get all active companies
  const { data: companies } = await supabase
    .from("companies")
    .select("id, name")
    .eq("onboarding_status", "approved");

  for (const company of companies ?? []) {
    const companyId = company.id;

    // Get active employees
    const { data: employees } = await supabase
      .from("employees")
      .select("id, name, monthly_salary, basic_salary, hra, special_allowance, pf_enabled, esi_enabled, professional_tax, tds_rate, primary_project_id")
      .eq("company_id", companyId)
      .eq("status", "active");

    if (!employees || employees.length === 0) continue;

    // ── 3 DAYS BEFORE MONTH END ──
    if (isThreeDaysBefore) {
      // 1. Payment due notifications (unpaid expenses due this month)
      const { data: dueExpenses } = await supabase
        .from("expenses")
        .select("id, description, amount, paid_amount, due_date")
        .eq("company_id", companyId)
        .eq("is_deleted", false)
        .eq("is_voided", false)
        .lte("due_date", lastDay.toISOString().split("T")[0])
        .gte("due_date", today);

      const unpaid = (dueExpenses ?? []).filter(
        (e) => Number(e.amount) - Number(e.paid_amount || 0) > 0
      );
      if (unpaid.length > 0) {
        const totalDue = unpaid.reduce(
          (s, e) => s + (Number(e.amount) - Number(e.paid_amount || 0)),
          0
        );
        await insertNotification(supabase, companyId, {
          title: `${unpaid.length} payment(s) due by month-end`,
          body: `Total ₹${formatINR(totalDue)} in pending payments due before ${lastDay.toLocaleDateString("en-IN")}.`,
          category: "payment_due",
          severity: "warning",
          href: "/money",
        });
        results.push(`${company.name}: ${unpaid.length} payment reminders`);
      }

      // 2. Payroll cash requirement
      const totalPayroll = employees.reduce((s, e) => s + Number(e.monthly_salary || 0), 0);
      await insertNotification(supabase, companyId, {
        title: `Payroll cash required: ₹${formatINR(totalPayroll)}`,
        body: `${employees.length} employees need ₹${formatINR(totalPayroll)} for ${currentMonth} salary. Ensure sufficient balance.`,
        category: "payroll_prep",
        severity: "info",
        href: "/payroll",
      });
      results.push(`${company.name}: payroll cash reminder ₹${formatINR(totalPayroll)}`);

      // 3. Check for pending increments
      const nextMonth1st = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split("T")[0];
      const { data: pendingRevisions } = await supabase
        .from("salary_revisions")
        .select("id, employee_id, new_salary, previous_salary, effective_date")
        .eq("company_id", companyId)
        .eq("is_applied", false)
        .lte("effective_date", nextMonth1st);

      if (pendingRevisions && pendingRevisions.length > 0) {
        const empNames = pendingRevisions.map((r) => {
          const emp = employees.find((e) => e.id === r.employee_id);
          return emp?.name || "Unknown";
        });
        await insertNotification(supabase, companyId, {
          title: `${pendingRevisions.length} salary increment(s) pending`,
          body: `Increments for ${empNames.join(", ")} are due. Review and approve before running payroll.`,
          category: "increment_check",
          severity: "warning",
          href: "/payroll",
        });
        results.push(`${company.name}: ${pendingRevisions.length} increment alerts`);
      }

      // 4. Ask about any new increments (create a task)
      await supabase.from("tasks").insert({
        company_id: companyId,
        title: "Review salary increments before payroll",
        description: `Payroll for ${currentMonth} will be prepared on ${lastDay.toLocaleDateString("en-IN")}. Check if any employee has a pending increment or revision.`,
        due_date: lastDay.toISOString().split("T")[0],
        priority: "high",
        linked_module: "payroll",
        source: "auto",
        source_event: "payroll_prep_reminder",
      });
    }

    // ── LAST DAY OF MONTH: Auto-prepare payroll ──
    if (isLastDay) {
      // Check if payroll already exists for this month
      const { data: existing } = await supabase
        .from("payroll_runs")
        .select("id")
        .eq("company_id", companyId)
        .eq("payroll_month", `${currentMonth}-01`)
        .maybeSingle();

      if (!existing) {
        // Apply pending salary revisions
        const { data: revisions } = await supabase
          .from("salary_revisions")
          .select("*")
          .eq("company_id", companyId)
          .eq("is_applied", false)
          .lte("effective_date", today);

        for (const rev of revisions ?? []) {
          await supabase.from("employees").update({
            monthly_salary: rev.new_salary,
            basic_salary: rev.new_basic || undefined,
            hra: rev.new_hra || undefined,
            special_allowance: rev.new_special_allowance || undefined,
          }).eq("id", rev.employee_id);

          await supabase.from("salary_revisions").update({ is_applied: true }).eq("id", rev.id);
        }

        // Re-fetch employees with updated salaries
        const { data: updatedEmps } = await supabase
          .from("employees")
          .select("id, name, monthly_salary, basic_salary, hra, special_allowance, pf_enabled, esi_enabled, professional_tax, tds_rate, primary_project_id")
          .eq("company_id", companyId)
          .eq("status", "active");

        // Create draft payroll run
        const { data: run } = await supabase.from("payroll_runs").insert({
          company_id: companyId,
          payroll_month: `${currentMonth}-01`,
          status: "draft",
          auto_prepared: true,
          prepared_at: new Date().toISOString(),
          increment_check_done: (revisions ?? []).length > 0,
        }).select().single();

        if (run) {
          // Generate payslips
          const slips = (updatedEmps ?? []).map((emp) => {
            const gross = Number(emp.monthly_salary) || 0;
            const basic = Number(emp.basic_salary) || Math.round(gross * 0.5);
            const pf = emp.pf_enabled ? Math.round(Math.min(basic, 15000) * 0.12) : 0;
            const esi = emp.esi_enabled && gross <= 21000 ? Math.round(gross * 0.0075) : 0;
            const pt = Number(emp.professional_tax) || 0;
            const tds = Number(emp.tds_rate) > 0 ? Math.round(gross * Number(emp.tds_rate) / 100) : 0;
            return {
              company_id: companyId,
              payroll_run_id: run.id,
              employee_id: emp.id,
              project_id: emp.primary_project_id,
              gross,
              deductions: pf + esi + pt + tds,
              net_pay: gross - (pf + esi + pt + tds),
            };
          }).filter((s) => s.project_id);

          if (slips.length > 0) {
            await supabase.from("payslips").insert(slips);
          }

          await insertNotification(supabase, companyId, {
            title: `Payroll for ${currentMonth} auto-prepared`,
            body: `${slips.length} payslips generated. Review and approve to finalize.`,
            category: "payroll_ready",
            severity: "info",
            href: "/payroll",
          });
          results.push(`${company.name}: payroll auto-prepared with ${slips.length} slips`);
        }
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
}

interface NotificationInput {
  title: string;
  body: string;
  category: string;
  severity: string;
  href: string;
}

async function insertNotification(
  supabase: ReturnType<typeof createClient>,
  companyId: string,
  input: NotificationInput
) {
  // Insert into in-app notifications table (using tasks as notification proxy)
  await supabase.from("tasks").insert({
    company_id: companyId,
    title: input.title,
    description: input.body,
    due_date: new Date().toISOString().split("T")[0],
    priority: input.severity === "warning" ? "high" : "medium",
    linked_module: "payroll",
    source: "auto",
    source_event: input.category,
  });

  // Also try to send WhatsApp reminder if configured
  try {
    const { data: prefs } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("company_id", companyId)
      .eq("whatsapp_enabled", true);

    for (const pref of prefs ?? []) {
      const muted = (pref.muted_categories as string[]) || [];
      if (muted.includes("payroll")) continue;
      if (!pref.whatsapp_number) continue;

      // Log the notification attempt
      await supabase.from("notification_log").insert({
        company_id: companyId,
        user_id: pref.user_id,
        channel: "whatsapp",
        category: input.category,
        message: `Firmyn: ${input.title} - ${input.body}`,
      });
    }
  } catch {
    // WhatsApp notifications are best-effort
  }
}
