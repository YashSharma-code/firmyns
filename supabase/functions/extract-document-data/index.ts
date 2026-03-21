import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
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
    const { image_base64, doc_type } = await req.json();
    if (!image_base64) {
      return new Response(JSON.stringify({ error: "No image provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY not configured");

    const prompts: Record<string, string> = {
      pan: `Extract from this PAN card image. Return JSON only:
{
  "pan": "10-char PAN number",
  "name": "Name on card",
  "entity_type": "Individual/Company/LLP/Trust etc"
}`,
      gst: `Extract from this GST registration certificate. Return JSON only:
{
  "gstin": "15-char GSTIN",
  "trade_name": "Trade name",
  "legal_name": "Legal name",
  "gst_state": "State name",
  "registration_date": "DD/MM/YYYY or null",
  "entity_type": "Pvt Ltd/LLP/Proprietorship etc"
}`,
      coi: `Extract from this Certificate of Incorporation. Return JSON only:
{
  "cin": "CIN number",
  "name": "Company name",
  "entity_type": "Private Limited/LLP/OPC etc",
  "incorporation_date": "DD/MM/YYYY or null",
  "registered_address": "Full address or null",
  "registration_state": "State name or null"
}`,
      bank_statement: `Extract from this bank statement first page. Return JSON only:
{
  "bank_name": "Bank name",
  "account_number": "Account number",
  "account_name": "Account holder name",
  "ifsc": "IFSC code or null",
  "opening_balance": number or null,
  "statement_date": "DD/MM/YYYY or null"
}`,
    };

    const prompt = prompts[doc_type] || prompts.pan;

    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gemini-2.5-flash",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${image_base64}` },
              },
            ],
          },
        ],
        temperature: 0.1,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("AI gateway error:", res.status, errText);

      if (res.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (res.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      throw new Error(`AI gateway error: ${res.status}`);
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || "{}";
    const jsonMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, raw];
    const extracted = JSON.parse(jsonMatch[1]!.trim());

    return new Response(JSON.stringify({ success: true, data: extracted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    console.error("Extract error:", err);
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
