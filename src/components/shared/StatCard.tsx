import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import AnimatedCounter from "./AnimatedCounter";

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: string; positive: boolean };
  sparkline?: number[];
  className?: string;
}

function MiniSparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const h = 24;
  const w = 64;
  const step = w / (data.length - 1);

  const points = data
    .map((v, i) => `${i * step},${h - ((v - min) / range) * (h - 4) - 2}`)
    .join(" ");

  return (
    <svg width={w} height={h} className="mt-1.5" viewBox={`0 0 ${w} ${h}`}>
      <defs>
        <linearGradient id="sparkGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(var(--primary))" />
          <stop offset="100%" stopColor="hsl(var(--chart-4))" />
        </linearGradient>
      </defs>
      <polyline
        points={points}
        fill="none"
        stroke="url(#sparkGradient)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function StatCard({ title, value, subtitle, icon: Icon, trend, sparkline, className }: StatCardProps) {
  return (
    <div className={cn("stat-card group relative overflow-hidden", className)}>
      {/* Subtle gradient accent */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.03] to-chart-4/[0.03] opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-xl" />
      <div className="relative flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
          <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums">
            <AnimatedCounter value={value} />
          </p>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          {trend && (
            <p className={cn("mt-1 text-xs font-medium inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5", trend.positive ? "text-success bg-success/10" : "text-destructive bg-destructive/10")}>
              {trend.positive ? "↑" : "↓"} {trend.value}
            </p>
          )}
          {sparkline && sparkline.length >= 2 && <MiniSparkline data={sparkline} />}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-chart-4/10 shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:shadow-[0_4px_12px_-2px_hsl(var(--primary)/0.3)]">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
    </div>
  );
}
