import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import EmptyState from "@/components/shared/EmptyState";
import { ArrowDownLeft, ArrowUpRight, AlertCircle, List, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

export type FeedDirection = "in" | "out";

export interface FeedItem {
  id: string;
  rawId: string; // actual DB id without prefix
  date: string;
  description: string;
  amount: number;
  direction: FeedDirection;
  type: string;
  status: string;
  needsAction: boolean;
  party?: string;
  project?: string;
  projectId?: string;
  contactId?: string;
  category?: string;
}

type Filter = "all" | "in" | "out" | "action";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in", label: "Money In" },
  { value: "out", label: "Money Out" },
  { value: "action", label: "Needs Action" },
];

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.abs(n));

const typeBadgeVariant = (type: string): "default" | "secondary" | "outline" | "destructive" => {
  switch (type) {
    case "invoice": return "default";
    case "expense": return "secondary";
    case "PR": case "PO": return "outline";
    default: return "secondary";
  }
};

const statusVariant = (status: string): "default" | "secondary" | "outline" | "destructive" => {
  if (["paid", "approved", "completed"].includes(status)) return "default";
  if (["overdue", "rejected", "voided"].includes(status)) return "destructive";
  return "secondary";
};

interface Props {
  items: FeedItem[];
  loading: boolean;
  onEdit?: (item: FeedItem) => void;
}

export default function ActivityFeed({ items, loading, onEdit }: Props) {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = items.filter((item) => {
    if (filter === "in") return item.direction === "in";
    if (filter === "out") return item.direction === "out";
    if (filter === "action") return item.needsAction;
    return true;
  });

  const actionCount = items.filter((i) => i.needsAction).length;

  return (
    <div className="space-y-3">
      {/* Filter pills */}
      <div className="flex items-center gap-1.5">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            variant={filter === f.value ? "default" : "ghost"}
            size="sm"
            className={cn(
              "text-xs rounded-full px-4 h-8",
              filter !== f.value && "text-muted-foreground"
            )}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
            {f.value === "action" && actionCount > 0 && (
              <Badge variant="destructive" className="ml-1.5 h-4 min-w-4 text-[10px] px-1">
                {actionCount}
              </Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Feed table */}
      {loading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={List}
          title={filter === "action" ? "Nothing needs attention" : "No transactions yet"}
          description={
            filter === "action"
              ? "All caught up! No pending items."
              : "Record your first transaction to get started."
          }
        />
      ) : (
        <div className="data-table-wrapper overflow-x-auto">
          <Table>
             <TableHeader>
              <TableRow>
                <TableHead className="w-[80px] hidden sm:table-cell">ID</TableHead>
                <TableHead className="w-[100px]">Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="hidden sm:table-cell">Type</TableHead>
                <TableHead className="hidden md:table-cell">Party / Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                {onEdit && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.slice(0, 50).map((item) => (
                <TableRow key={item.id} className={item.needsAction ? "bg-warning/5" : ""}>
                  <TableCell className="text-[10px] font-mono text-muted-foreground whitespace-nowrap hidden sm:table-cell">
                    {item.rawId.substring(0, 8).toUpperCase()}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {item.date}
                  </TableCell>
                  <TableCell className="font-medium truncate max-w-[140px] sm:max-w-[220px]">
                    {item.description || "—"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant={typeBadgeVariant(item.type)} className="text-[10px] capitalize">
                      {item.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground truncate max-w-[150px]">
                    {item.party || item.project || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(item.status)} className="text-[10px] capitalize">
                      {item.needsAction && <AlertCircle className="h-3 w-3 mr-0.5" />}
                      {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono whitespace-nowrap">
                    <span className={item.direction === "in" ? "text-success" : "text-destructive"}>
                      {item.direction === "in" ? (
                        <ArrowDownLeft className="h-3 w-3 inline mr-1" />
                      ) : (
                        <ArrowUpRight className="h-3 w-3 inline mr-1" />
                      )}
                      {fmt(item.amount)}
                    </span>
                  </TableCell>
                  {onEdit && (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => onEdit(item)}
                      >
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
