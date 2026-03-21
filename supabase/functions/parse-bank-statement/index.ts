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

    const systemPrompt = `You are a bank statement parser. Extract all transactions from the provided bank statement document.
The document may be a PDF, an image of a statement, or an Excel/CSV spreadsheet.

Return ONLY a valid JSON array of transaction objects. Each object must have these fields:
- "transaction_date": string in YYYY-MM-DD format
- "description": string (the narration/description of the transaction)
- "debit": number (withdrawal amount, 0 if none)
- "credit": number (deposit amount, 0 if none)  
- "balance": number (closing balance after this transaction, 0 if not shown)

Rules:
- Parse ALL transactions visible in the statement
- Convert dates to YYYY-MM-DD format regardless of input format
- Remove currency symbols, commas from amounts and return plain numbers
- If a single amount column exists with +/- signs, put positive in credit and negative (as absolute) in debit
- Skip header rows, summary rows, and non-transaction lines
- Return an empty array [] if no transactions are found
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
                { type: "text", text: "Extract all transactions from this bank statement." },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType || "application/pdf"};base64,${fileBase64}`,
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
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      throw new Error(`AI gateway error: ${response.status}`);
    }

    const result = await response.json();
    let content = result.choices?.[0]?.message?.content || "[]";

    // Strip markdown code fences if present
    content = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

    let transactions;
    try {
      transactions = JSON.parse(content);
    } catch {
      console.error("Failed to parse AI response:", content);
      transactions = [];
    }

    if (!Array.isArray(transactions)) {
      transactions = [];
    }

    // Normalize and validate
    const cleaned = transactions
      .filter((t: any) => t.transaction_date)
      .map((t: any) => ({
        transaction_date: String(t.transaction_date),
        description: String(t.description || ""),
        debit: Math.abs(Number(t.debit) || 0),
        credit: Math.abs(Number(t.credit) || 0),
        balance: Number(t.balance) || 0,
      }));

    return new Response(JSON.stringify({ transactions: cleaned }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("parse-bank-statement error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
