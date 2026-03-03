import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Plus, X, Receipt, Upload, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const actions = [
  { label: "Record Expense", icon: Receipt, href: "/money?tab=expenses", color: "bg-primary" },
  { label: "Upload Document", icon: Upload, href: "/documents", color: "bg-firmyn-green" },
  { label: "Update Milestone", icon: CheckCircle, href: "/projects", color: "bg-firmyn-teal" },
];

export default function FloatingActionButton() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Hide on settings page
  if (location.pathname.startsWith("/settings")) return null;

  return (
    <>
      {/* Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-foreground/10 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 sm:bottom-8 sm:right-8">
        {/* Speed dial options */}
        <AnimatePresence>
          {open && actions.map((action, i) => (
            <motion.button
              key={action.label}
              initial={{ opacity: 0, y: 20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.8 }}
              transition={{ delay: (actions.length - 1 - i) * 0.05, duration: 0.2 }}
              onClick={() => { navigate(action.href); setOpen(false); }}
              className="flex items-center gap-3 group"
            >
              <span className="rounded-lg bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-lg border opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {action.label}
              </span>
              <div className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-110",
                action.color
              )}>
                <action.icon className="h-5 w-5 text-white" />
              </div>
            </motion.button>
          ))}
        </AnimatePresence>

        {/* Main FAB */}
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl shadow-primary/25 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/30 hover:scale-105",
            open && "rotate-45 bg-muted text-muted-foreground shadow-lg"
          )}
        >
          {open ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
        </button>
      </div>
    </>
  );
}
