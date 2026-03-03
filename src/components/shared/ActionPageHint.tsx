import { Lightbulb } from "lucide-react";

export default function ActionPageHint() {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-[hsl(var(--success))]/20 bg-[hsl(var(--success))]/5 px-4 py-3 mb-5">
      <Lightbulb className="h-4 w-4 text-[hsl(var(--success))] shrink-0 mt-0.5" />
      <p className="text-sm text-muted-foreground">
        This information powers reports and readiness score. Fill all required fields to improve your company's readiness.
      </p>
    </div>
  );
}
