import { Badge } from "@/components/ui/badge";
import { PenLine, Sparkles } from "lucide-react";

interface PageTypeBadgeProps {
  type: "action" | "insight";
}

export default function PageTypeBadge({ type }: PageTypeBadgeProps) {
  if (type === "action") {
    return (
      <Badge className="bg-[hsl(var(--success))]/15 text-[hsl(var(--success))] border-[hsl(var(--success))]/30 hover:bg-[hsl(var(--success))]/20 gap-1.5 text-xs font-medium">
        <PenLine className="h-3 w-3" />
        Action Required
      </Badge>
    );
  }
  return (
    <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/15 gap-1.5 text-xs font-medium">
      <Sparkles className="h-3 w-3" />
      Auto Generated
    </Badge>
  );
}
