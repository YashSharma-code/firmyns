import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { rateLimitCheck, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const rl = rateLimitCheck(req, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterMs!, corsHeaders);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const today = new Date().toISOString().split("T")[0];
    const threeDaysLater = new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0];

    // Get all companies with notification preferences
    const { data: prefs } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("whatsapp_enabled", true);

    if (!prefs || prefs.length === 0) {
      return new Response(JSON.stringify({ message: "No active notification preferences" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const messages: any[] = [];

    for (const pref of prefs) {
      const mutedCats = pref.muted_categories || [];

      // 1. Compliance due in 3 days
      if (!mutedCats.includes("compliance")) {
        const { data: compliance } = await supabase
          .from("compliance_items")
          .select("name, due_date, penalty_note")
          .eq("company_id", pref.company_id)
          .neq("status", "completed")
          .lte("due_date", threeDaysLater)
          .gte("due_date", today)
          .limit(5);

        for (const c of compliance || []) {
          messages.push({
            company_id: pref.company_id,
            user_id: pref.user_id,
            phone: pref.whatsapp_number,
            category: "compliance",
            message: `Firmyn Reminder: "${c.name}" due on ${c.due_date}.${c.penalty_note ? ` Late fee: ${c.penalty_note}.` : ""} Complete it now to stay compliant.`,
          });
        }
      }

      // 2. Missing receipts
      if (!mutedCats.includes("receipt")) {
        const { data: expenses } = await supabase
          .from("expenses")
          .select("id, description, amount")
          .eq("company_id", pref.company_id)
          .eq("is_deleted", false)
          .eq("is_voided", false)
          .gt("amount", 0)
          .limit(100);

        if (expenses && expenses.length > 0) {
          const { data: docs } = await supabase
            .from("documents")
            .select("entity_id")
            .eq("company_id", pref.company_id)
            .eq("entity_type", "expense");

          const docIds = new Set((docs || []).map(d => d.entity_id));
          const missing = expenses.filter(e => !docIds.has(e.id));

          if (missing.length > 0) {
            const sample = missing[0];
            const fmt = new Intl.NumberFormat("en-IN").format(Number(sample.amount));
            messages.push({
              company_id: pref.company_id,
              user_id: pref.user_id,
              phone: pref.whatsapp_number,
              category: "receipt",
              message: `Firmyn Reminder: Upload receipt for ₹${fmt} expense "${sample.description}". ${missing.length > 1 ? `${missing.length - 1} more expenses also need receipts.` : ""}`,
            });
          }
        }
      }

      // 3. Overdue milestones
      if (!mutedCats.includes("milestone")) {
        const { data: milestones } = await supabase
          .from("milestones")
          .select("title, due_date")
          .eq("company_id", pref.company_id)
          .eq("status", "active")
          .lt("due_date", today)
          .limit(3);

        for (const m of milestones || []) {
          messages.push({
            company_id: pref.company_id,
            user_id: pref.user_id,
            phone: pref.whatsapp_number,
            category: "milestone",
            message: `Firmyn Reminder: Milestone "${m.title}" was due on ${m.due_date} and is overdue. Update progress or request an extension.`,
          });
        }
      }

      // 4. Runway below 3 months
      if (!mutedCats.includes("runway")) {
        const { data: banks } = await supabase
          .from("bank_accounts")
          .select("current_balance")
          .eq("company_id", pref.company_id);

        const totalBank = (banks || []).reduce((s, b) => s + Number(b.current_balance || 0), 0);

        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        const { data: recentExpenses } = await supabase
          .from("expenses")
          .select("paid_amount")
          .eq("company_id", pref.company_id)
          .eq("is_deleted", false)
          .gte("expense_date", threeMonthsAgo.toISOString().split("T")[0]);

        const totalSpent = (recentExpenses || []).reduce((s, e) => s + Number(e.paid_amount || 0), 0);
        const avgMonthly = totalSpent / 3;
        const runwayMonths = avgMonthly > 0 ? Math.round(totalBank / avgMonthly) : null;

        if (runwayMonths !== null && runwayMonths <= 3) {
          const fmt = new Intl.NumberFormat("en-IN").format(totalBank);
          messages.push({
            company_id: pref.company_id,
            user_id: pref.user_id,
            phone: pref.whatsapp_number,
            category: "runway",
            message: `Firmyn Alert: Your cash runway is ${runwayMonths} month(s). Bank balance: ₹${fmt}. Consider reducing expenses or accelerating revenue.`,
          });
        }
      }

      // 5. Pending transactions
      if (!mutedCats.includes("transaction")) {
        const { count } = await supabase
          .from("pending_transactions")
          .select("id", { count: "exact", head: true })
          .eq("company_id", pref.company_id)
          .eq("status", "pending");

        if (count && count > 0) {
          messages.push({
            company_id: pref.company_id,
            user_id: pref.user_id,
            phone: pref.whatsapp_number,
            category: "transaction",
            message: `Firmyn Reminder: ${count} bank transaction(s) need your confirmation. Open Firmyn to review and categorize them.`,
          });
        }
      }
    }

    // Log all messages (actual WhatsApp sending requires API key integration)
    if (messages.length > 0) {
      await supabase.from("notification_log").insert(
        messages.map(m => ({
          company_id: m.company_id,
          user_id: m.user_id,
          channel: "whatsapp",
          category: m.category,
          message: m.message,
          status: "queued", // Will be 'sent' once WhatsApp API is integrated
        }))
      );
    }

    return new Response(
      JSON.stringify({ queued: messages.length, messages: messages.map(m => ({ category: m.category, message: m.message })) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("send-whatsapp-reminder error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
