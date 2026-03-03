import { Progress } from "@/components/ui/progress";

interface ModuleCompletionBarProps {
  label: string;
  completed: number;
  total: number;
}

export default function ModuleCompletionBar({ label, completed, total }: ModuleCompletionBarProps) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground w-24 shrink-0">{label}</span>
      <Progress value={pct} className="h-1.5 flex-1" />
      <span className="text-xs font-medium text-foreground w-10 text-right">{pct}%</span>
    </div>
  );
}
