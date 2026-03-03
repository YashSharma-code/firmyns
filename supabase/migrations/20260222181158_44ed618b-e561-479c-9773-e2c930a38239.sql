
-- ═══════════════════════════════════════════════════
-- Meeting Notes & Follow-ups
-- ═══════════════════════════════════════════════════

CREATE TABLE public.meeting_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  created_by UUID NOT NULL,
  meeting_with TEXT NOT NULL,
  meeting_type TEXT NOT NULL DEFAULT 'other',
  key_decisions TEXT,
  project_id UUID REFERENCES public.projects(id),
  meeting_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.meeting_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company meeting notes"
  ON public.meeting_notes FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can create meeting notes"
  ON public.meeting_notes FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Users can update own meeting notes"
  ON public.meeting_notes FOR UPDATE
  USING (public.is_company_member(company_id) AND created_by = auth.uid());

CREATE POLICY "Users can delete own meeting notes"
  ON public.meeting_notes FOR DELETE
  USING (public.is_company_member(company_id) AND created_by = auth.uid());

CREATE TRIGGER update_meeting_notes_updated_at
  BEFORE UPDATE ON public.meeting_notes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Follow-ups linked to meeting notes
CREATE TABLE public.meeting_followups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  meeting_note_id UUID NOT NULL REFERENCES public.meeting_notes(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  title TEXT NOT NULL,
  assigned_to TEXT,
  due_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.meeting_followups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company followups"
  ON public.meeting_followups FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can create followups"
  ON public.meeting_followups FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Users can update followups"
  ON public.meeting_followups FOR UPDATE
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can delete followups"
  ON public.meeting_followups FOR DELETE
  USING (public.is_company_member(company_id));

-- ═══════════════════════════════════════════════════
-- Decision Log
-- ═══════════════════════════════════════════════════

CREATE TABLE public.decision_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  created_by UUID NOT NULL,
  decision_text TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'operations',
  involved_people TEXT[] DEFAULT '{}',
  project_id UUID REFERENCES public.projects(id),
  document_id UUID REFERENCES public.documents(id),
  decision_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.decision_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company decisions"
  ON public.decision_log FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can create decisions"
  ON public.decision_log FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Users can update own decisions"
  ON public.decision_log FOR UPDATE
  USING (public.is_company_member(company_id) AND created_by = auth.uid());

CREATE POLICY "Users can delete own decisions"
  ON public.decision_log FOR DELETE
  USING (public.is_company_member(company_id) AND created_by = auth.uid());

CREATE TRIGGER update_decision_log_updated_at
  BEFORE UPDATE ON public.decision_log
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ═══════════════════════════════════════════════════
-- Weekly Reflections
-- ═══════════════════════════════════════════════════

CREATE TABLE public.weekly_reflections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  created_by UUID NOT NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  auto_summary JSONB DEFAULT '{}',
  went_well TEXT,
  blockers TEXT,
  next_week_focus TEXT,
  shared_with_incubator BOOLEAN NOT NULL DEFAULT false,
  shared_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.weekly_reflections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company reflections"
  ON public.weekly_reflections FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can create reflections"
  ON public.weekly_reflections FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Users can update own reflections"
  ON public.weekly_reflections FOR UPDATE
  USING (public.is_company_member(company_id) AND created_by = auth.uid());

CREATE TRIGGER update_weekly_reflections_updated_at
  BEFORE UPDATE ON public.weekly_reflections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add unique constraint for one reflection per week per company
ALTER TABLE public.weekly_reflections
  ADD CONSTRAINT unique_weekly_reflection UNIQUE (company_id, week_start);
