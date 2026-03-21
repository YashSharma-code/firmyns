import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { rateLimitCheck, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const rl = rateLimitCheck(req, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterMs!, corsHeaders);

  try {
    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const lovableKey = process.env.GEMINI_API_KEY;

    const authClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: authError } = await authClient.auth.getUser(authHeader?.replace("Bearer ", "") ?? "");
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { company_id, scheme_id, action } = await req.json();
    if (!company_id) {
      return new Response(JSON.stringify({ error: "company_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const db = createClient(supabaseUrl, serviceKey);

    // Gather all company data
    const [companyRes, profileRes, employeesRes, documentsRes, ipRes, innovRes] = await Promise.all([
      db.from("companies").select("*").eq("id", company_id).single(),
      db.from("company_profiles").select("*").eq("company_id", company_id).maybeSingle(),
      db.from("employees").select("id").eq("company_id", company_id).eq("status", "active"),
      db.from("documents").select("category, file_name").eq("company_id", company_id),
      db.from("ip_assets").select("ip_type, status, title").eq("company_id", company_id),
      db.from("innovation_register").select("innovation_title, prototype_status, description").eq("company_id", company_id),
    ]);

    const company = companyRes.data;
    if (!company) {
      return new Response(JSON.stringify({ error: "Company not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const profile = profileRes.data;
    const cd = buildCompanyData(company, profile, employeesRes.data, documentsRes.data, ipRes.data, innovRes.data);
    const ageMonths = computeAge(cd.incorporation_date);

    if (action === "gaps" && scheme_id) {
      const { data: scheme } = await db.from("grant_schemes").select("*").eq("id", scheme_id).single();
      if (!scheme) return new Response(JSON.stringify({ error: "Scheme not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const gaps = computeGapsV2(scheme, cd, ageMonths);
      return new Response(JSON.stringify({ gaps }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "track_outcome" && scheme_id) {
      const { event_type } = await req.json().catch(() => ({ event_type: "viewed" }));
      const { data: match } = await db.from("company_grant_matches").select("id").eq("company_id", company_id).eq("grant_scheme_id", scheme_id).maybeSingle();
      if (match) {
        await db.from("match_outcomes").insert({ match_id: match.id, company_id, scheme_id, event_type });
      }
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Fetch all active schemes
    const { data: schemes } = await db.from("grant_schemes").select("*").eq("is_active", true);
    if (!schemes || schemes.length === 0) {
      return new Response(JSON.stringify({ matches: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // AI Narrative Matching - generate narrative scores via Lovable AI
    let narrativeScores: Record<string, { objective: number; activity: number; beneficiary: number; exclusion_penalty: number }> = {};
    if (lovableKey && cd.problem_statement.length > 20) {
      try {
        narrativeScores = await computeNarrativeScores(lovableKey, cd, schemes);
      } catch (e) {
        console.error("Narrative matching failed, continuing without:", e);
      }
    }

    // Cache company embeddings
    const companyHash = hashText(cd.problem_statement + cd.solution_description + cd.impact_text + cd.innovation_text);
    await db.from("company_embeddings").upsert({
      company_id,
      embedding_type: "narrative",
      problem_text: cd.problem_statement,
      solution_text: cd.solution_description,
      impact_text: cd.social_impact,
      innovation_text: cd.technology_description,
      embedding_hash: companyHash,
    }, { onConflict: "company_id,embedding_type" });

    // Run v2 matching engine
    const matches = schemes.map((scheme: any) => {
      const hardResult = checkHardFiltersV2(scheme, cd, ageMonths);
      const ns = narrativeScores[scheme.id] || { objective: 0, activity: 0, beneficiary: 0, exclusion_penalty: 0 };
      const scoring = softScoreV2(scheme, cd, ageMonths, ns, hardResult);
      const gaps = computeGapsV2(scheme, cd, ageMonths);
      const { effortScore, rewardScore, expectedValue } = computeEffortReward(scheme, cd, gaps, scoring.total);

      return {
        grant_scheme_id: scheme.id,
        scheme,
        fit_score: scoring.total,
        hard_filter_passed: hardResult.passed,
        match_reasons: scoring.reasons,
        scoring_breakdown: scoring.breakdown,
        eligibility_gaps: gaps,
        v2_scores: {
          ...scoring.breakdown,
          effort_score: effortScore,
          reward_score: rewardScore,
          expected_value_score: expectedValue,
          match_confidence: scoring.confidence,
          ai_why_matched: scoring.whyMatched,
          ai_why_not_higher: scoring.whyNotHigher,
          penalties: scoring.penalties,
        },
        gaps_structured: gaps,
      };
    });

    matches.sort((a: any, b: any) => b.fit_score - a.fit_score);
    const top = matches.slice(0, 15);

    // Upsert matches + detailed scores + gap tasks
    for (const m of top) {
      const { data: upserted } = await db.from("company_grant_matches").upsert({
        company_id,
        grant_scheme_id: m.grant_scheme_id,
        fit_score: m.fit_score,
        match_reasons: m.match_reasons,
        hard_filter_passed: m.hard_filter_passed,
        scoring_breakdown: m.scoring_breakdown,
        eligibility_gaps: m.eligibility_gaps,
        status: "matched",
      }, { onConflict: "company_id,grant_scheme_id" }).select("id").single();

      if (upserted) {
        // Upsert detailed scores
        await db.from("company_grant_match_scores").upsert({
          match_id: upserted.id,
          company_id,
          scheme_id: m.grant_scheme_id,
          eligibility_confidence: m.v2_scores.eligibility_confidence || 0,
          narrative_fit: m.v2_scores.narrative_fit || 0,
          sector_theme_fit: m.v2_scores.sector_theme_fit || 0,
          stage_ticket_fit: m.v2_scores.stage_ticket_fit || 0,
          doc_readiness: m.v2_scores.doc_readiness || 0,
          registration_readiness: m.v2_scores.registration_readiness || 0,
          impact_alignment: m.v2_scores.impact_alignment || 0,
          tech_innovation: m.v2_scores.tech_innovation || 0,
          venture_profile_completeness: m.v2_scores.venture_profile_completeness || 0,
          effort_vs_reward: m.v2_scores.effort_vs_reward || 0,
          deadline_urgency: m.v2_scores.deadline_urgency || 0,
          total_score: m.fit_score,
          effort_score: m.v2_scores.effort_score,
          reward_score: m.v2_scores.reward_score,
          expected_value_score: m.v2_scores.expected_value_score,
          match_confidence: m.v2_scores.match_confidence,
          ai_why_matched: m.v2_scores.ai_why_matched,
          ai_why_not_higher: m.v2_scores.ai_why_not_higher,
          penalties: m.v2_scores.penalties,
        }, { onConflict: "match_id" });

        // Replace gap tasks
        await db.from("grant_gap_tasks").delete().eq("match_id", upserted.id);
        const gapTasks = m.gaps_structured.map((g: any) => ({
          match_id: upserted.id,
          company_id,
          gap_type: g.type,
          title: g.title,
          description: g.description,
          difficulty: g.difficulty || "medium",
          score_lift: g.score_lift || 0,
          time_estimate: g.time_estimate,
          action_label: g.action_label,
          priority: g.priority,
        }));
        if (gapTasks.length > 0) {
          await db.from("grant_gap_tasks").insert(gapTasks);
        }
      }
    }

    return new Response(JSON.stringify({ matches: top }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("grant-match error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});

// ─── Helpers ──────────────────────────────────────────────

function buildCompanyData(company: any, profile: any, employees: any[], documents: any[], ipAssets: any[], innovations: any[]) {
  return {
    entity_type: company.entity_type || "private_limited",
    state: profile?.registration_state || company.registration_state || company.gst_state,
    sector_tags: profile?.sector_tags || [],
    legal_type: profile?.legal_type || company.entity_type || "private_limited",
    incorporation_date: profile?.incorporation_date || company.created_at,
    revenue_band: profile?.revenue_band,
    employee_count: employees?.length || 0,
    employee_band: profile?.employee_band || company.employee_range,
    stage: profile?.stage || profile?.funding_stage_detail,
    dpiit: profile?.dpiit_status || "not_registered",
    msme: profile?.msme_udyam_status || "not_registered",
    gstin: profile?.gstin_status || (company.gstin ? "registered" : "not_registered"),
    ngo_darpan: profile?.ngo_darpan,
    women_led: profile?.women_led || false,
    rural_focus: profile?.rural_focus || false,
    export_oriented: profile?.export_oriented || false,
    climate_impact: profile?.climate_impact || false,
    trl_level: profile?.trl_level,
    doc_categories: (documents || []).map((d: any) => d.category).filter(Boolean),
    problem_statement: profile?.problem_statement || "",
    solution_description: profile?.solution_description || "",
    technology_description: profile?.technology_description || "",
    target_customers: profile?.target_customers || "",
    revenue_model_detail: profile?.revenue_model_detail || "",
    social_impact: profile?.social_impact || "",
    use_case_examples: profile?.use_case_examples || "",
    competitive_landscape: profile?.competitive_landscape || "",
    value_proposition: profile?.value_proposition || "",
    differentiation: profile?.differentiation || "",
    business_model: profile?.business_model || "",
    sector: profile?.sector || "",
    impact_text: (profile?.social_impact || "") + " " + (profile?.value_proposition || ""),
    innovation_text: (profile?.technology_description || "") + " " + (profile?.differentiation || ""),
    ip_assets: (ipAssets || []).map((ip: any) => `${ip.ip_type}: ${ip.title} (${ip.status})`),
    innovations: (innovations || []).map((i: any) => `${i.innovation_title} (${i.prototype_status})`),
    has_patents: (ipAssets || []).some((ip: any) => ip.ip_type === "patent" && (ip.status === "filed" || ip.status === "granted")),
    has_granted_ip: (ipAssets || []).some((ip: any) => ip.status === "granted" || ip.status === "active"),
    innovation_count: (innovations || []).length,
  };
}

function computeAge(incorporationDate: string): number {
  const inc = new Date(incorporationDate);
  const now = new Date();
  return (now.getFullYear() - inc.getFullYear()) * 12 + (now.getMonth() - inc.getMonth());
}

function hashText(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + ch;
    hash |= 0;
  }
  return hash.toString(36);
}

// ─── Hard Filters v2 ──────────────────────────────────────

interface HardFilterResult {
  passed: boolean;
  excluded: boolean;
  fixable_penalties: { reason: string; penalty: number }[];
}

function checkHardFiltersV2(scheme: any, cd: any, ageMonths: number): HardFilterResult {
  const fixable_penalties: { reason: string; penalty: number }[] = [];

  // Non-fixable disqualifiers → exclude entirely
  if (scheme.states?.length > 0 && cd.state) {
    const norm = cd.state.toLowerCase().replace(/\s+/g, "_");
    if (!scheme.states.some((s: string) => s.toLowerCase() === norm)) {
      return { passed: false, excluded: true, fixable_penalties: [] };
    }
  }
  if (scheme.legal_types?.length > 0) {
    const ct = cd.legal_type?.toLowerCase().replace(/\s+/g, "_");
    if (!scheme.legal_types.some((t: string) => t.toLowerCase() === ct)) {
      return { passed: false, excluded: true, fixable_penalties: [] };
    }
  }
  if (scheme.min_company_age_months && ageMonths < scheme.min_company_age_months) {
    return { passed: false, excluded: true, fixable_penalties: [] };
  }
  if (scheme.max_company_age_months && ageMonths > scheme.max_company_age_months) {
    return { passed: false, excluded: true, fixable_penalties: [] };
  }

  // Fixable disqualifiers → penalty instead of exclusion
  let allRegsMet = true;
  if (scheme.required_registrations?.length > 0) {
    for (const reg of scheme.required_registrations) {
      if (reg === "dpiit" && cd.dpiit !== "registered") {
        fixable_penalties.push({ reason: "Missing DPIIT recognition", penalty: 5 });
        allRegsMet = false;
      }
      if (reg === "msme_udyam" && cd.msme !== "registered") {
        fixable_penalties.push({ reason: "Missing MSME Udyam registration", penalty: 4 });
        allRegsMet = false;
      }
      if (reg === "ngo_darpan" && !cd.ngo_darpan) {
        fixable_penalties.push({ reason: "Missing NGO Darpan registration", penalty: 4 });
        allRegsMet = false;
      }
      if (reg === "gst" && cd.gstin !== "registered") {
        fixable_penalties.push({ reason: "Missing GST registration", penalty: 3 });
        allRegsMet = false;
      }
    }
  }

  return { passed: allRegsMet, excluded: false, fixable_penalties };
}

// ─── AI Narrative Matching ────────────────────────────────

async function computeNarrativeScores(
  apiKey: string,
  cd: any,
  schemes: any[]
): Promise<Record<string, { objective: number; activity: number; beneficiary: number; exclusion_penalty: number }>> {
  const companyNarrative = [
    `Problem: ${cd.problem_statement}`,
    `Solution: ${cd.solution_description}`,
    `Technology: ${cd.technology_description}`,
    `Customers: ${cd.target_customers}`,
    `Impact: ${cd.social_impact}`,
    `Innovation: ${cd.differentiation}`,
  ].filter(l => l.split(": ")[1]?.trim().length > 5).join("\n");

  if (companyNarrative.length < 50) return {};

  // Batch schemes for efficiency (max 10 at a time)
  const schemeSummaries = schemes.slice(0, 15).map((s: any) => ({
    id: s.id,
    name: s.name,
    objectives: s.objectives || s.description || s.name,
    activities: s.eligible_activities || "",
    beneficiaries: s.target_beneficiaries || "",
    exclusions: s.exclusion_criteria || "",
  }));

  const prompt = `You are a grant matching AI. Compare this startup profile against these grant schemes and score narrative alignment.

STARTUP:
${companyNarrative}

SCHEMES:
${JSON.stringify(schemeSummaries, null, 1)}

For each scheme, return a JSON object with scheme id as key and scores:
- objective: 0.0-1.0 (how well startup objectives match scheme objectives)
- activity: 0.0-1.0 (how well startup activities match eligible activities)
- beneficiary: 0.0-1.0 (how well target beneficiaries overlap)
- exclusion_penalty: 0.0-1.0 (1.0 means startup clearly falls under exclusions)

Return ONLY valid JSON, no markdown. Example:
{"scheme-id-1": {"objective": 0.7, "activity": 0.5, "beneficiary": 0.6, "exclusion_penalty": 0.0}}`;

  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gemini-2.5-flash",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1,
    }),
  });

  if (!res.ok) {
    console.error("AI narrative matching failed:", res.status);
    return {};
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || "";
  
  try {
    // Clean markdown code blocks if present
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    console.error("Failed to parse narrative scores:", content.slice(0, 200));
    return {};
  }
}

// ─── Soft Scoring v2 (100-point model) ───────────────────

function softScoreV2(
  scheme: any,
  cd: any,
  ageMonths: number,
  narrativeScore: { objective: number; activity: number; beneficiary: number; exclusion_penalty: number },
  hardResult: HardFilterResult
) {
  const breakdown: Record<string, number> = {};
  const reasons: string[] = [];
  const whyMatched: string[] = [];
  const whyNotHigher: string[] = [];
  const penalties: { reason: string; points: number }[] = [];

  // 1. Eligibility Confidence (15 pts)
  let eligibility = 15;
  for (const p of hardResult.fixable_penalties) {
    eligibility -= p.penalty;
    penalties.push({ reason: p.reason, points: p.penalty });
    whyNotHigher.push(p.reason + ` (-${p.penalty} pts)`);
  }
  if (hardResult.excluded) eligibility = 0;
  eligibility = Math.max(0, eligibility);
  breakdown.eligibility_confidence = eligibility;
  if (eligibility >= 12) reasons.push("Strong eligibility — all key registrations in place");

  // 2. Narrative Fit (20 pts) — AI-powered
  let narrativeFit = 0;
  if (narrativeScore.objective > 0) {
    narrativeFit = Math.round(
      (10 * narrativeScore.objective) +
      (6 * narrativeScore.activity) +
      (4 * narrativeScore.beneficiary)
    );
    // Exclusion penalty
    if (narrativeScore.exclusion_penalty > 0.3) {
      const penalty = Math.round(narrativeScore.exclusion_penalty * 10);
      narrativeFit = Math.max(0, narrativeFit - penalty);
      penalties.push({ reason: "Potential exclusion criteria overlap", points: penalty });
      whyNotHigher.push("Some exclusion criteria may apply — review scheme guidelines");
    }
    narrativeFit = Math.min(20, narrativeFit);
    if (narrativeFit >= 14) {
      reasons.push("Strong narrative alignment with scheme objectives");
      whyMatched.push("Your problem statement and solution closely match what this scheme funds");
    } else if (narrativeFit >= 8) {
      whyMatched.push("Partial alignment between your narrative and scheme objectives");
    }
  } else {
    whyNotHigher.push("Complete your Venture Profile for AI narrative matching (+up to 20 pts)");
  }
  breakdown.narrative_fit = narrativeFit;

  // 3. Sector/Theme Fit (10 pts)
  let sectorFit = 0;
  if (scheme.sector_tags?.length > 0 && cd.sector_tags?.length > 0) {
    const overlap = scheme.sector_tags.filter((t: string) => cd.sector_tags.includes(t));
    sectorFit = Math.min(10, Math.round((overlap.length / scheme.sector_tags.length) * 10));
    if (overlap.length > 0) {
      reasons.push(`Sector match: ${overlap.join(", ")}`);
      whyMatched.push(`Sector alignment: ${overlap.join(", ")}`);
    }
  } else if (!scheme.sector_tags?.length) {
    sectorFit = 7;
    reasons.push("Open to all sectors");
  }
  breakdown.sector_theme_fit = sectorFit;

  // 4. Stage/Ticket Fit (10 pts)
  let stageFit = 5;
  if (scheme.max_ticket_size > 0) {
    if (scheme.max_ticket_size <= 1000000) stageFit = (cd.stage === "pre_seed" || cd.stage === "idea") ? 10 : 4;
    else if (scheme.max_ticket_size <= 5000000) stageFit = 8;
    else stageFit = 6;
  }
  breakdown.stage_ticket_fit = stageFit;
  if (stageFit >= 8) whyMatched.push("Funding size appropriate for your stage");

  // 5. Document Readiness (10 pts)
  const reqDocs = scheme.required_documents || [];
  const availDocs = new Set(cd.doc_categories || []);
  const docReady = reqDocs.length > 0 ? Math.round((reqDocs.filter((d: string) => availDocs.has(d)).length / reqDocs.length) * 10) : 7;
  breakdown.doc_readiness = docReady;
  if (docReady < 5 && reqDocs.length > 0) whyNotHigher.push(`Missing ${reqDocs.length - reqDocs.filter((d: string) => availDocs.has(d)).length} required documents`);

  // 6. Registration Readiness (10 pts)
  let regScore = 10;
  if (cd.dpiit !== "registered") regScore -= 3;
  if (cd.msme !== "registered") regScore -= 2;
  if (cd.gstin !== "registered") regScore -= 2;
  regScore = Math.max(0, regScore);
  breakdown.registration_readiness = regScore;

  // 7. Impact Alignment (10 pts)
  let impactScore = 2;
  if (cd.women_led) { impactScore += 3; whyMatched.push("Women-led enterprise — priority in many schemes"); }
  if (cd.rural_focus) { impactScore += 2; }
  if (cd.climate_impact) { impactScore += 3; whyMatched.push("Climate/sustainability impact alignment"); }
  const impactText = (cd.social_impact || "").toLowerCase();
  if (impactText.length > 30) {
    const hits = ["sdg", "sustainability", "inclusion", "rural", "women", "environment", "clean", "green", "social"].filter(k => impactText.includes(k)).length;
    if (hits > 0) impactScore += Math.min(2, hits);
  }
  breakdown.impact_alignment = Math.min(10, impactScore);

  // 8. Tech & Innovation (10 pts)
  let techScore = 0;
  if (cd.has_patents) { techScore += 4; whyMatched.push("Patent portfolio strengthens innovation credentials"); }
  else if (cd.has_granted_ip) techScore += 2;
  if (cd.innovation_count >= 3) techScore += 2;
  else if (cd.innovation_count > 0) techScore += 1;
  if (cd.trl_level) {
    if (cd.trl_level >= 6) techScore += 3;
    else if (cd.trl_level >= 3) techScore += 1;
  }
  if ((cd.technology_description || "").length > 50) techScore += 1;
  breakdown.tech_innovation = Math.min(10, techScore);

  // 9. Venture Profile Completeness (5 pts)
  const narrativeFields = [cd.problem_statement, cd.solution_description, cd.technology_description, cd.target_customers, cd.revenue_model_detail, cd.social_impact, cd.use_case_examples, cd.competitive_landscape];
  const filled = narrativeFields.filter((f: string) => (f || "").trim().length > 20).length;
  const profileScore = Math.round((filled / narrativeFields.length) * 5);
  breakdown.venture_profile_completeness = profileScore;
  if (filled < 4) whyNotHigher.push("Complete Venture Profile for stronger matching");

  // 10. Deadline Urgency (5 pts)
  let urgency = 2;
  if (scheme.deadline_type === "fixed" && scheme.deadline_date) {
    const daysLeft = (new Date(scheme.deadline_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (daysLeft > 0 && daysLeft <= 30) { urgency = 5; reasons.push("Deadline approaching — apply soon"); }
    else if (daysLeft > 0 && daysLeft <= 90) urgency = 4;
    else if (daysLeft <= 0) urgency = 0;
  } else if (scheme.deadline_type === "rolling") {
    urgency = 3;
  }
  breakdown.deadline_urgency = urgency;

  // 11. Effort vs Reward placeholder (computed externally, 5 pts max stored here)
  breakdown.effort_vs_reward = 0; // Will be set after effortReward calc

  // Total
  const rawTotal = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const total = hardResult.excluded ? 0 : Math.min(100, rawTotal);

  // Confidence
  const dataCompleteness = filled / narrativeFields.length;
  const confidence = dataCompleteness >= 0.7 && narrativeScore.objective > 0 ? "high"
    : dataCompleteness >= 0.4 ? "medium" : "low";

  return {
    total,
    breakdown,
    reasons: reasons.slice(0, 5),
    whyMatched: whyMatched.slice(0, 3),
    whyNotHigher: whyNotHigher.slice(0, 3),
    confidence,
    penalties,
  };
}

// ─── Effort vs Reward ────────────────────────────────────

function computeEffortReward(scheme: any, cd: any, gaps: any[], fitScore: number) {
  // Effort: count missing items
  const missingDocs = gaps.filter((g: any) => g.type === "document").length;
  const missingRegs = gaps.filter((g: any) => g.type === "registration").length;
  const missingProfile = gaps.filter((g: any) => g.type === "profile").length;
  const effortScore = Math.min(10, missingDocs * 1.5 + missingRegs * 2.5 + missingProfile * 1);

  // Reward
  let rewardScore = 5;
  if (scheme.max_ticket_size >= 10000000) rewardScore = 10;
  else if (scheme.max_ticket_size >= 5000000) rewardScore = 8;
  else if (scheme.max_ticket_size >= 1000000) rewardScore = 6;
  if (scheme.funding_type === "grant" || scheme.funding_type === "non_dilutive") rewardScore += 1;
  rewardScore = Math.min(10, rewardScore);

  // Expected Value
  const expectedValue = effortScore > 0 
    ? Math.round((fitScore * rewardScore) / (effortScore * 10)) 
    : Math.round(fitScore * rewardScore / 10);

  return { effortScore, rewardScore, expectedValue: Math.min(100, expectedValue) };
}

// ─── Gap Analysis v2 ─────────────────────────────────────

function computeGapsV2(scheme: any, cd: any, ageMonths: number) {
  const gaps: any[] = [];

  // Registration gaps with score lifts
  if (scheme.required_registrations?.includes("dpiit") && cd.dpiit !== "registered") {
    gaps.push({
      type: "registration", title: "Complete DPIIT recognition",
      description: "Apply at startupindia.gov.in — required for this scheme.",
      time_estimate: "15–30 min to apply, 2–4 weeks approval",
      action_label: "Start DPIIT Application", priority: "high",
      difficulty: "medium", score_lift: 8,
    });
  }
  if (scheme.required_registrations?.includes("msme_udyam") && cd.msme !== "registered") {
    gaps.push({
      type: "registration", title: "Register on Udyam Portal",
      description: "Free at udyamregistration.gov.in.",
      time_estimate: "10–15 min", action_label: "Register MSME", priority: "high",
      difficulty: "easy", score_lift: 6,
    });
  }
  if (scheme.required_registrations?.includes("ngo_darpan") && !cd.ngo_darpan) {
    gaps.push({
      type: "registration", title: "Register on NGO Darpan",
      description: "NITI Aayog registration required.",
      time_estimate: "20 min to apply", action_label: "Register", priority: "high",
      difficulty: "medium", score_lift: 6,
    });
  }
  if (scheme.required_registrations?.includes("gst") && cd.gstin !== "registered") {
    gaps.push({
      type: "registration", title: "Complete GST registration",
      description: "Apply online at gst.gov.in.",
      time_estimate: "15–20 min, 3–7 days approval", action_label: "Apply for GST", priority: "medium",
      difficulty: "easy", score_lift: 5,
    });
  }

  // Document gaps
  const availDocs = new Set(cd.doc_categories || []);
  const docLabels: Record<string, string> = {
    bank_statement_6m: "Upload last 6 months bank statement",
    audited_financials: "Upload audited financial statements",
    pitch_deck: "Prepare and upload pitch deck",
    project_proposal: "Draft project proposal document",
    business_plan: "Prepare business plan",
    gst_certificate: "Upload GST certificate",
    pan_card: "Upload company PAN card",
    dpiit_certificate: "Upload DPIIT certificate",
    incorporation_certificate: "Upload Certificate of Incorporation",
    udyam_certificate: "Upload Udyam certificate",
    prototype_demo: "Prepare working prototype/demo",
    impact_report: "Prepare impact assessment report",
    budget_breakdown: "Create detailed budget breakdown",
  };

  for (const doc of (scheme.required_documents || [])) {
    if (!availDocs.has(doc)) {
      gaps.push({
        type: "document",
        title: docLabels[doc] || `Upload ${doc.replace(/_/g, " ")}`,
        description: `Required for ${scheme.name}. Upload via Documents.`,
        time_estimate: "5–15 min", action_label: "Upload Document",
        priority: "medium", difficulty: "easy", score_lift: 3,
      });
    }
  }

  // Venture Profile gaps
  const narrativeGaps = [
    { key: "problem_statement", label: "Problem Statement", lift: 4 },
    { key: "solution_description", label: "Solution Description", lift: 4 },
    { key: "technology_description", label: "Technology / Innovation", lift: 3 },
    { key: "target_customers", label: "Target Customers & Market", lift: 2 },
    { key: "social_impact", label: "Social / Environmental Impact", lift: 3 },
  ];
  const missing = narrativeGaps.filter(n => !(cd[n.key] || "").trim() || (cd[n.key] || "").trim().length < 20);
  if (missing.length > 0) {
    gaps.push({
      type: "profile", title: "Complete Venture Profile",
      description: `Missing: ${missing.map(n => n.label).join(", ")}. Go to Governance → Venture Profile.`,
      time_estimate: "10–20 min", action_label: "Complete Profile",
      priority: missing.length >= 3 ? "high" : "medium",
      difficulty: "medium", score_lift: missing.reduce((a, m) => a + m.lift, 0),
    });
  }

  // IP gap
  if (!cd.has_patents && !cd.has_granted_ip && cd.innovation_count === 0) {
    gaps.push({
      type: "profile", title: "Log innovations or IP assets",
      description: "Add patents, trademarks, or innovations in Governance → Tech & IP.",
      time_estimate: "5–10 min", action_label: "Add IP Assets",
      priority: "low", difficulty: "easy", score_lift: 4,
    });
  }

  return gaps;
}
