
-- ============================================================
-- OBLIGATION TASKS TABLE
-- ============================================================
CREATE TABLE public.tasks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  title text NOT NULL,
  description text,
  owner_user_id uuid,
  due_date date,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
  linked_module text NOT NULL DEFAULT 'general',
  linked_entity_type text,
  linked_entity_id uuid,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'auto')),
  source_event text,
  completed_at timestamp with time zone,
  completed_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view tasks"
  ON public.tasks FOR SELECT
  USING (is_company_member(company_id));

CREATE POLICY "Members can create tasks"
  ON public.tasks FOR INSERT
  WITH CHECK (is_company_member(company_id));

CREATE POLICY "Members can update tasks"
  ON public.tasks FOR UPDATE
  USING (is_company_member(company_id));

CREATE POLICY "Members can delete tasks"
  ON public.tasks FOR DELETE
  USING (is_company_member(company_id));

-- Updated_at trigger
CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index for fast dashboard queries
CREATE INDEX idx_tasks_company_status ON public.tasks(company_id, status);
CREATE INDEX idx_tasks_due_date ON public.tasks(due_date) WHERE status = 'pending';

-- ============================================================
-- AUTO-TASK GENERATION FUNCTIONS
-- ============================================================

-- 1. Employee added → "Issue offer letter" task
CREATE OR REPLACE FUNCTION public.auto_task_employee_added()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.tasks (company_id, title, description, due_date, priority, linked_module, linked_entity_type, linked_entity_id, source, source_event)
  VALUES (
    NEW.company_id,
    'Issue offer letter for ' || NEW.name,
    'Generate and upload signed offer letter for new team member.',
    CURRENT_DATE + INTERVAL '3 days',
    'high',
    'payroll',
    'employee',
    NEW.id,
    'auto',
    'employee_added'
  );
  -- Also create compliance task
  INSERT INTO public.tasks (company_id, title, description, due_date, priority, linked_module, linked_entity_type, linked_entity_id, source, source_event)
  VALUES (
    NEW.company_id,
    'Update PF/ESI registration for ' || NEW.name,
    'Ensure PF and ESI registrations are updated for the new employee.',
    CURRENT_DATE + INTERVAL '7 days',
    'medium',
    'compliance',
    'employee',
    NEW.id,
    'auto',
    'employee_added'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_auto_task_employee
  AFTER INSERT ON public.employees
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_task_employee_added();

-- 2. Business location / GST added → monthly filing tasks
CREATE OR REPLACE FUNCTION public.auto_task_location_added()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.gstin IS NOT NULL AND NEW.gstin != '' THEN
    INSERT INTO public.tasks (company_id, title, description, due_date, priority, linked_module, linked_entity_type, linked_entity_id, source, source_event)
    VALUES (
      NEW.company_id,
      'Set up GST filing calendar for ' || NEW.location_name,
      'Configure monthly GSTR-1, GSTR-3B filing reminders for GSTIN ' || NEW.gstin,
      CURRENT_DATE + INTERVAL '5 days',
      'high',
      'compliance',
      'business_location',
      NEW.id,
      'auto',
      'gst_registration_added'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_auto_task_location
  AFTER INSERT ON public.business_locations
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_task_location_added();

-- 3. Invoice raised → payment follow-up task
CREATE OR REPLACE FUNCTION public.auto_task_invoice_raised()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'sent' OR NEW.status = 'unpaid' THEN
    INSERT INTO public.tasks (company_id, title, description, due_date, priority, linked_module, linked_entity_type, linked_entity_id, source, source_event)
    VALUES (
      NEW.company_id,
      'Follow up on invoice ' || COALESCE(NEW.invoice_number, '#' || LEFT(NEW.id::text, 8)),
      'Payment follow-up for ₹' || NEW.total_amount::text,
      COALESCE(NEW.due_date, CURRENT_DATE + INTERVAL '30 days'),
      CASE WHEN NEW.total_amount > 100000 THEN 'high' ELSE 'medium' END,
      'sales',
      'invoice',
      NEW.id,
      'auto',
      'invoice_raised'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_auto_task_invoice
  AFTER INSERT ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_task_invoice_raised();

-- 4. Vendor/contact added → contract upload task
CREATE OR REPLACE FUNCTION public.auto_task_vendor_added()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'vendor' THEN
    INSERT INTO public.tasks (company_id, title, description, due_date, priority, linked_module, linked_entity_type, linked_entity_id, source, source_event)
    VALUES (
      NEW.company_id,
      'Upload contract for vendor ' || NEW.name,
      'Add vendor agreement/contract document to the system.',
      CURRENT_DATE + INTERVAL '7 days',
      'medium',
      'vendors',
      'contact',
      NEW.id,
      'auto',
      'vendor_added'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_auto_task_vendor
  AFTER INSERT ON public.contacts
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_task_vendor_added();

-- 5. Milestone created → UC task
CREATE OR REPLACE FUNCTION public.auto_task_milestone_created()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.tasks (company_id, title, description, due_date, priority, linked_module, linked_entity_type, linked_entity_id, source, source_event)
  VALUES (
    NEW.company_id,
    'Prepare utilization certificate for "' || NEW.title || '"',
    'Generate UC/SOE report for milestone completion and submit to funding agency.',
    COALESCE(NEW.due_date, CURRENT_DATE + INTERVAL '30 days'),
    'high',
    'projects',
    'milestone',
    NEW.id,
    'auto',
    'milestone_created'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_auto_task_milestone
  AFTER INSERT ON public.milestones
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_task_milestone_created();

-- 6. Board meeting created → reminder task
CREATE OR REPLACE FUNCTION public.auto_task_board_meeting()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.tasks (company_id, title, description, due_date, priority, linked_module, linked_entity_type, linked_entity_id, source, source_event)
  VALUES (
    NEW.company_id,
    'Prepare agenda for "' || NEW.title || '"',
    'Draft and circulate board meeting agenda and supporting documents.',
    NEW.meeting_date - INTERVAL '7 days',
    'high',
    'compliance',
    'board_meeting',
    NEW.id,
    'auto',
    'board_meeting_created'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_auto_task_board_meeting
  AFTER INSERT ON public.board_meetings
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_task_board_meeting();

-- Enable realtime for tasks
ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
