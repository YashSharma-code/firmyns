import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ResponsiveTableProps {
  children: ReactNode;
  className?: string;
}

/**
 * Wraps a <Table> with horizontal scroll on mobile, min-width to prevent
 * column crush, and a subtle fade-hint on the right edge.
 */
export default function ResponsiveTable({ children, className }: ResponsiveTableProps) {
  return (
    <div className={cn("data-table-wrapper", className)}>
      <div className="overflow-x-auto -mx-0">
        <div className="min-w-[600px]">
          {children}
        </div>
      </div>
    </div>
  );
}
