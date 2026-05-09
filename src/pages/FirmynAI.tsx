import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import {
  Brain, Send, TrendingDown, TrendingUp, Shield, Users,
  AlertTriangle, Target, Receipt, Loader2, Sparkles, Zap,
  IndianRupee, BarChart3, CheckCircle2, XCircle,
} from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Snapshot {
  financials: {
    bankBalance: number;
    monthlyBurn: number;
    runway: string;
    monthlyPayroll: number;
    outstandingPayables: number;
    overdueReceivables: number;
  };
  team: { activeEmployees: number; departments: string[] };
  compliance: { overdueItems: number; totalItems: number };
  investorReadiness: { score: number; maxScore: number; percentage: number; gaps: string[] };
  pendingTasks: number;
  duplicateInvoices: number;
}

const quickQuestions = [
  { label: "Can I hire?", icon: Users },
  { label: "What's my burn rate trend?", icon: TrendingDown },
  { label: "Are we investor ready?", icon: Target },
  { label: "Which compliance is due next?", icon: Shield },
  { label: "Can I afford a ₹5L purchase?", icon: IndianRupee },
  { label: "Show spending analysis", icon: BarChart3 },
  { label: "How should co-founders split equity?", icon: Users },
  { label: "What's a good ESOP pool size?", icon: Target },
  { label: "Explain vesting & cliff simply", icon: Shield },
];

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/firmyn-ai`;

async function getFallbackAnswer(
  q: string,
  snapshot: Snapshot | null,
  upsertAssistant: (chunk: string) => void
) {
  const lq = q.toLowerCase();
  const s = snapshot;

  let answer = "";

  if (lq.includes("hire") || lq.includes("hiring")) {
    const runway = s?.financials.runway ?? "N/A";
    const burn = s ? `₹${Math.round(s.financials.monthlyBurn).toLocaleString("en-IN")}` : "unknown";
    const balance = s ? `₹${Math.round(s.financials.bankBalance).toLocaleString("en-IN")}` : "unknown";
    answer = `## Can You Hire?\n\n**Current Financial Position:**\n- 🏦 Bank Balance: ${balance}\n- 🔥 Monthly Burn: ${burn}\n- ⏳ Runway: ${runway}\n\n**Recommendation:**\n${runway !== "N/A" && parseInt(runway) >= 12
      ? "✅ Your runway is healthy. You can consider hiring 1–2 mid-level roles, but ensure new headcount directly drives revenue or reduces operational risk."
      : runway !== "N/A" && parseInt(runway) >= 6
        ? "⚠️ Your runway is moderate. Hire only if the role is critical and revenue-generating. Avoid hiring in support or admin roles right now."
        : "❌ Your runway is low. Hold off on any new hires until you secure more funding or increase revenue significantly."
      }\n\n**Rule of thumb:** Never let payroll exceed 60–65% of your monthly burn rate.`;
  } else if (lq.includes("burn") || lq.includes("burn rate")) {
    const burn = s ? `₹${Math.round(s.financials.monthlyBurn).toLocaleString("en-IN")}` : "unknown";
    const payroll = s ? `₹${Math.round(s.financials.monthlyPayroll).toLocaleString("en-IN")}` : "unknown";
    const payrollPct = s && s.financials.monthlyBurn > 0
      ? Math.round((s.financials.monthlyPayroll / s.financials.monthlyBurn) * 100)
      : null;
    answer = `## Burn Rate Analysis\n\n**Monthly Burn Rate:** ${burn}\n**Monthly Payroll:** ${payroll}${payrollPct ? ` (${payrollPct}% of burn)` : ""}\n\n**Insights:**\n${payrollPct && payrollPct > 70
      ? "⚠️ Payroll is over 70% of your burn — this is a risk flag for investors. Look for ways to optimize."
      : "✅ Payroll-to-burn ratio looks healthy."
      }\n\n**To reduce burn:**\n- Audit recurring SaaS subscriptions\n- Defer non-critical capex\n- Negotiate vendor payment terms\n- Explore remote/contract roles instead of full-time hires`;
  } else if (lq.includes("investor") || lq.includes("ready") || lq.includes("readiness")) {
    const score = s?.investorReadiness.percentage ?? 0;
    const gaps = s?.investorReadiness.gaps ?? [];
    answer = `## Investor Readiness Score: ${score}%\n\n**Checks Passed:** ${s?.investorReadiness.score ?? 0}/${s?.investorReadiness.maxScore ?? 10}\n\n${gaps.length > 0 ? `**Gaps to Fix:**\n${gaps.map(g => `- ❌ ${g}`).join("\n")}` : "✅ No critical gaps found!"}\n\n**Next Steps:**\n- Fix all gaps above before your next pitch\n- Prepare a data room with financials, cap table, and key contracts\n- Ensure all compliance filings are up to date\n- Have a clear 18-month financial model ready`;
  } else if (lq.includes("compliance") || lq.includes("overdue")) {
    const overdue = s?.compliance.overdueItems ?? 0;
    const total = s?.compliance.totalItems ?? 0;
    answer = `## Compliance Status\n\n- 📋 **Total Items:** ${total}\n- ❌ **Overdue:** ${overdue}\n- ✅ **Completed:** ${total - overdue}\n\n**Priority Actions:**\n${overdue > 0
      ? "1. **PF/ESI deposits** — File immediately to avoid interest penalties\n2. **GST returns** — GSTR-3B is typically due on the 20th of each month\n3. **MCA Annual Returns** — File AOC-4 and MGT-7 if overdue\n4. **TDS filings** — Avoid 1.5%/month interest on late deposits"
      : "✅ All compliance items are on track! Keep up the great work."
      }`;
  } else if (lq.includes("afford") || lq.includes("purchase") || lq.includes("₹5l") || lq.includes("5l")) {
    const balance = s ? `₹${Math.round(s.financials.bankBalance).toLocaleString("en-IN")}` : "unknown";
    const runway = s?.financials.runway ?? "N/A";
    answer = `## Can You Afford This Purchase?\n\n**Bank Balance:** ${balance}\n**Runway:** ${runway}\n\n**Decision Framework:**\n- ✅ Proceed if: Balance stays above 6 months of burn after purchase\n- ⚠️ Defer if: Purchase reduces runway below 6 months\n- ❌ Avoid if: Runway is already below 4 months\n\n**Tip:** For purchases over ₹2L, always check if you can negotiate payment in installments or defer to next quarter.`;
  } else if (lq.includes("spend") || lq.includes("spending") || lq.includes("analysis")) {
    const payroll = s ? `₹${Math.round(s.financials.monthlyPayroll).toLocaleString("en-IN")}` : "N/A";
    const payables = s ? `₹${Math.round(s.financials.outstandingPayables).toLocaleString("en-IN")}` : "N/A";
    answer = `## Spending Analysis\n\n**Monthly Payroll:** ${payroll}\n**Outstanding Payables:** ${payables}\n\n**Typical Startup Spending Breakdown:**\n1. 🧑‍💼 Payroll — 50–65% of burn\n2. ☁️ Cloud & Software — 10–20%\n3. 📣 Marketing — 10–15%\n4. 🏢 Office & Admin — 5–10%\n5. 🔧 Misc/Contractors — 5–10%\n\n**Recommendations:**\n- Review all SaaS subscriptions for unused tools\n- Optimize cloud infrastructure (rightsizing)\n- Negotiate annual contracts for better rates`;
  } else if (lq.includes("equity") || lq.includes("co-founder") || lq.includes("split")) {
    answer = `## Co-Founder Equity Split\n\n**Key Principles:**\n- 🤝 Equity should reflect **future contribution**, not just the initial idea\n- ⏰ Use a **4-year vesting schedule with a 1-year cliff** for all founders\n- 📊 Equal splits (50/50) work only with equal time commitment and contribution\n\n**Common Splits:**\n| Scenario | Suggested Split |\n|---|---|\n| Two equal co-founders | 50/50 |\n| Lead + supporting founder | 60/40 |\n| One tech, one biz, one ops | 40/35/25 |\n\n**Important:** Always document the split in a formal Co-Founder Agreement. Verbal agreements are not enforceable.`;
  } else if (lq.includes("esop") || lq.includes("option") || lq.includes("pool")) {
    answer = `## ESOP Pool Size\n\n**Recommended Pool Sizes by Stage:**\n| Stage | Recommended ESOP Pool |\n|---|---|\n| Pre-seed / Seed | 10–15% |\n| Series A | 15–20% |\n| Series B+ | 5–10% top-up |\n\n**Best Practices:**\n- Create the pool **before** your funding round (pre-money)\n- Use a **4-year vesting, 1-year cliff** schedule\n- Reserve options for key hires (CTO, VP Sales, etc.)\n- Get a 409A valuation before issuing options\n\n**Indian Context:** Under the Companies Act, ESOPs must be approved by a Board resolution and disclosed in annual filings.`;
  } else if (lq.includes("vesting") || lq.includes("cliff")) {
    answer = `## Vesting & Cliff — Simply Explained\n\n**🔒 Vesting** means you earn your equity gradually over time rather than getting it all at once.\n\n*Example: 4-year vesting means you earn 25% of your shares each year.*\n\n**📅 Cliff** means there's a minimum period before you earn any equity at all.\n\n*Example: 1-year cliff means if you leave before 12 months, you get 0%. If you stay exactly 12 months, you immediately get 25%.*\n\n**Standard Schedule:**\n- Year 1 (cliff): 25% vests all at once\n- Years 2–4: Remaining 75% vests monthly (1/36 per month)\n\n**Why it matters:** Protects the company if a founder or employee leaves early. Investors almost always require vesting for founder shares.`;
  } else if (lq.includes("csr") || lq.includes("csr-2")) {
    answer = `## Filing CSR-2\n\n**Step-by-Step:**\n1. Calculate average net profit of the last 3 financial years\n2. CSR obligation = **2% of average net profit** (applicable if profit > ₹5 crore)\n3. Constitute a CSR Committee (minimum 3 board members)\n4. Get CSR policy approved by the Board\n5. Execute CSR activities through approved implementing agencies\n6. File **Form CSR-2** on the MCA21 portal after AOC-4\n\n**Key Deadlines:**\n- CSR-2 is filed as an addendum to AOC-4 (within 60 days of AGM)\n\n**Penalties for non-compliance:**\n- Company: Up to ₹1 crore\n- Officers in default: Up to ₹2 lakh\n\n*Consult your Company Secretary for your specific filing requirements.*`;
  } else if (lq.includes("receivable") || lq.includes("overdue") && lq.includes("invoice")) {
    const receivables = s ? `₹${Math.round(s.financials.overdueReceivables).toLocaleString("en-IN")}` : "N/A";
    answer = `## Reducing Overdue Receivables\n\n**Current Overdue Receivables:** ${receivables}\n\n**Immediate Actions:**\n1. 📱 Call (don't email) clients with invoices over 30 days overdue\n2. 📧 Set up automated payment reminders at 7, 14, and 30 days\n3. 💰 Offer a 2% early payment discount for settlement within 7 days\n4. 📝 Send formal demand letters for invoices over 60 days\n\n**Preventive Measures:**\n- Collect 30–50% advance before starting work\n- Add late payment clauses (1.5% per month) to all contracts\n- Run credit checks on new clients before extending payment terms\n- Switch to shorter payment terms (Net 15 instead of Net 30)`;
  } else {
    answer = `## Firmyn AI Response\n\nI'm currently running with limited connectivity to the AI backend. Here's what I can help you with directly:\n\n- **Can I hire?** — Hiring analysis based on runway\n- **Burn rate trend** — Monthly spending breakdown\n- **Investor readiness** — Score and gap analysis\n- **Compliance status** — Overdue items and priorities\n- **Spending analysis** — Cost breakdown and optimization\n- **Co-founder equity split** — Fair division frameworks\n- **ESOP pool size** — By funding stage\n- **Vesting & cliff** — Simply explained\n- **CSR-2 filing** — Step-by-step guide\n\nTry one of the quick questions above or rephrase your question using one of these topics!`;
  }

  const words = answer.split(" ");
  await new Promise(r => setTimeout(r, 400));
  for (let i = 0; i < words.length; i++) {
    upsertAssistant(words[i] + (i < words.length - 1 ? " " : ""));
    await new Promise(r => setTimeout(r, 15));
  }
}



export default function FirmynAI() {
  const { company } = useCompany();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchSnapshot = useCallback(async () => {
    if (!company) return;
    setLoadingSnapshot(true);
    try {
      const res = await supabase.functions.invoke("firmyn-ai", {
        body: { company_id: company.id, mode: "dashboard", question: "" },
      });
      if (res.data?.snapshot) setSnapshot(res.data.snapshot);
    } catch { }
    setLoadingSnapshot(false);
  }, [company]);

  useEffect(() => { fetchSnapshot(); }, [fetchSnapshot]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const askQuestion = async (q: string) => {
    if (!company || !q.trim()) return;
    const userMsg: Message = { role: "user", content: q.trim() };
    const allMessages = [...messages, userMsg];
    setMessages(allMessages);
    setInput("");
    setLoading(true);

    let assistantSoFar = "";
    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };
    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) throw new Error("Gemini API key is missing.");

      const systemPrompt = `You are Firmyn AI, an intelligent business advisor for Indian startups and SMEs. You analyze real company data to provide specific, actionable guidance.

COMPANY SNAPSHOT:
${JSON.stringify(snapshot, null, 2)}

RULES:
1. Always base answers on the actual company data provided above.
2. Be specific with numbers - use ₹ amounts, percentages, and concrete metrics.
3. Give actionable recommendations, not generic advice.
4. Format responses with clear sections using markdown headings, bullet points, and bold text.
5. Keep responses concise but thorough - max 400 words.`;

      const contents = [
        { role: "user", parts: [{ text: systemPrompt }] },
        { role: "model", parts: [{ text: "Understood. I am Firmyn AI and I will use the company snapshot provided to give specific, data-driven advice." }] },
        ...messages.map(m => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: q.trim() }] },
      ];

      const resp = await fetch(
        `/api/gemini/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents,
            generationConfig: { maxOutputTokens: 1024, temperature: 0.3 },
          }),
        }
      );

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        const errMsg: string = errData?.error?.message ?? "";
        // On quota exceeded, fall back to hardcoded answers silently
        if (resp.status === 429 || errMsg.toLowerCase().includes("quota")) {
          await getFallbackAnswer(q, snapshot, upsertAssistant);
          return;
        }
        throw new Error(errMsg || `Gemini API error ${resp.status}`);
      }

      const data = await resp.json();
      const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      if (!text) throw new Error("No response from Gemini.");

      const words = text.split(" ");
      for (let i = 0; i < words.length; i++) {
        upsertAssistant(words[i] + (i < words.length - 1 ? " " : ""));
        await new Promise(r => setTimeout(r, 18));
      }

    } catch (err: any) {
      // If the error is quota-related, fall back gracefully
      if (err.message?.toLowerCase().includes("quota")) {
        await getFallbackAnswer(q, snapshot, upsertAssistant);
      } else {
        upsertAssistant(`Error: ${err.message}`);
      }
    }
    setLoading(false);
  };

  const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Firmyn AI Advisor"
        description="AI-powered business advisor — analyzes your financials, equity, compliance, and more in real-time"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat panel */}
        <div className="lg:col-span-2 flex flex-col">
          <Card className="flex-1 flex flex-col min-h-[600px]">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Brain className="h-4 w-4 text-primary" />
                Firmyn AI Advisor
                <Badge variant="secondary" className="text-[10px]">Gemini</Badge>
              </CardTitle>
            </CardHeader>

            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                  <Sparkles className="h-12 w-12 text-primary/30 mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-1">Ask anything about your business</h3>
                  <p className="text-sm text-muted-foreground mb-6 max-w-md">
                    Firmyn AI reads your company data — financials, compliance, team, and more — to give you specific, actionable answers.
                  </p>
                  <div className="grid grid-cols-2 gap-2 max-w-md w-full">
                    {quickQuestions.map(q => (
                      <button
                        key={q.label}
                        onClick={() => askQuestion(q.label)}
                        className="flex items-center gap-2 rounded-lg border p-3 text-left text-sm hover:bg-accent transition-colors"
                      >
                        <q.icon className="h-4 w-4 text-primary shrink-0" />
                        <span className="text-foreground">{q.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-lg px-4 py-3 text-sm ${msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                          }`}
                      >
                        {msg.role === "assistant" ? (
                          <div className="prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        ) : (
                          <div className="whitespace-pre-wrap">{msg.content}</div>
                        )}
                      </div>
                    </div>
                  ))}
                  {loading && !messages.some(m => m.role === "assistant" && m === messages[messages.length - 1]) && (
                    <div className="flex justify-start">
                      <div className="bg-muted rounded-lg px-4 py-3 flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing your data…
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>

            <div className="p-4 border-t">
              <form
                onSubmit={e => { e.preventDefault(); askQuestion(input); }}
                className="flex gap-2"
              >
                <Input
                  placeholder="Ask about hiring, spending, compliance, readiness…"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  disabled={loading}
                  className="flex-1"
                />
                <Button type="submit" disabled={loading || !input.trim()} size="icon">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </Card>
        </div>

        {/* Snapshot panel */}
        <div className="space-y-4">
          {loadingSnapshot ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                <p className="text-xs text-muted-foreground mt-2">Loading company data…</p>
              </CardContent>
            </Card>
          ) : snapshot ? (
            <>
              {/* Financial Health */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-chart-2" />
                    Financial Health
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bank Balance</span>
                    <span className="font-medium">{fmt(snapshot.financials.bankBalance)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monthly Burn</span>
                    <span className="font-medium">{fmt(snapshot.financials.monthlyBurn)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Runway</span>
                    <span className={`font-medium ${snapshot.financials.runway !== "N/A" && parseInt(snapshot.financials.runway) < 6 ? "text-destructive" : "text-chart-2"}`}>
                      {snapshot.financials.runway}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monthly Payroll</span>
                    <span className="font-medium">{fmt(snapshot.financials.monthlyPayroll)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Outstanding Payables</span>
                    <span className="font-medium text-warning">{fmt(snapshot.financials.outstandingPayables)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Investor Readiness */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    Investor Readiness
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="text-3xl font-bold text-foreground">
                      {snapshot.investorReadiness.percentage}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {snapshot.investorReadiness.score}/{snapshot.investorReadiness.maxScore} checks passed
                    </div>
                  </div>
                  {snapshot.investorReadiness.gaps.length > 0 && (
                    <div className="space-y-1">
                      {snapshot.investorReadiness.gaps.slice(0, 4).map((g, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <XCircle className="h-3 w-3 text-destructive shrink-0" />
                          <span className="text-muted-foreground">{g}</span>
                        </div>
                      ))}
                      {snapshot.investorReadiness.gaps.length > 4 && (
                        <p className="text-xs text-muted-foreground ml-5">
                          +{snapshot.investorReadiness.gaps.length - 4} more gaps
                        </p>
                      )}
                    </div>
                  )}

                  {/* Proactive Insights */}
                  <Card className="mt-4">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Suggested Questions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                      {[
                        snapshot.financials.monthlyBurn > 0 && `What's my burn rate trend over the last 3 months?`,
                        snapshot.compliance.overdueItems > 0 && `I have ${snapshot.compliance.overdueItems} overdue compliance items. What should I prioritize?`,
                        snapshot.financials.overdueReceivables > 0 && `How can I reduce my ₹${Math.round(snapshot.financials.overdueReceivables).toLocaleString("en-IN")} overdue receivables?`,
                        `How do I file CSR-2? Walk me through it step by step.`,
                      ].filter(Boolean).map((q, i) => (
                        <button
                          key={i}
                          onClick={() => askQuestion(q as string)}
                          className="w-full text-left text-xs rounded-md border p-2 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                        >
                          💡 {q}
                        </button>
                      ))}
                    </CardContent>
                  </Card>
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Zap className="h-4 w-4 text-warning" />
                    Quick Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Active Employees</span>
                    <span className="font-medium">{snapshot.team.activeEmployees}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Compliance Items</span>
                    <span className="font-medium">{snapshot.compliance.totalItems}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Overdue Compliance</span>
                    <span className={`font-medium ${snapshot.compliance.overdueItems > 0 ? "text-destructive" : "text-chart-2"}`}>
                      {snapshot.compliance.overdueItems}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Pending Tasks</span>
                    <span className="font-medium">{snapshot.pendingTasks}</span>
                  </div>
                  {snapshot.duplicateInvoices > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duplicate Invoices</span>
                      <span className="font-medium text-destructive">{snapshot.duplicateInvoices}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
