import { Info } from "lucide-react";

export default function InsightPageHint() {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 mb-5">
      <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
      <p className="text-sm text-muted-foreground">
        This page is automatically generated from your records. Update data in related modules to change results.
      </p>
    </div>
  );
}
