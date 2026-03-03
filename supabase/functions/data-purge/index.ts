import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Verify cron secret
  const authHeader = req.headers.get("Authorization")?.replace("Bearer ", "");
  const cronSecret = Deno.env.get("CRON_SECRET_KEY");
  if (authHeader !== cronSecret && authHeader !== Deno.env.get("SUPABASE_ANON_KEY")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    // Get all companies with auto-purge enabled
    const { data: configs, error: configErr } = await supabase
      .from("data_retention_config")
      .select("*")
      .eq("auto_purge_enabled", true);

    if (configErr) throw configErr;

    let totalPurged = 0;

    for (const config of configs ?? []) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - config.retention_days);
      const cutoff = cutoffDate.toISOString();

      // Purge soft-deleted expenses
      const { count: expCount } = await supabase
        .from("expenses")
        .delete({ count: "exact" })
        .eq("company_id", config.company_id)
        .eq("is_deleted", true)
        .lt("updated_at", cutoff);

      // Purge soft-deleted documents  
      const { count: docCount } = await supabase
        .from("documents")
        .delete({ count: "exact" })
        .eq("company_id", config.company_id)
        .eq("is_deleted", true)
        .lt("updated_at", cutoff);

      const purged = (expCount ?? 0) + (docCount ?? 0);
      totalPurged += purged;

      // Update last purge timestamp
      await supabase
        .from("data_retention_config")
        .update({ last_purge_at: new Date().toISOString() })
        .eq("id", config.id);

      // Log the purge activity
      if (purged > 0) {
        await supabase.from("activity_log").insert({
          company_id: config.company_id,
          user_id: "00000000-0000-0000-0000-000000000000",
          entity_type: "data_purge",
          action: "auto_purge",
          entity_label: `Auto-purged ${purged} soft-deleted records older than ${config.retention_days} days`,
          metadata: { expenses: expCount, documents: docCount, cutoff },
        });
      }
    }

    return new Response(
      JSON.stringify({ success: true, companies_processed: configs?.length ?? 0, total_purged: totalPurged }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
