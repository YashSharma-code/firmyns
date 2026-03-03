
-- Auto-create renewal reminder tasks when documents with expiry dates are uploaded
CREATE OR REPLACE FUNCTION public.auto_task_document_expiry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_expiry TEXT;
  v_expiry_date DATE;
  v_category TEXT;
  v_file_name TEXT;
BEGIN
  -- Extract expiry date from notes field pattern [expiry:YYYY-MM-DD]
  v_expiry := substring(NEW.notes FROM '\[expiry:([0-9]{4}-[0-9]{2}-[0-9]{2})\]');
  
  IF v_expiry IS NULL THEN
    RETURN NEW;
  END IF;
  
  v_expiry_date := v_expiry::date;
  v_category := COALESCE(NEW.category, 'document');
  v_file_name := COALESCE(NEW.file_name, 'Document');
  
  -- Create a reminder task 30 days before expiry
  IF v_expiry_date > CURRENT_DATE THEN
    INSERT INTO public.tasks (
      company_id, title, description, due_date, priority,
      linked_module, linked_entity_type, linked_entity_id,
      source, source_event
    ) VALUES (
      NEW.company_id,
      'Renew: ' || v_file_name,
      'Document "' || v_file_name || '" (category: ' || v_category || ') expires on ' || v_expiry || '. Please renew or replace before expiry.',
      GREATEST(v_expiry_date - INTERVAL '30 days', CURRENT_DATE + INTERVAL '1 day'),
      CASE
        WHEN v_expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'high'
        WHEN v_expiry_date <= CURRENT_DATE + INTERVAL '60 days' THEN 'medium'
        ELSE 'low'
      END,
      COALESCE(
        substring(NEW.notes FROM '\[auto-linked:([a-z\-]+)\]'),
        'documents'
      ),
      'document',
      NEW.id,
      'auto',
      'document_expiry_uploaded'
    );
  END IF;
  
  -- If already expired or expiring within 7 days, create urgent task
  IF v_expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN
    INSERT INTO public.tasks (
      company_id, title, description, due_date, priority,
      linked_module, linked_entity_type, linked_entity_id,
      source, source_event
    ) VALUES (
      NEW.company_id,
      'URGENT: ' || v_file_name || ' expired/expiring',
      'Document "' || v_file_name || '" expires on ' || v_expiry || '. Immediate action required to avoid compliance gaps.',
      CURRENT_DATE,
      'high',
      COALESCE(
        substring(NEW.notes FROM '\[auto-linked:([a-z\-]+)\]'),
        'documents'
      ),
      'document',
      NEW.id,
      'auto',
      'document_expired_urgent'
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Attach trigger to documents table
DROP TRIGGER IF EXISTS trg_document_expiry_reminder ON public.documents;
CREATE TRIGGER trg_document_expiry_reminder
  AFTER INSERT ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_task_document_expiry();
