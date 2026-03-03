import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Camera } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface Props {
  onCapture: (file: File) => void;
}

export default function ScanDocumentButton({ onCapture }: Props) {
  const isMobile = useIsMobile();
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isMobile) return null;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) onCapture(f);
          e.target.value = "";
        }}
      />
      <Button
        variant="outline"
        className="gap-2"
        onClick={() => inputRef.current?.click()}
      >
        <Camera className="h-4 w-4" />
        Scan Document
      </Button>
    </>
  );
}
