-- Phase 09 — pilot projects, discussions, adoption workflow

CREATE TYPE public.pilot_status AS ENUM (
  'proposed',
  'approved',
  'active',
  'feedback_submitted',
  'improvement_requested',
  'ready_for_adoption',
  'adopted',
  'cancelled'
);

CREATE TABLE public.pilot_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  government_need_id UUID NOT NULL REFERENCES public.government_needs (id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.research_submissions (id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  status public.pilot_status NOT NULL DEFAULT 'proposed',
  pilot_location TEXT,
  duration_weeks INTEGER CHECK (duration_weeks IS NULL OR duration_weeks > 0),
  success_criteria TEXT,
  clearances JSONB NOT NULL DEFAULT '{"legal": false, "privacy": false, "cybersecurity": false, "procurement": false}'::jsonb,
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  feedback TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (government_need_id, submission_id)
);

CREATE INDEX pilot_projects_org_idx ON public.pilot_projects (organization_id);
CREATE INDEX pilot_projects_submission_idx ON public.pilot_projects (submission_id);
CREATE INDEX pilot_projects_status_idx ON public.pilot_projects (status);

CREATE TRIGGER pilot_projects_set_updated_at
  BEFORE UPDATE ON public.pilot_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.pilot_discussion_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pilot_id UUID NOT NULL REFERENCES public.pilot_projects (id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE SET NULL,
  body TEXT NOT NULL CHECK (char_length(trim(body)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX pilot_discussion_pilot_idx ON public.pilot_discussion_messages (pilot_id, created_at);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_view_pilot(p_pilot_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pilot public.pilot_projects%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT * INTO v_pilot FROM public.pilot_projects WHERE id = p_pilot_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF public.is_dost_role() THEN
    RETURN true;
  END IF;

  IF public.get_user_role() = 'government'
     AND public.is_org_member(v_pilot.organization_id) THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.research_submissions rs
    WHERE rs.id = v_pilot.submission_id
      AND (rs.student_id = auth.uid() OR public.is_co_author_of(rs.id))
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- RLS: pilot_projects
-- ---------------------------------------------------------------------------
ALTER TABLE public.pilot_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY pilot_projects_select
  ON public.pilot_projects FOR SELECT
  USING (public.can_view_pilot(id));

CREATE POLICY pilot_projects_insert_government
  ON public.pilot_projects FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'government'
    AND public.is_org_member(organization_id)
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.government_needs gn
      WHERE gn.id = government_need_id
        AND gn.organization_id = pilot_projects.organization_id
        AND gn.status = 'matched'
        AND (gn.metadata -> 'government_interest' ->> 'expressed_at') IS NOT NULL
        AND (gn.metadata ->> 'matched_submission_id')::uuid = submission_id
    )
  );

CREATE POLICY pilot_projects_update_government
  ON public.pilot_projects FOR UPDATE
  USING (
    public.get_user_role() = 'government'
    AND public.is_org_member(organization_id)
  );

-- ---------------------------------------------------------------------------
-- RLS: pilot_discussion_messages
-- ---------------------------------------------------------------------------
ALTER TABLE public.pilot_discussion_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY pilot_discussion_select
  ON public.pilot_discussion_messages FOR SELECT
  USING (public.can_view_pilot(pilot_id));

CREATE POLICY pilot_discussion_insert
  ON public.pilot_discussion_messages FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND public.can_view_pilot(pilot_id)
    AND public.get_user_role() IN ('government', 'student', 'co_author')
  );

-- ---------------------------------------------------------------------------
-- Government pilot actions on submissions and needs
-- ---------------------------------------------------------------------------
CREATE POLICY research_submissions_update_government_pilot
  ON public.research_submissions FOR UPDATE
  USING (
    public.get_user_role() = 'government'
    AND EXISTS (
      SELECT 1
      FROM public.pilot_projects pp
      WHERE pp.submission_id = research_submissions.id
        AND public.is_org_member(pp.organization_id)
    )
  );

CREATE POLICY notifications_insert_from_government_pilot
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'government'
    AND EXISTS (
      SELECT 1
      FROM public.pilot_projects pp
      JOIN public.research_submissions rs ON rs.id = pp.submission_id
      WHERE pp.id = (notifications.metadata ->> 'pilot_id')::uuid
        AND public.is_org_member(pp.organization_id)
        AND rs.student_id = notifications.user_id
    )
  );

CREATE POLICY notifications_insert_from_student_match
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'student'
    AND EXISTS (
      SELECT 1
      FROM public.government_needs gn
      JOIN public.research_submissions rs
        ON rs.id = (gn.metadata ->> 'matched_submission_id')::uuid
      WHERE gn.id = (notifications.metadata ->> 'government_need_id')::uuid
        AND rs.student_id = auth.uid()
        AND gn.status = 'matched'
    )
  );

CREATE POLICY activity_log_select_pilot
  ON public.activity_log FOR SELECT
  USING (
    entity_type = 'pilot_project'
    AND public.can_view_pilot(entity_id)
  );
