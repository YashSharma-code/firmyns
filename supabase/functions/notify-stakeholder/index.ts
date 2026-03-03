import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Validate caller is super_admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) throw new Error("Unauthorized");

    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claimsData, error: claimsErr } = await authClient.auth.getClaims(
      authHeader.replace("Bearer ", ""),
    );
    if (claimsErr || !claimsData?.claims) throw new Error("Unauthorized");
    const callerId = claimsData.claims.sub as string;

    const supabase = createClient(supabaseUrl, serviceKey);

    // Verify caller is super_admin
    const { data: adminCheck } = await supabase
      .from("company_users")
      .select("role")
      .eq("user_id", callerId)
      .eq("role", "super_admin")
      .eq("is_active", true)
      .limit(1);

    if (!adminCheck || adminCheck.length === 0) {
      throw new Error("Only super admins can send approval notifications");
    }

    const { action, registration_id, email, full_name, role_type } = await req.json();

    if (!action || !email) throw new Error("action and email are required");

    const appUrl = supabaseUrl.replace(".supabase.co", ".lovable.app");
    const roleLabels: Record<string, string> = {
      incubator_admin: "Incubation Centre Admin",
      investor: "Investor",
      funding_reviewer: "Funding Agency Reviewer",
      mentor: "Mentor",
    };
    const roleLabel = roleLabels[role_type] || role_type;

    if (action === "approved") {
      // Send approval notification via Supabase's built-in email
      // We use the admin API to send a magic link so the user can set up their account
      const { error: magicErr } = await supabase.auth.admin.generateLink({
        type: "magiclink",
        email,
        options: {
          redirectTo: appUrl,
          data: { role_type, approved: true },
        },
      });

      // Log the approval action
      await supabase.from("activity_log").insert({
        company_id: "00000000-0000-0000-0000-000000000001",
        user_id: callerId,
        entity_type: "stakeholder_approval",
        action: "approved",
        entity_id: registration_id,
        entity_label: `Approved ${full_name} as ${roleLabel}`,
        metadata: { email, role_type },
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: `Approval notification sent to ${email}`,
          magic_link_error: magicErr?.message || null,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (action === "rejected") {
      // Log the rejection
      await supabase.from("activity_log").insert({
        company_id: "00000000-0000-0000-0000-000000000001",
        user_id: callerId,
        entity_type: "stakeholder_approval",
        action: "rejected",
        entity_id: registration_id,
        entity_label: `Rejected ${full_name} (${roleLabel})`,
        metadata: { email, role_type },
      });

      return new Response(
        JSON.stringify({ success: true, message: `Rejection recorded for ${email}` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    throw new Error("Invalid action. Must be 'approved' or 'rejected'.");
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
