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
    } catch {}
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
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("Not authenticated");

      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          company_id: company.id,
          question: allMessages.map(m => ({ role: m.role, content: m.content })),
          mode: "chat",
        }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Request failed" }));
        throw new Error(errData.error || `Error ${resp.status}`);
      }

      if (!resp.body) throw new Error("No response body");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Final flush
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {}
        }
      }

      if (!assistantSoFar) {
        upsertAssistant("Sorry, I couldn't generate a response. Please try again.");
      }
    } catch (err: any) {
      upsertAssistant(`Error: ${err.message}`);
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
                        className={`max-w-[85%] rounded-lg px-4 py-3 text-sm ${
                          msg.role === "user"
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
