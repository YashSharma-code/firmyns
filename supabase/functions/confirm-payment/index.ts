import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { rateLimitCheck, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const rl = rateLimitCheck(req, 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterMs!, corsHeaders);

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    if (!token) {
      return new Response(JSON.stringify({ error: "Missing token" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    if (req.method === "GET") {
      // Return acknowledgement details for the confirmation page
      const { data, error } = await supabase
        .from("payment_acknowledgements")
        .select("*, contacts(name, gstin), companies(name, address)")
        .eq("confirmation_token", token)
        .eq("status", "awaiting_confirmation")
        .single();

      if (error || !data) {
        return new Response(JSON.stringify({ error: "Invalid or expired token" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({ acknowledgement: data }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (req.method === "POST") {
      const body = await req.json();
      const confirmedByName = body.confirmed_by_name || "Vendor";

      const { data, error } = await supabase
        .from("payment_acknowledgements")
        .update({
          status: "confirmed",
          confirmed_at: new Date().toISOString(),
          confirmed_by_name: confirmedByName,
        })
        .eq("confirmation_token", token)
        .eq("status", "awaiting_confirmation")
        .select()
        .single();

      if (error || !data) {
        return new Response(JSON.stringify({ error: "Could not confirm. Token may be invalid or already used." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({ success: true, acknowledgement: data }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
