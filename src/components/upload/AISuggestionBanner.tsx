import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Check, X } from "lucide-react";
import { classifications, type UploadClassification } from "@/lib/upload-classifications";

interface Props {
  file: File | null;
  currentClassification: string;
  onAccept: (value: string) => void;
}

/** Simple client-side heuristic to suggest a document classification based on file name. */
function suggestClassification(file: File): UploadClassification | null {
  const name = file.name.toLowerCase();
  const keywords: [string[], string][] = [
    [["gst", "gstin", "gstr"], "gst-registration"],
    [["pan", "pancard"], "pan-card"],
    [["invoice", "inv"], "vendor-bill"],
    [["receipt", "bill"], "vendor-bill"],
    [["salary", "payslip"], "salary-slip"],
    [["contract", "agreement", "mou"], "vendor-contract"],
    [["resolution", "board"], "board-resolution"],
    [["certificate", "cert", "incorporation"], "incorporation-certificate"],
    [["udyam", "msme"], "msme-certificate"],
    [["quotation", "quote"], "vendor-quotation"],
    [["bank", "statement"], "bank-statement"],
    [["tds", "26as"], "tds-certificate"],
    [["aoa", "moa"], "moa-aoa"],
    [["patent", "trademark"], "patent-trademark"],
    [["insurance"], "insurance-policy"],
    [["nda"], "nda"],
    [["offer", "letter"], "offer-letter"],
    [["travel", "ta-da"], "ta-da-claim"],
    [["uc", "utilization"], "uc-report"],
    [["soe", "expenditure"], "soe-report"],
  ];

  for (const [keys, value] of keywords) {
    if (keys.some(k => name.includes(k))) {
      return classifications.find(c => c.value === value) ?? null;
    }
  }
  return null;
}

export default function AISuggestionBanner({ file, currentClassification, onAccept }: Props) {
  const [suggestion, setSuggestion] = useState<UploadClassification | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setDismissed(false);
    if (!file) { setSuggestion(null); return; }
    setSuggestion(suggestClassification(file));
  }, [file]);

  if (!suggestion || dismissed || currentClassification === suggestion.value) return null;

  return (
    <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm">
      <Sparkles className="h-4 w-4 text-primary shrink-0" />
      <span className="flex-1 text-foreground">
        This looks like a <strong>{suggestion.label}</strong>.
      </span>
      <Button size="sm" variant="default" className="h-7 gap-1 text-xs" onClick={() => onAccept(suggestion.value)}>
        <Check className="h-3 w-3" /> Confirm
      </Button>
      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setDismissed(true)}>
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
}
