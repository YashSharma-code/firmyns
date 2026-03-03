
-- scheme_embeddings: cache AI-generated embeddings for grant schemes
CREATE TABLE public.scheme_embeddings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  scheme_id UUID NOT NULL REFERENCES public.grant_schemes(id) ON DELETE CASCADE,
  embedding_type TEXT NOT NULL DEFAULT 'narrative',
  objectives_text TEXT,
  activities_text TEXT,
  beneficiaries_text TEXT,
  exclusions_text TEXT,
  embedding_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(scheme_id, embedding_type)
);

-- company_embeddings: cache AI-generated embeddings for companies
CREATE TABLE public.company_embeddings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  embedding_type TEXT NOT NULL DEFAULT 'narrative',
  problem_text TEXT,
  solution_text TEXT,
  impact_text TEXT,
  innovation_text TEXT,
  embedding_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, embedding_type)
);

-- company_grant_match_scores: full scoring breakdown per match
CREATE TABLE public.company_grant_match_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.company_grant_matches(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  scheme_id UUID NOT NULL REFERENCES public.grant_schemes(id) ON DELETE CASCADE,
  eligibility_confidence NUMERIC DEFAULT 0,
  narrative_fit NUMERIC DEFAULT 0,
  sector_theme_fit NUMERIC DEFAULT 0,
  stage_ticket_fit NUMERIC DEFAULT 0,
  doc_readiness NUMERIC DEFAULT 0,
  registration_readiness NUMERIC DEFAULT 0,
  impact_alignment NUMERIC DEFAULT 0,
  tech_innovation NUMERIC DEFAULT 0,
  venture_profile_completeness NUMERIC DEFAULT 0,
  effort_vs_reward NUMERIC DEFAULT 0,
  deadline_urgency NUMERIC DEFAULT 0,
  total_score NUMERIC DEFAULT 0,
  effort_score NUMERIC DEFAULT 0,
  reward_score NUMERIC DEFAULT 0,
  expected_value_score NUMERIC DEFAULT 0,
  match_confidence TEXT DEFAULT 'low',
  ai_why_matched TEXT[],
  ai_why_not_higher TEXT[],
  penalties JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(match_id)
);

-- grant_gap_tasks: structured action plan items per match
CREATE TABLE public.grant_gap_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.company_grant_matches(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  gap_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  difficulty TEXT DEFAULT 'medium',
  score_lift NUMERIC DEFAULT 0,
  time_estimate TEXT,
  action_label TEXT,
  priority TEXT DEFAULT 'medium',
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- match_outcomes: track user interactions for learning
CREATE TABLE public.match_outcomes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.company_grant_matches(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  scheme_id UUID NOT NULL REFERENCES public.grant_schemes(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'
);

-- RLS policies
ALTER TABLE public.scheme_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_grant_match_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grant_gap_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_outcomes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can read their embeddings" ON public.company_embeddings FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "Company members can read match scores" ON public.company_grant_match_scores FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "Company members can read gap tasks" ON public.grant_gap_tasks FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "Company members can update gap tasks" ON public.grant_gap_tasks FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "Company members can read match outcomes" ON public.match_outcomes FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "Company members can insert match outcomes" ON public.match_outcomes FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "Anyone can read scheme embeddings" ON public.scheme_embeddings FOR SELECT USING (true);
