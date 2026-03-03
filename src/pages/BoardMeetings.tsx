import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useAIInsight } from "@/hooks/use-ai-insight";
import EmptyState from "@/components/shared/EmptyState";
import AIInsightPanel from "@/components/shared/AIInsightPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarDays, Plus, FileText, CheckCircle2, Clock, AlertTriangle, Brain } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const meetingTypes = [
  { value: "board", label: "Board Meeting" },
  { value: "agm", label: "Annual General Meeting" },
  { value: "egm", label: "Extraordinary General Meeting" },
  { value: "committee", label: "Committee Meeting" },
];

export default function BoardMeetings() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [meetings, setMeetings] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "", meeting_date: "", meeting_time: "", location: "",
    meeting_type: "board", agenda: "", reminder_days: "7",
  });

  // AI agenda generator
  const agendaAI = useAIInsight({ mode: "board_agenda" });

  const fetchMeetings = async () => {
    if (!company) return;
    const { data } = await supabase
      .from("board_meetings")
      .select("*")
      .eq("company_id", company.id)
      .order("meeting_date", { ascending: false });
    setMeetings(data ?? []);
  };

  useEffect(() => { fetchMeetings(); }, [company]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    const { error } = await supabase.from("board_meetings").insert({
      company_id: company.id,
      title: form.title,
      meeting_date: form.meeting_date,
      meeting_time: form.meeting_time || null,
      location: form.location || null,
      meeting_type: form.meeting_type,
      agenda: form.agenda || null,
      reminder_days: Number(form.reminder_days) || 7,
      created_by: user.id,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Board meeting scheduled" });
    setForm({ title: "", meeting_date: "", meeting_time: "", location: "", meeting_type: "board", agenda: "", reminder_days: "7" });
    setOpen(false);
    fetchMeetings();
  };

  const markComplete = async (id: string) => {
    await supabase.from("board_meetings").update({ status: "completed", updated_at: new Date().toISOString() }).eq("id", id);
    toast({ title: "Meeting marked as completed" });
    fetchMeetings();
  };

  const today = new Date().toISOString().split("T")[0];
  const upcoming = meetings.filter(m => m.status === "scheduled" && m.meeting_date >= today);
  const past = meetings.filter(m => m.status === "completed" || m.meeting_date < today);

  // Statutory reminder: Companies Act requires min 4 board meetings/year, gap ≤ 120 days
  const completedThisYear = meetings.filter(m => {
    const year = new Date().getFullYear();
    return m.status === "completed" && new Date(m.meeting_date).getFullYear() === year;
  }).length;

  const lastMeetingDate = meetings.find(m => m.status === "completed")?.meeting_date;
  const daysSinceLastMeeting = lastMeetingDate
    ? Math.floor((Date.now() - new Date(lastMeetingDate).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const statusBadge = (status: string) => {
    switch (status) {
      case "scheduled": return <Badge variant="outline" className="text-xs"><Clock className="h-3 w-3 mr-1" />Scheduled</Badge>;
      case "completed": return <Badge variant="default" className="text-xs"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>;
      case "cancelled": return <Badge variant="secondary" className="text-xs">Cancelled</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Schedule Meeting</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Schedule Board Meeting</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="Q1 Board Meeting" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input type="date" value={form.meeting_date} onChange={e => setForm(f => ({ ...f, meeting_date: e.target.value }))} required />
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input type="time" value={form.meeting_time} onChange={e => setForm(f => ({ ...f, meeting_time: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Meeting Type</Label>
                  <Select value={form.meeting_type} onValueChange={v => setForm(f => ({ ...f, meeting_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {meetingTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Reminder (days before)</Label>
                  <Input type="number" value={form.reminder_days} onChange={e => setForm(f => ({ ...f, reminder_days: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Office / Virtual" />
              </div>
              <div className="space-y-2">
                <Label>Agenda</Label>
                <Textarea value={form.agenda} onChange={e => setForm(f => ({ ...f, agenda: e.target.value }))} rows={3} placeholder="Meeting agenda items..." />
                {!form.agenda && (
                  <div className="rounded-md border border-dashed p-3 bg-muted/30">
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">📋 Statutory Minimum Agenda (Companies Act):</p>
                    <ol className="text-xs text-muted-foreground space-y-0.5 list-decimal ml-4">
                      <li>Confirm minutes of previous meeting</li>
                      <li>Review financial position & cash flow</li>
                      <li>Note compliance status & regulatory updates</li>
                      <li>Review pending actions & decisions</li>
                      <li>Any other business with permission of chair</li>
                    </ol>
                    <Button
                      type="button" variant="ghost" size="sm" className="mt-2 text-xs h-7"
                      onClick={() => setForm(f => ({ ...f, agenda: "1. Confirm minutes of previous meeting\n2. Review financial position & cash flow\n3. Note compliance status & regulatory updates\n4. Review pending actions & decisions\n5. Any other business with permission of chair" }))}
                    >
                      Use Template
                    </Button>
                  </div>
                )}
              </div>
              <Button type="submit" className="w-full">Schedule Meeting</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statutory Compliance Cards */}
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CalendarDays className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{completedThisYear}/4</p>
                <p className="text-xs text-muted-foreground">Board meetings this year (min 4 required)</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              {daysSinceLastMeeting !== null && daysSinceLastMeeting > 100 ? (
                <AlertTriangle className="h-5 w-5 text-destructive" />
              ) : (
                <Clock className="h-5 w-5 text-muted-foreground" />
              )}
              <div>
                <p className="text-2xl font-bold">{daysSinceLastMeeting ?? "—"}</p>
                <p className="text-xs text-muted-foreground">Days since last meeting (max 120 gap)</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{upcoming.length}</p>
                <p className="text-xs text-muted-foreground">Upcoming meetings scheduled</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Agenda Generator */}
      <div className="mb-6">
        <AIInsightPanel title="AI Agenda Generator" loading={agendaAI.loading} error={agendaAI.error} onRun={() => agendaAI.run({ meeting_type: "board", meeting_date: new Date().toISOString().split("T")[0] })}>
          {agendaAI.data?.agenda ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-2">Estimated duration: {agendaAI.data.estimated_duration_minutes} minutes</p>
              {agendaAI.data.agenda.map((item: any, i: number) => (
                <div key={i} className="flex items-start gap-2 text-xs p-2 rounded-md bg-muted/30">
                  <Badge variant="outline" className="text-[9px] h-4 min-w-[18px] justify-center">{item.item_number}</Badge>
                  <div className="flex-1">
                    <p className="font-medium">{item.title}</p>
                    <p className="text-muted-foreground">{item.description}</p>
                    {item.requires_resolution && <Badge variant="secondary" className="text-[9px] mt-1">Requires Resolution</Badge>}
                  </div>
                  <span className="text-muted-foreground whitespace-nowrap">{item.time_minutes}m</span>
                </div>
              ))}
              {agendaAI.data.key_decisions_needed?.length > 0 && (
                <div className="mt-2 pt-2 border-t">
                  <p className="text-[10px] font-semibold uppercase text-muted-foreground mb-1">Key Decisions Needed</p>
                  {agendaAI.data.key_decisions_needed.map((d: string, i: number) => (
                    <p key={i} className="text-xs text-muted-foreground">• {d}</p>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => agendaAI.run({ meeting_type: "board", meeting_date: new Date().toISOString().split("T")[0] })}>
              <Brain className="h-3 w-3 mr-1" /> Generate AI Agenda
            </Button>
          )}
        </AIInsightPanel>
      </div>

      {meetings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No board meetings"
          description="Schedule board meetings to maintain statutory compliance. Companies Act requires min 4 meetings per year."
          actionLabel="Schedule Meeting"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="space-y-6">
          {upcoming.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Upcoming</h3>
              <div className="data-table-wrapper">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {upcoming.map(m => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.title}</TableCell>
                        <TableCell>{m.meeting_date}{m.meeting_time ? ` at ${m.meeting_time}` : ""}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize text-xs">{m.meeting_type}</Badge></TableCell>
                        <TableCell className="text-sm text-muted-foreground">{m.location || "—"}</TableCell>
                        <TableCell>{statusBadge(m.status)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => markComplete(m.id)}>
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Complete
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {past.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Past Meetings</h3>
              <div className="data-table-wrapper">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Resolution</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {past.map(m => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.title}</TableCell>
                        <TableCell>{m.meeting_date}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize text-xs">{m.meeting_type}</Badge></TableCell>
                        <TableCell>{statusBadge(m.status)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{m.resolution_text || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
