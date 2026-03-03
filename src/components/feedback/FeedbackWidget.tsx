import { useState } from "react";
import { MessageSquarePlus, X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const moods = [
  { emoji: "😍", label: "Love it", value: 5 },
  { emoji: "😊", label: "Good", value: 4 },
  { emoji: "😐", label: "Okay", value: 3 },
  { emoji: "😕", label: "Confused", value: 2 },
  { emoji: "😤", label: "Frustrated", value: 1 },
];

export default function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { company } = useCompany();
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (!mood && !message.trim()) return;
    setLoading(true);
    try {
      // Log feedback as an activity log entry
      await supabase.from("activity_log").insert({
        company_id: company?.id || "00000000-0000-0000-0000-000000000000",
        user_id: user?.id || "",
        entity_type: "feedback",
        action: "submitted",
        entity_label: `Mood: ${mood || "N/A"}`,
        metadata: { mood, message, page: window.location.pathname },
      });
      toast({ title: "Thanks for your feedback! 🙏", description: "Your input helps us improve Firmyn." });
      setOpen(false);
      setMood(null);
      setMessage("");
    } catch {
      toast({ title: "Couldn't send feedback", description: "Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Trigger button — fixed bottom-left */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "fixed bottom-6 left-6 z-50 flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:scale-105",
          "sm:bottom-8 sm:left-8"
        )}
      >
        {open ? <X className="h-4 w-4" /> : <MessageSquarePlus className="h-4 w-4" />}
        <span className="hidden sm:inline">{open ? "Close" : "Feedback"}</span>
      </button>

      {/* Feedback panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="fixed bottom-20 left-6 sm:left-8 z-50 w-80 rounded-2xl border border-border bg-card p-5 shadow-2xl"
          >
            <h3 className="text-sm font-semibold text-foreground mb-1">How's your experience?</h3>
            <p className="text-xs text-muted-foreground mb-3">Your feedback shapes Firmyn's future.</p>

            {/* Mood selector */}
            <div className="flex justify-between mb-4">
              {moods.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setMood(m.value)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg px-2 py-1.5 transition-all text-2xl",
                    mood === m.value
                      ? "bg-primary/10 scale-110"
                      : "hover:bg-muted opacity-60 hover:opacity-100"
                  )}
                >
                  <span>{m.emoji}</span>
                  <span className="text-[10px] text-muted-foreground">{m.label}</span>
                </button>
              ))}
            </div>

            {/* Message */}
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us more (optional)…"
              rows={3}
              className="text-sm resize-none mb-3"
            />

            <Button
              onClick={handleSubmit}
              disabled={loading || (!mood && !message.trim())}
              className="w-full gap-2"
              size="sm"
            >
              <Send className="h-3.5 w-3.5" />
              {loading ? "Sending…" : "Send Feedback"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
