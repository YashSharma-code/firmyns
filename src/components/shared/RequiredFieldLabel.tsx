import { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

interface RequiredFieldLabelProps {
  label: string;
  required?: boolean;
  powerReportingHint?: string;
}

export default function RequiredFieldLabel({
  label,
  required = false,
  powerReportingHint,
}: RequiredFieldLabelProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Label className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      {powerReportingHint && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help shrink-0" />
          </TooltipTrigger>
          <TooltipContent side="right" className="max-w-xs">
            <p className="text-xs">{powerReportingHint}</p>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
