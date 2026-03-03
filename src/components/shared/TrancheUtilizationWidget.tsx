import { useGrantUtilization } from "@/hooks/use-grant-utilization";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Target, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface Props {
  companyId: string | undefined;
  programId?: string;
  projectId?: string;
  compact?: boolean;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function TrancheUtilizationWidget({ companyId, programId, projectId, compact }: Props) {
  const data = useGrantUtilization(companyId, programId, projectId);
  const navigate = useNavigate();

  if (data.loading) {
    return (
      <Card className={compact ? "" : "h-full"}>
        <CardContent className="flex items-center justify-center py-8">
          <span className="text-sm text-muted-foreground">Loading utilization…</span>
        </CardContent>
      </Card>
    );
  }

  if (!data.has_current_tranche) {
    return (
      <Card className={compact ? "" : "h-full"}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Target className="h-4 w-4 text-muted-foreground" />
            Current Tranche Utilization
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-6">
          <p className="text-sm text-muted-foreground mb-3">No active tranche</p>
          <Button size="sm" variant="outline" onClick={() => navigate("/projects")}>
            Set Current Tranche
          </Button>
        </CardContent>
      </Card>
    );
  }

  const displayPct = Math.min(data.utilization_percent, 100);

  return (
    <Card className={compact ? "" : "h-full"}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Target className="h-4 w-4 text-muted-foreground" />
          Current Tranche Utilization
          {data.is_overutilized && (
            <Badge variant="destructive" className="ml-auto text-[10px] flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> Over-utilized
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{data.tranche_title} (#{data.tranche_number})</span>
          <span className="font-semibold text-foreground text-sm">{data.utilization_percent.toFixed(2)}%</span>
        </div>

        <Progress
          value={displayPct}
          className={`h-3 ${data.is_overutilized ? "[&>div]:bg-destructive" : data.utilization_percent >= 80 ? "[&>div]:bg-warning" : "[&>div]:bg-success"}`}
        />

        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] text-muted-foreground">Received</p>
            <p className="text-xs font-semibold">{fmt(data.tranche_received)}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Spent</p>
            <p className="text-xs font-semibold">{fmt(data.tranche_spent)}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Remaining</p>
            <p className={`text-xs font-semibold ${data.remaining_amount < 0 ? "text-destructive" : ""}`}>
              {fmt(data.remaining_amount)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
