import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, Loader2, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  title: string;
  loading: boolean;
  error: string | null;
  onRun: () => void;
  children: React.ReactNode;
  autoRun?: boolean;
  compact?: boolean;
}

export default function AIInsightPanel({ title, loading, error, onRun, children, compact }: Props) {
  const [expanded, setExpanded] = useState(!compact);

  return (
    <Card className="border-primary/20">
      <CardHeader className="py-3 px-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Brain className="h-4 w-4 text-primary" />
          {title}
          <Badge variant="secondary" className="text-[10px] ml-1">AI</Badge>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={onRun} disabled={loading} className="h-7 px-2 text-xs">
              {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
            </Button>
            {compact && (
              <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)} className="h-7 px-1">
                {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </Button>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      {expanded && (
        <CardContent className="pt-0 pb-3 px-4">
          {loading ? (
            <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground justify-center">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing with AI…
            </div>
          ) : error ? (
            <p className="text-xs text-destructive py-2">{error}</p>
          ) : (
            children
          )}
        </CardContent>
      )}
    </Card>
  );
}
