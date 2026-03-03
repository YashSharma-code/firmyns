import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, TrendingUp, Calendar, AlertTriangle } from "lucide-react";

interface RecurringPattern {
  vendorId: string;
  vendorName: string;
  avgAmount: number;
  frequency: "monthly" | "quarterly" | "irregular";
  lastDate: string;
  occurrences: number;
  nextExpectedDate: string;
  isOverdue: boolean;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function RecurringExpenseScanner() {
  const { company } = useCompany();
  const [patterns, setPatterns] = useState<RecurringPattern[]>([]);
  const [scanning, setScanning] = useState(false);

  const scan = useCallback(async () => {
    if (!company) return;
    setScanning(true);

    // Fetch last 12 months of expenses grouped by vendor
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const { data: expenses } = await supabase
      .from("expenses")
      .select("vendor_id, amount, expense_date, description")
      .eq("company_id", company.id)
      .eq("is_deleted", false)
      .eq("is_voided", false)
      .not("vendor_id", "is", null)
      .gte("expense_date", twelveMonthsAgo.toISOString().split("T")[0])
      .order("expense_date", { ascending: true });

    const { data: contacts } = await supabase
      .from("contacts")
      .select("id, name")
      .eq("company_id", company.id)
      .eq("type", "vendor");

    if (!expenses || !contacts) {
      setScanning(false);
      return;
    }

    const contactMap = new Map(contacts.map(c => [c.id, c.name]));

    // Group by vendor
    const vendorExpenses: Record<string, { amount: number; date: string }[]> = {};
    expenses.forEach(e => {
      if (!e.vendor_id) return;
      if (!vendorExpenses[e.vendor_id]) vendorExpenses[e.vendor_id] = [];
      vendorExpenses[e.vendor_id].push({ amount: Number(e.amount), date: e.expense_date });
    });

    const detected: RecurringPattern[] = [];
    const today = new Date();

    Object.entries(vendorExpenses).forEach(([vendorId, txns]) => {
      if (txns.length < 3) return; // Need at least 3 occurrences

      // Check if amounts are similar (within 10%)
      const amounts = txns.map(t => t.amount);
      const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const allSimilar = amounts.every(a => Math.abs(a - avgAmount) / avgAmount < 0.15);
      if (!allSimilar) return;

      // Determine frequency by analyzing gaps between dates
      const dates = txns.map(t => new Date(t.date).getTime()).sort((a, b) => a - b);
      const gaps: number[] = [];
      for (let i = 1; i < dates.length; i++) {
        gaps.push((dates[i] - dates[i - 1]) / (1000 * 60 * 60 * 24));
      }
      const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;

      let frequency: "monthly" | "quarterly" | "irregular" = "irregular";
      if (avgGap >= 25 && avgGap <= 35) frequency = "monthly";
      else if (avgGap >= 80 && avgGap <= 100) frequency = "quarterly";
      else return; // Skip truly irregular patterns

      const lastDate = txns[txns.length - 1].date;
      const lastDateObj = new Date(lastDate);
      const nextExpected = new Date(lastDateObj);
      if (frequency === "monthly") nextExpected.setMonth(nextExpected.getMonth() + 1);
      else nextExpected.setMonth(nextExpected.getMonth() + 3);

      const isOverdue = nextExpected < today && (today.getTime() - nextExpected.getTime()) / (1000 * 60 * 60 * 24) > 7;

      detected.push({
        vendorId,
        vendorName: contactMap.get(vendorId) || "Unknown Vendor",
        avgAmount: Math.round(avgAmount),
        frequency,
        lastDate,
        occurrences: txns.length,
        nextExpectedDate: nextExpected.toISOString().split("T")[0],
        isOverdue,
      });
    });

    // Sort: overdue first, then by amount
    detected.sort((a, b) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      return b.avgAmount - a.avgAmount;
    });

    setPatterns(detected);
    setScanning(false);
  }, [company]);

  useEffect(() => { scan(); }, [scan]);

  if (patterns.length === 0 && !scanning) return null;

  return (
    <Card>
      <CardHeader className="py-3 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <RefreshCw className="h-4 w-4" /> Recurring Expenses
          </CardTitle>
          <Badge variant="outline" className="text-xs">{patterns.length} detected</Badge>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0 space-y-2">
        {scanning ? (
          <p className="text-xs text-muted-foreground text-center py-3">Scanning expense patterns…</p>
        ) : (
          patterns.slice(0, 8).map(p => (
            <div
              key={p.vendorId}
              className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${p.isOverdue ? "border-destructive/20 bg-destructive/5" : "border-transparent bg-muted/30"}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {p.isOverdue && <AlertTriangle className="h-3 w-3 text-destructive shrink-0" />}
                  <span className="font-medium truncate">{p.vendorName}</span>
                  <Badge variant="secondary" className="text-[9px] capitalize">{p.frequency}</Badge>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-muted-foreground">
                  <span className="flex items-center gap-0.5"><Calendar className="h-3 w-3" /> Next: {p.nextExpectedDate}</span>
                  <span>•</span>
                  <span>{p.occurrences} times</span>
                </div>
              </div>
              <span className="font-mono font-medium shrink-0 ml-2">{fmt(p.avgAmount)}</span>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
