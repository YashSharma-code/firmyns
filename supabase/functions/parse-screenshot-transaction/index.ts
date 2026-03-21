import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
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
    const LOVABLE_API_KEY = process.env.GEMINI_API_KEY;
    if (!LOVABLE_API_KEY) throw new Error("GEMINI_API_KEY is not configured");

    const { fileBase64, mimeType } = await req.json();
    if (!fileBase64) throw new Error("No file data provided");

    const systemPrompt = `You are a transaction extractor for Indian banking screenshots. Extract transaction details from UPI payment confirmations, SMS transaction alerts, or bank notification screenshots.

Return ONLY a valid JSON object with these fields:
- "transaction_date": string in YYYY-MM-DD format (use today if unclear)
- "amount": number (positive value)
- "direction": "in" or "out" (payment sent = "out", payment received = "in")
- "counterparty": string (name of person/business paid to or received from)
- "reference": string (UPI transaction ID, UTR number, or reference number if visible)
- "description": string (short description of the transaction)
- "source": "upi_screenshot" or "sms" depending on the image content
- "raw_text": string (all readable text from the image)

Rules:
- If the image shows a UPI payment confirmation, extract the payee/payer name, amount, and reference
- If the image shows an SMS, extract the transaction details from the message
- Amount should always be positive
- Direction is "out" for debits/payments sent, "in" for credits/payments received
- If you cannot determine a field, use empty string
- Return null if the image does not contain a transaction
- Do NOT wrap the response in markdown code blocks, return raw JSON only`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [
                { type: "text", text: "Extract the transaction from this screenshot." },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType || "image/png"};base64,${fileBase64}`,
                  },
                },
              ],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error("AI gateway error:", response.status, errText);
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const result = await response.json();
    let content = result.choices?.[0]?.message?.content || "null";
    content = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

    let transaction;
    try {
      transaction = JSON.parse(content);
    } catch {
      console.error("Failed to parse AI response:", content);
      transaction = null;
    }

    if (transaction && transaction.amount) {
      transaction.amount = Math.abs(Number(transaction.amount) || 0);
    }

    return new Response(JSON.stringify({ transaction }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("parse-screenshot-transaction error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
