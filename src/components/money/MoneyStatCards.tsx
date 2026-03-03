import { Card, CardContent } from "@/components/ui/card";
import { Wallet, TrendingDown, ArrowLeftRight, Clock } from "lucide-react";

interface Props {
  cashBalance: number;
  netPnl: number;
  netCashflowIn: number;
  netCashflowOut: number;
  pendingAmount: number;
  pendingCount: number;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export default function MoneyStatCards({
  cashBalance,
  netPnl,
  netCashflowIn,
  netCashflowOut,
  pendingAmount,
  pendingCount,
}: Props) {
  const cards = [
    {
      label: "CASH BALANCE",
      value: cashBalance,
      sub: "Across all accounts",
      icon: Wallet,
      iconClass: "text-primary",
    },
    {
      label: "NET P&L",
      value: netPnl,
      sub: "This financial year",
      icon: TrendingDown,
      iconClass: netPnl >= 0 ? "text-success" : "text-destructive",
    },
    {
      label: "NET CASHFLOW",
      value: netCashflowIn - netCashflowOut,
      sub: `${fmt(netCashflowIn)} in · ${fmt(netCashflowOut)} out`,
      icon: ArrowLeftRight,
      iconClass: "text-success",
    },
    {
      label: "PENDING",
      value: pendingAmount,
      sub: pendingCount > 0 ? `${pendingCount} payments to clear` : "All clear",
      icon: Clock,
      iconClass: "text-warning",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((c) => (
        <Card key={c.label} className="stat-card cursor-default">
          <CardContent className="p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {c.label}
              </span>
              <c.icon className={`h-4 w-4 ${c.iconClass}`} />
            </div>
            <span className="text-xl font-bold font-mono tracking-tight">
              {fmt(c.value)}
            </span>
            <span className="text-xs text-muted-foreground">{c.sub}</span>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
