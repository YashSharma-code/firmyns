import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Receipt, FileText, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Alert {
  id: string;
  icon: React.ElementType;
  iconClass: string;
  title: string;
  description: string;
  actionLabel: string;
  action: () => void;
}

interface Props {
  bankConnected: boolean;
  missingReceiptsCount: number;
  overdueComplianceCount: number;
  pendingTdsCount: number;
}

export default function SmartAlerts({
  bankConnected,
  missingReceiptsCount,
  overdueComplianceCount,
  pendingTdsCount,
}: Props) {
  const navigate = useNavigate();

  const alerts: Alert[] = [];

  if (!bankConnected) {
    alerts.push({
      id: "bank",
      icon: AlertTriangle,
      iconClass: "text-destructive bg-destructive/10",
      title: "Bank not connected",
      description: "Auto-sync transactions instead of manual entry",
      actionLabel: "Connect →",
      action: () => navigate("/money?view=banking"),
    });
  }

  if (missingReceiptsCount > 0) {
    alerts.push({
      id: "receipts",
      icon: Receipt,
      iconClass: "text-warning bg-warning/10",
      title: `${missingReceiptsCount} expenses missing receipts`,
      description: "Upload docs to stay audit-ready",
      actionLabel: "Upload →",
      action: () => navigate("/documents"),
    });
  }

  if (overdueComplianceCount > 0) {
    alerts.push({
      id: "compliance",
      icon: FileText,
      iconClass: "text-destructive bg-destructive/10",
      title: `${overdueComplianceCount} compliance items overdue`,
      description: "Penalties accrue daily. Late GST filing attracts ₹50/day (CGST+SGST) + 18% interest.",
      actionLabel: "Review →",
      action: () => navigate("/reports?tab=financial"),
    });
  }

  if (pendingTdsCount > 0) {
    alerts.push({
      id: "tds",
      icon: CreditCard,
      iconClass: "text-primary bg-primary/10",
      title: `TDS ready to pay`,
      description: `${pendingTdsCount} deduction(s) pending. Late deposit attracts 1.5%/mo interest u/s 201(1A).`,
      actionLabel: "Pay →",
      action: () => navigate("/money?view=tds"),
    });
  }

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
        Needs Your Attention
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {alerts.map((a) => (
          <Card
            key={a.id}
            className="cursor-pointer hover:shadow-md transition-shadow border"
            onClick={a.action}
          >
            <CardContent className="p-4 flex items-start gap-3">
              <div className={`rounded-lg p-2 shrink-0 ${a.iconClass}`}>
                <a.icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-tight">{a.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {a.description}
                </p>
                <span className="text-xs font-medium text-primary mt-1 inline-block">
                  {a.actionLabel}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
