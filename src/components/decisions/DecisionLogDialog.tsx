import { useState } from "react";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Zap, Users } from "lucide-react";

const CATEGORIES = [
  { value: "operations", label: "Operations" },
  { value: "financial", label: "Financial" },
  { value: "team", label: "Team" },
  { value: "strategic", label: "Strategic" },
  { value: "vendor", label: "Vendor" },
  { value: "compliance", label: "Compliance" },
];

interface DecisionLogDialogProps {
  trigger?: React.ReactNode;
  onSaved?: () => void;
}

export default function DecisionLogDialog({ trigger, onSaved }: DecisionLogDialogProps) {
  const { company } = useCompany();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [decisionText, setDecisionText] = useState("");
  const [category, setCategory] = useState("operations");
  const [involvedPeople, setInvolvedPeople] = useState("");
  const [decisionDate, setDecisionDate] = useState(new Date().toISOString().split("T")[0]);

  const reset = () => {
    setDecisionText("");
    setCategory("operations");
    setInvolvedPeople("");
    setDecisionDate(new Date().toISOString().split("T")[0]);
  };

  const handleSave = async () => {
    if (!company || !user || !decisionText.trim()) return;
    setSaving(true);
    try {
      const people = involvedPeople
        .split(",")
        .map(p => p.trim())
        .filter(Boolean);

      const { error } = await supabase.from("decision_log").insert({
        company_id: company.id,
        created_by: user.id,
        decision_text: decisionText.trim(),
        category,
        involved_people: people,
        decision_date: decisionDate,
      });

      if (error) throw error;

      toast({ title: "Decision logged", description: "This decision is now part of your governance record." });
      reset();
      setOpen(false);
      onSaved?.();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1.5">
            <Zap className="h-3.5 w-3.5" /> Log a Decision
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <Zap className="h-4 w-4 text-primary" /> Log a Decision
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">What did you decide?</label>
            <Textarea
              placeholder="e.g. Selected F2Root as equipment vendor — best price-to-quality ratio, local support"
              value={decisionText}
              onChange={e => setDecisionText(e.target.value)}
              className="mt-1 min-h-[80px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Category</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Date</label>
              <Input type="date" value={decisionDate} onChange={e => setDecisionDate(e.target.value)} className="mt-1" />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Users className="h-3 w-3" /> Who was involved?
            </label>
            <Input
              placeholder="Names separated by commas"
              value={involvedPeople}
              onChange={e => setInvolvedPeople(e.target.value)}
              className="mt-1"
            />
          </div>

          <Button onClick={handleSave} disabled={saving || !decisionText.trim()} className="w-full">
            {saving ? "Saving…" : "Save Decision"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
