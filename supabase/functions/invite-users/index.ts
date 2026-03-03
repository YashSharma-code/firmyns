import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import { rateLimitCheck, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const rl = rateLimitCheck(req, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterMs!, corsHeaders);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Validate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) throw new Error("Unauthorized");

    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claimsData, error: claimsErr } = await authClient.auth.getClaims(
      authHeader.replace("Bearer ", ""),
    );
    if (claimsErr || !claimsData?.claims) throw new Error("Unauthorized");
    const userId = claimsData.claims.sub as string;

    const supabase = createClient(supabaseUrl, serviceKey);

    // Verify caller is admin or super_admin
    const { data: membership } = await supabase
      .from("company_users")
      .select("role, company_id")
      .eq("user_id", userId)
      .eq("is_active", true)
      .single();

    // Allow super_admin even without membership
    const isSuperAdmin = !membership ? false : membership.role === "super_admin";
    const isCompanyAdmin = membership && (membership.role === "admin" || membership.role === "founder");

    if (!isSuperAdmin && !isCompanyAdmin) {
      // Check if user has super_admin role in any company
      const { data: anyAdmin } = await supabase
        .from("company_users")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "super_admin")
        .eq("is_active", true)
        .limit(1);
      if (!anyAdmin || anyAdmin.length === 0) {
        throw new Error("Only admins can invite users");
      }
    }

    const { emails, company_id, role: inviteRole } = await req.json();
    if (!Array.isArray(emails) || emails.length === 0) throw new Error("emails array required");
    if (emails.length > 10) throw new Error("Max 10 invites at a time");

    const companyId = company_id || membership?.company_id;
    if (!companyId) throw new Error("company_id required");

    // Check user limit
    const { data: companyData } = await supabase
      .from("companies")
      .select("name, max_users, onboarding_status")
      .eq("id", companyId)
      .single();

    if (!companyData) throw new Error("Company not found");
    if (companyData.onboarding_status === "suspended" || companyData.onboarding_status === "rejected") {
      throw new Error("Company is not active. Contact platform admin.");
    }

    const { count: currentUsers } = await supabase
      .from("company_users")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId)
      .eq("is_active", true);

    const remaining = companyData.max_users - (currentUsers ?? 0);
    if (remaining <= 0) {
      throw new Error(`User limit (${companyData.max_users}) reached. Contact platform admin to increase.`);
    }
    if (emails.length > remaining) {
      throw new Error(`Can only invite ${remaining} more user(s). Current limit: ${companyData.max_users}`);
    }

    const assignRole = inviteRole || "viewer";
    const results: Array<{ email: string; status: string; error?: string }> = [];

    for (const email of emails) {
      try {
        // Use Supabase invite (sends magic link email)
        const appUrl = supabaseUrl.replace(".supabase.co", ".lovable.app");
        const { error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(email, {
          data: {
            invited_by: userId,
            company_id: companyId,
            company_name: companyData.name,
            role: assignRole,
          },
          redirectTo: appUrl,
        });

        if (inviteErr) {
          // User might already exist — try adding to company_users
          const { data: existingUser } = await supabase.auth.admin.listUsers();
          const found = existingUser?.users?.find((u: any) => u.email === email);
          if (found) {
            const { error: cuErr } = await supabase.from("company_users").upsert(
              { company_id: companyId, user_id: found.id, role: assignRole as any, is_active: true },
              { onConflict: "company_id,user_id" },
            );
            results.push({
              email,
              status: cuErr ? "error" : "added_existing",
              error: cuErr?.message,
            });
          } else {
            results.push({ email, status: "error", error: inviteErr.message });
          }
        } else {
          results.push({ email, status: "invited" });
        }
      } catch (e) {
        results.push({ email, status: "error", error: e.message });
      }
    }

    // Log the invite action
    await supabase.from("activity_log").insert({
      company_id: companyId,
      user_id: userId,
      entity_type: "invite",
      action: "sent",
      entity_label: `Invited ${emails.length} user(s)`,
      metadata: { emails, results },
    });

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
