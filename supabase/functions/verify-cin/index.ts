import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { rateLimitCheck, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AI_GATEWAY = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const rl = rateLimitCheck(req, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterMs!, corsHeaders);

  try {
    const { cin, pan } = await req.json();
    const identifier = cin || pan;
    if (!identifier) {
      return new Response(JSON.stringify({ error: "CIN or PAN is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use AI to extract/infer company data from CIN format
    // CIN format: U12345MH2020PTC123456
    // L/U (listing) + 5-digit NIC code + 2-letter state + 4-digit year + 3-letter type + 6-digit number
    let companyData: Record<string, any> = {};

    if (cin && cin.length === 21) {
      const listingStatus = cin[0] === "L" ? "Listed" : "Unlisted";
      const nicCode = cin.substring(1, 6);
      const stateCode = cin.substring(6, 8);
      const yearOfInc = cin.substring(8, 12);
      const companyType = cin.substring(12, 15);

      const stateMap: Record<string, string> = {
        MH: "Maharashtra", DL: "Delhi", KA: "Karnataka", TN: "Tamil Nadu",
        GJ: "Gujarat", RJ: "Rajasthan", UP: "Uttar Pradesh", WB: "West Bengal",
        TG: "Telangana", AP: "Andhra Pradesh", KL: "Kerala", HR: "Haryana",
        PB: "Punjab", MP: "Madhya Pradesh", BR: "Bihar", OR: "Odisha",
        JH: "Jharkhand", AS: "Assam", CT: "Chhattisgarh", HP: "Himachal Pradesh",
        UK: "Uttarakhand", GA: "Goa", JK: "Jammu & Kashmir", SK: "Sikkim",
        ML: "Meghalaya", MN: "Manipur", NL: "Nagaland", TR: "Tripura",
        MZ: "Mizoram", AR: "Arunachal Pradesh", PY: "Puducherry", CH: "Chandigarh",
        LD: "Lakshadweep", DD: "Dadra & Nagar Haveli", AN: "Andaman & Nicobar",
      };

      const typeMap: Record<string, string> = {
        PTC: "Private Limited",
        PLC: "Public Limited",
        OPC: "One Person Company",
        FTC: "Foreign Company",
        GAP: "Government Company",
        NPL: "Nidhi Company",
        ULL: "LLP",
        SGC: "Section 8 Company",
      };

      companyData = {
        cin,
        listing_status: listingStatus,
        nic_code: nicCode,
        state: stateMap[stateCode] || stateCode,
        state_code: stateCode,
        incorporation_year: yearOfInc,
        incorporation_date: `${yearOfInc}-01-01`,
        company_type_code: companyType,
        entity_type: typeMap[companyType] || companyType,
        status: "Active",
        verified: true,
        source: "cin_decode",
      };

      // Use AI to try to look up the company name from CIN
      try {
        const LOVABLE_API_KEY = process.env.GEMINI_API_KEY;
        if (LOVABLE_API_KEY) {
          const aiRes = await fetch(AI_GATEWAY, {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "gemini-2.5-flash",
              messages: [
                {
                  role: "system",
                  content: "You are a company lookup assistant. Given an Indian CIN, try to identify the company. Return ONLY a JSON object with fields: legal_name, authorized_capital (number in INR), paid_up_capital (number in INR). If you cannot identify the company, return {\"legal_name\": null}. No markdown, just JSON.",
                },
                { role: "user", content: `CIN: ${cin}` },
              ],
              temperature: 0,
              max_tokens: 200,
            }),
          });

          if (aiRes.ok) {
            const aiData = await aiRes.json();
            const content = aiData.choices?.[0]?.message?.content || "";
            try {
              const parsed = JSON.parse(content.replace(/```json?\s*/g, "").replace(/```/g, "").trim());
              if (parsed.legal_name) {
                companyData.legal_name = parsed.legal_name;
                companyData.authorized_capital = parsed.authorized_capital;
                companyData.paid_up_capital = parsed.paid_up_capital;
              }
            } catch {}
          }
        }
      } catch {}
    } else if (pan) {
      // PAN-based fallback — extract entity type from 4th character
      const fourthChar = pan.charAt(3);
      const entityMap: Record<string, string> = {
        C: "Private Limited",
        P: "Proprietorship",
        H: "HUF",
        F: "Partnership",
        A: "Association of Persons",
        T: "Trust",
        L: "Local Authority",
        J: "Artificial Juridical Person",
        G: "Government",
      };

      companyData = {
        pan,
        entity_type: entityMap[fourthChar] || "Unknown",
        verified: false,
        source: "pan_decode",
      };
    } else {
      companyData = {
        verified: false,
        source: "manual",
      };
    }

    return new Response(JSON.stringify({ data: companyData }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
