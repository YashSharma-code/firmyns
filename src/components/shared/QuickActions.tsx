import { useNavigate } from "react-router-dom";
import { IndianRupee, FileText, FolderKanban, Upload, PenLine, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import MeetingNoteDialog from "@/components/meetings/MeetingNoteDialog";
import DecisionLogDialog from "@/components/decisions/DecisionLogDialog";

const quickActions = [
  { label: "Record Expense", icon: IndianRupee, href: "/money?tab=expenses", color: "bg-primary/10 text-primary" },
  { label: "Upload Document", icon: Upload, href: "/documents", color: "bg-success/10 text-success" },
  { label: "New Project", icon: FolderKanban, href: "/projects", color: "bg-chart-4/10 text-chart-4" },
  { label: "Generate Report", icon: FileText, href: "/reports", color: "bg-warning/10 text-warning" },
];

const actionButtonClass = "h-auto gap-2 py-2.5 px-3.5 hover:shadow-md transition-all rounded-xl flex-1 min-w-[150px]";

export default function QuickActions() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-wrap gap-2 mb-5">
      {quickActions.map((action) => {
        const Icon = action.icon;
        return (
          <Button
            key={action.label}
            variant="outline"
            className={actionButtonClass}
            onClick={() => navigate(action.href)}
          >
            <div className={`flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${action.color}`}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-medium text-foreground">{action.label}</span>
          </Button>
        );
      })}
      <MeetingNoteDialog
        trigger={
          <Button variant="outline" className={actionButtonClass}>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg shrink-0 bg-muted text-muted-foreground">
              <PenLine className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-medium text-foreground">Quick Meeting Note</span>
          </Button>
        }
      />
      <DecisionLogDialog
        trigger={
          <Button variant="outline" className={actionButtonClass}>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg shrink-0 bg-muted text-muted-foreground">
              <Zap className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-medium text-foreground">Log a Decision</span>
          </Button>
        }
      />
    </div>
  );
}
