import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import EmptyState from "@/components/shared/EmptyState";
import { Plus, Target, Pencil, CalendarIcon, ArrowDown, AlertTriangle, Link2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, addMonths, startOfMonth, endOfMonth, differenceInMonths, isWithinInterval, isBefore, isAfter, parseISO, addDays, differenceInDays } from "date-fns";

interface Props { projectId: string; }

interface Milestone {
  id: string;
  title: string;
  owner: string | null;
  start_date: string | null;
  end_date: string | null;
  completion_date: string | null;
  completion_percent: number;
  status: string;
  remarks: string | null;
  start_quarter: string | null;
  end_quarter: string | null;
  depends_on: string | null;
}

interface ProjectInfo {
  start_date: string | null;
  end_date: string | null;
  duration_months: number | null;
}

const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  "on_track": "default",
  "active": "default",
  "behind_schedule": "destructive",
  "delayed": "destructive",
  "completed": "outline",
  "upcoming": "secondary",
  "not_started": "secondary",
};

const statusLabels: Record<string, string> = {
  on_track: "On Track",
  active: "On Track",
  behind_schedule: "Behind Schedule",
  delayed: "Delayed",
  completed: "Completed",
  upcoming: "Upcoming",
  not_started: "Upcoming",
};

function computeAutoStatus(m: Milestone, projectStart: Date | null): string {
  if (m.completion_percent >= 100 || m.status === "completed") return "completed";
  if (m.status === "delayed") return "delayed";

  const today = new Date();
  const startDate = m.start_date ? parseISO(m.start_date) : null;
  const endDate = m.end_date ? parseISO(m.end_date) : null;

  if (startDate && isAfter(startDate, today)) return "upcoming";
  if (!endDate) return "on_track";

  if (startDate && endDate) {
    const totalDuration = differenceInMonths(endDate, startDate) || 1;
    const elapsed = differenceInMonths(today, startDate);
    const expectedPct = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
    if (m.completion_percent < expectedPct - 15) return "behind_schedule";
  }

  if (isBefore(endDate, today) && m.completion_percent < 100) return "behind_schedule";

  return "on_track";
}

function getQuarterLabel(monthDate: Date, projectStart: Date): string {
  const monthsFromStart = differenceInMonths(monthDate, projectStart);
  const q = Math.floor(monthsFromStart / 3) + 1;
  const y = Math.floor((q - 1) / 4) + 1;
  const qInYear = ((q - 1) % 4) + 1;
  return `Y${y}Q${qInYear}`;
}

interface DependencyWarning {
  milestoneId: string;
  milestoneTitle: string;
  dependsOnTitle: string;
  suggestedDate: string;
  delayDays: number;
}

function computeDependencyWarnings(milestones: Milestone[]): DependencyWarning[] {
  const warnings: DependencyWarning[] = [];
  const msMap = new Map(milestones.map(m => [m.id, m]));

  for (const m of milestones) {
    if (!m.depends_on) continue;
    const dep = msMap.get(m.depends_on);
    if (!dep) continue;

    const depStatus = computeAutoStatus(dep, null);
    if ((depStatus === "delayed" || depStatus === "behind_schedule") && dep.end_date && m.start_date) {
      const depEnd = parseISO(dep.end_date);
      const mStart = parseISO(m.start_date);
      const today = new Date();

      if (isBefore(depEnd, today) && dep.completion_percent < 100) {
        // Dependency is overdue — calculate new suggested start
        const daysLate = differenceInDays(today, depEnd);
        const suggestedStart = addDays(mStart, daysLate);
        warnings.push({
          milestoneId: m.id,
          milestoneTitle: m.title,
          dependsOnTitle: dep.title,
          suggestedDate: format(suggestedStart, "dd MMM yyyy"),
          delayDays: daysLate,
        });
      }
    }
  }
  return warnings;
}

export default function MilestonesTab({ projectId }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", owner: "", status: "upcoming",
    completion_percent: "0", remarks: "",
    start_date: undefined as Date | undefined,
    end_date: undefined as Date | undefined,
    completion_date: undefined as Date | undefined,
    depends_on: "" as string,
  });

  const fetchData = async () => {
    if (!company) return;
    const [{ data: proj }, { data: ms }] = await Promise.all([
      supabase.from("projects").select("start_date, end_date, duration_months").eq("id", projectId).single(),
      supabase.from("milestones").select("id, title, owner, start_date, end_date, completion_date, completion_percent, status, remarks, start_quarter, end_quarter, depends_on")
        .eq("project_id", projectId).eq("company_id", company.id).order("start_date", { ascending: true }),
    ]);
    setProject(proj as ProjectInfo | null);
    setMilestones(((ms as unknown) as Milestone[]) ?? []);
  };

  useEffect(() => { fetchData(); }, [company, projectId]);

  const projectStart = project?.start_date ? parseISO(project.start_date) : null;
  const projectEnd = project?.end_date ? parseISO(project.end_date) : null;
  const durationMonths = project?.duration_months || (projectStart && projectEnd ? differenceInMonths(projectEnd, projectStart) : 48);

  const timelineMonths = useMemo(() => {
    if (!projectStart) return [];
    const months: Date[] = [];
    for (let i = 0; i < durationMonths; i++) {
      months.push(startOfMonth(addMonths(projectStart, i)));
    }
    return months;
  }, [projectStart, durationMonths]);

  const today = new Date();
  const todayMonthIdx = projectStart ? differenceInMonths(startOfMonth(today), startOfMonth(projectStart)) : -1;

  const overallExpected = projectStart ? Math.min(100, Math.max(0, (differenceInMonths(today, projectStart) / durationMonths) * 100)) : 0;
  const overallActual = milestones.length > 0 ? milestones.reduce((s, m) => s + m.completion_percent, 0) / milestones.length : 0;

  const dependencyWarnings = useMemo(() => computeDependencyWarnings(milestones), [milestones]);

  const resetForm = () => setForm({ title: "", owner: "", status: "upcoming", completion_percent: "0", remarks: "", start_date: undefined, end_date: undefined, completion_date: undefined, depends_on: "" });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const payload = {
      company_id: company.id,
      project_id: projectId,
      title: form.title,
      owner: form.owner || null,
      status: form.status,
      completion_percent: Number(form.completion_percent) || 0,
      remarks: form.remarks || null,
      start_date: form.start_date ? format(form.start_date, "yyyy-MM-dd") : null,
      end_date: form.end_date ? format(form.end_date, "yyyy-MM-dd") : null,
      completion_date: form.completion_date ? format(form.completion_date, "yyyy-MM-dd") : null,
      depends_on: form.depends_on || null,
    };

    let error;
    if (editId) {
      ({ error } = await supabase.from("milestones").update(payload).eq("id", editId));
    } else {
      ({ error } = await supabase.from("milestones").insert(payload));
    }
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: editId ? "Milestone updated" : "Milestone created" });
    resetForm();
    setEditId(null);
    setOpen(false);
    fetchData();
  };

  const openEdit = (m: Milestone) => {
    setEditId(m.id);
    setForm({
      title: m.title,
      owner: m.owner || "",
      status: m.status,
      completion_percent: String(m.completion_percent),
      remarks: m.remarks || "",
      start_date: m.start_date ? parseISO(m.start_date) : undefined,
      end_date: m.end_date ? parseISO(m.end_date) : undefined,
      completion_date: m.completion_date ? parseISO(m.completion_date) : undefined,
      depends_on: m.depends_on || "",
    });
    setOpen(true);
  };

  const handleQuickUpdate = async (id: string, field: string, value: any) => {
    const { error } = await supabase.from("milestones").update({ [field]: value }).eq("id", id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    fetchData();
  };

  const visibleRange = useMemo(() => {
    if (timelineMonths.length <= 24) return timelineMonths;
    const start = Math.max(0, todayMonthIdx - 6);
    const end = Math.min(timelineMonths.length, start + 24);
    return timelineMonths.slice(start, end);
  }, [timelineMonths, todayMonthIdx]);

  const visibleStartIdx = timelineMonths.indexOf(visibleRange[0]);

  const quarterGroups = useMemo(() => {
    if (!projectStart || visibleRange.length === 0) return [];
    const groups: { label: string; span: number }[] = [];
    let currentQ = "";
    let span = 0;
    visibleRange.forEach((m) => {
      const q = getQuarterLabel(m, projectStart);
      if (q === currentQ) { span++; }
      else { if (currentQ) groups.push({ label: currentQ, span }); currentQ = q; span = 1; }
    });
    if (currentQ) groups.push({ label: currentQ, span });
    return groups;
  }, [visibleRange, projectStart]);

  const getMilestoneDep = (id: string) => milestones.find(m => m.id === id);

  const DatePickerField = ({ label, value, onChange }: { label: string; value: Date | undefined; onChange: (d: Date | undefined) => void }) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start text-left font-normal">
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value ? format(value, "dd MMM yyyy") : "Pick date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={value} onSelect={onChange} /></PopoverContent>
      </Popover>
    </div>
  );

  return (
    <div className="space-y-4 pt-4">
      {/* Dependency Warnings */}
      {dependencyWarnings.length > 0 && (
        <Card className="border-warning/40 bg-warning/5">
          <CardContent className="py-3 px-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-warning">
              <AlertTriangle className="h-4 w-4" />
              Dependency Impact ({dependencyWarnings.length})
            </div>
            {dependencyWarnings.map(w => (
              <div key={w.milestoneId} className="text-sm text-muted-foreground pl-6">
                <span className="font-medium text-foreground">{w.milestoneTitle}</span> depends on <span className="font-medium text-foreground">{w.dependsOnTitle}</span> completion.
                {" "}{w.dependsOnTitle} is delayed → start date should move to <span className="font-semibold text-warning">{w.suggestedDate}</span> ({w.delayDays}d delay).
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Progress Summary */}
      {projectStart && milestones.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-muted/40 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Expected Progress</p>
            <p className="text-lg font-semibold">{overallExpected.toFixed(0)}%</p>
          </div>
          <div className="bg-muted/40 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Actual Progress</p>
            <p className={`text-lg font-semibold ${overallActual < overallExpected - 10 ? "text-destructive" : "text-primary"}`}>{overallActual.toFixed(0)}%</p>
          </div>
          <div className="bg-muted/40 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Status</p>
            <p className={`text-lg font-semibold ${overallActual >= overallExpected - 10 ? "text-primary" : "text-destructive"}`}>
              {overallActual >= overallExpected - 10 ? "On Track" : "Behind"}
            </p>
          </div>
          <div className="bg-muted/40 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Current Quarter</p>
            <p className="text-lg font-semibold">{projectStart ? getQuarterLabel(today, projectStart) : "—"}</p>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Work Package Timeline</h3>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditId(null); resetForm(); } }}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Milestone</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>{editId ? "Edit Milestone" : "Add Milestone"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSave} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <DatePickerField label="Start Date" value={form.start_date} onChange={d => setForm(f => ({ ...f, start_date: d }))} />
                <DatePickerField label="End Date" value={form.end_date} onChange={d => setForm(f => ({ ...f, end_date: d }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Owner</Label>
                  <Input value={form.owner} onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="on_track">On Track</SelectItem>
                      <SelectItem value="behind_schedule">Behind Schedule</SelectItem>
                      <SelectItem value="delayed">Delayed</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5"><Link2 className="h-3.5 w-3.5" /> Depends On</Label>
                <Select value={form.depends_on} onValueChange={v => setForm(f => ({ ...f, depends_on: v }))}>
                  <SelectTrigger><SelectValue placeholder="No dependency" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {milestones.filter(m => m.id !== editId).map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Completion %</Label>
                  <Input type="number" min="0" max="100" value={form.completion_percent} onChange={e => setForm(f => ({ ...f, completion_percent: e.target.value }))} />
                </div>
                <DatePickerField label="Completion Date" value={form.completion_date} onChange={d => setForm(f => ({ ...f, completion_date: d }))} />
              </div>
              <div className="space-y-2">
                <Label>Remarks</Label>
                <Textarea value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} placeholder="Justification or notes..." />
              </div>
              <Button type="submit" className="w-full">{editId ? "Update Milestone" : "Add Milestone"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {milestones.length === 0 ? (
        <EmptyState icon={Target} title="No milestones yet" description="Add work packages to track project progress." actionLabel="Add Milestone" onAction={() => setOpen(true)} />
      ) : (
        <div className="data-table-wrapper overflow-x-auto">
          <Table>
            <TableHeader>
              {projectStart && (
                <TableRow>
                  <TableHead colSpan={2} className="border-b-0" />
                  {quarterGroups.map((g, i) => (
                    <TableHead key={i} colSpan={g.span} className="text-center text-xs font-semibold text-primary border-b-0 border-x border-border/30">{g.label}</TableHead>
                  ))}
                  <TableHead colSpan={3} className="border-b-0" />
                </TableRow>
              )}
              <TableRow>
                <TableHead className="min-w-[200px]">Work Package</TableHead>
                <TableHead className="w-[80px]">Owner</TableHead>
                {visibleRange.map((m, i) => {
                  const idx = visibleStartIdx + i;
                  const isToday = idx === todayMonthIdx;
                  return (
                    <TableHead key={i} className={`text-center w-[44px] text-[10px] px-0 ${isToday ? "bg-primary/10 font-bold" : ""}`}>
                      {format(m, "MMM")}<br /><span className="text-muted-foreground">{format(m, "yy")}</span>
                    </TableHead>
                  );
                })}
                <TableHead className="w-[100px]">Progress</TableHead>
                <TableHead className="w-[90px]">Status</TableHead>
                <TableHead className="w-[40px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {milestones.map(m => {
                const autoStatus = computeAutoStatus(m, projectStart);
                const mStart = m.start_date ? startOfMonth(parseISO(m.start_date)) : null;
                const mEnd = m.end_date ? endOfMonth(parseISO(m.end_date)) : null;
                const dep = m.depends_on ? getMilestoneDep(m.depends_on) : null;
                const hasWarning = dependencyWarnings.some(w => w.milestoneId === m.id);

                return (
                  <TableRow key={m.id} className={hasWarning ? "bg-warning/5" : ""}>
                    <TableCell className="font-medium text-sm">
                      <div className="flex items-center gap-1">
                        {m.title}
                        {hasWarning && <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />}
                      </div>
                      {m.start_date && m.end_date && (
                        <span className="text-[10px] text-muted-foreground">{format(parseISO(m.start_date), "dd MMM yy")} – {format(parseISO(m.end_date), "dd MMM yy")}</span>
                      )}
                      {dep && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                          <Link2 className="h-2.5 w-2.5" /> Depends on: {dep.title}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{m.owner || "—"}</TableCell>
                    {visibleRange.map((month, i) => {
                      const monthStart = startOfMonth(month);
                      const monthEnd = endOfMonth(month);
                      const idx = visibleStartIdx + i;
                      const isToday = idx === todayMonthIdx;
                      const active = mStart && mEnd && (
                        isWithinInterval(monthStart, { start: mStart, end: mEnd }) ||
                        isWithinInterval(monthEnd, { start: mStart, end: mEnd }) ||
                        (isBefore(mStart, monthStart) && isAfter(mEnd, monthEnd))
                      );

                      return (
                        <TableCell key={i} className={`p-0.5 relative ${isToday ? "bg-primary/5" : ""}`}>
                          {isToday && (
                            <div className="absolute inset-y-0 left-1/2 w-0.5 bg-primary/60 -translate-x-1/2 z-10" />
                          )}
                          <div className={`h-5 rounded-sm ${
                            active
                              ? autoStatus === "completed" ? "bg-chart-2/30 border border-chart-2/50"
                                : autoStatus === "behind_schedule" || autoStatus === "delayed" ? "bg-destructive/20 border border-destructive/40"
                                : "bg-primary/20 border border-primary/40"
                              : "bg-muted/20"
                          }`} />
                        </TableCell>
                      );
                    })}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={m.completion_percent} className="h-2 flex-1" />
                        <span className="text-xs font-mono w-8">{m.completion_percent}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusColors[autoStatus] || "secondary"} className="text-xs whitespace-nowrap">
                        {statusLabels[autoStatus] || autoStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(m)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
