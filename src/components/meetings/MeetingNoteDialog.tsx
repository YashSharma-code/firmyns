import { useState } from "react";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { PenLine, Plus, X, Calendar, User } from "lucide-react";
import { cn } from "@/lib/utils";

const MEETING_TYPES = [
  { value: "team", label: "Team" },
  { value: "vendor", label: "Vendor" },
  { value: "investor", label: "Investor" },
  { value: "incubator", label: "Incubator" },
  { value: "board", label: "Board" },
  { value: "other", label: "Other" },
];

interface Followup {
  title: string;
  assigned_to: string;
  due_date: string;
}

interface MeetingNoteDialogProps {
  trigger?: React.ReactNode;
  onSaved?: () => void;
}

export default function MeetingNoteDialog({ trigger, onSaved }: MeetingNoteDialogProps) {
  const { company } = useCompany();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [meetingWith, setMeetingWith] = useState("");
  const [meetingType, setMeetingType] = useState("team");
  const [keyDecisions, setKeyDecisions] = useState("");
  const [meetingDate, setMeetingDate] = useState(new Date().toISOString().split("T")[0]);
  const [followups, setFollowups] = useState<Followup[]>([]);

  const addFollowup = () => setFollowups([...followups, { title: "", assigned_to: "", due_date: "" }]);
  const removeFollowup = (i: number) => setFollowups(followups.filter((_, idx) => idx !== i));
  const updateFollowup = (i: number, field: keyof Followup, value: string) => {
    const updated = [...followups];
    updated[i] = { ...updated[i], [field]: value };
    setFollowups(updated);
  };

  const reset = () => {
    setMeetingWith("");
    setMeetingType("team");
    setKeyDecisions("");
    setMeetingDate(new Date().toISOString().split("T")[0]);
    setFollowups([]);
  };

  const handleSave = async () => {
    if (!company || !user || !meetingWith.trim()) return;
    setSaving(true);
    try {
      const { data: note, error } = await supabase
        .from("meeting_notes")
        .insert({
          company_id: company.id,
          created_by: user.id,
          meeting_with: meetingWith.trim(),
          meeting_type: meetingType,
          key_decisions: keyDecisions.trim() || null,
          meeting_date: meetingDate,
        })
        .select("id")
        .single();

      if (error) throw error;

      // Insert followups
      const validFollowups = followups.filter(f => f.title.trim());
      if (validFollowups.length > 0 && note) {
        const { error: fError } = await supabase.from("meeting_followups").insert(
          validFollowups.map(f => ({
            meeting_note_id: note.id,
            company_id: company.id,
            title: f.title.trim(),
            assigned_to: f.assigned_to.trim() || null,
            due_date: f.due_date || null,
          }))
        );
        if (fError) console.error("Followup insert error:", fError);
      }

      toast({ title: "Meeting note saved", description: `${validFollowups.length} follow-up(s) created.` });
      reset();
      setOpen(false);
      onSaved?.();
    } catch (e: any) {
      toast({ title: "Error saving", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1.5">
            <PenLine className="h-3.5 w-3.5" /> Quick Meeting Note
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <PenLine className="h-4 w-4 text-primary" /> Quick Meeting Note
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Meeting with */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Meeting with</label>
            <Input
              placeholder="e.g. Simhatel Technologies, Team standup..."
              value={meetingWith}
              onChange={e => setMeetingWith(e.target.value)}
              className="mt-1"
            />
          </div>

          {/* Type + Date row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <Select value={meetingType} onValueChange={setMeetingType}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MEETING_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Date</label>
              <Input type="date" value={meetingDate} onChange={e => setMeetingDate(e.target.value)} className="mt-1" />
            </div>
          </div>

          {/* Key decisions */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Key decisions</label>
            <Textarea
              placeholder="What was agreed? Any commitments made?"
              value={keyDecisions}
              onChange={e => setKeyDecisions(e.target.value)}
              className="mt-1 min-h-[80px]"
            />
          </div>

          {/* Follow-ups */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-muted-foreground">Follow-ups</label>
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={addFollowup}>
                <Plus className="h-3 w-3" /> Add
              </Button>
            </div>
            {followups.length === 0 && (
              <p className="text-xs text-muted-foreground py-2 text-center border border-dashed rounded-lg">
                No follow-ups yet. Click "Add" to create action items.
              </p>
            )}
            <div className="space-y-2">
              {followups.map((f, i) => (
                <div key={i} className="rounded-lg border bg-muted/30 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Follow-up task..."
                      value={f.title}
                      onChange={e => updateFollowup(i, "title", e.target.value)}
                      className="flex-1 h-8 text-sm"
                    />
                    <button onClick={() => removeFollowup(i)} className="text-muted-foreground hover:text-destructive transition-colors">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <User className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                      <Input
                        placeholder="Assigned to"
                        value={f.assigned_to}
                        onChange={e => updateFollowup(i, "assigned_to", e.target.value)}
                        className="pl-7 h-8 text-xs"
                      />
                    </div>
                    <Input
                      type="date"
                      value={f.due_date}
                      onChange={e => updateFollowup(i, "due_date", e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving || !meetingWith.trim()} className="w-full">
            {saving ? "Saving…" : "Save Note"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
