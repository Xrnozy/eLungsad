-- Phase 10 — private sector commercialization workflow

CREATE TYPE public.commercialization_status AS ENUM (
  'nda_pending',
  'nda_approved',
  'eoi_submitted',
  'rights_verification',
  'negotiation',
  'agreement_signed',
  'closed',
  'rejected'
);

CREATE TYPE public.commercial_interest_type AS ENUM (
  'licensing',
  'sponsorship',
  'investment',
  'acquisition'
);

ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'commercialization';

CREATE TABLE public.commercialization_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.research_submissions (id) ON DELETE CASCADE,
  company_org_id UUID NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  status public.commercialization_status NOT NULL DEFAULT 'nda_pending',
  interest_type public.commercial_interest_type,
  nda_purpose TEXT,
  rights_verification JSONB NOT NULL DEFAULT '{"student": false, "institution": false, "dost": false}'::jsonb,
  negotiation_notes TEXT,
  agreement_summary TEXT,
  referred_by_dost BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, company_org_id)
);

CREATE INDEX commercialization_cases_submission_idx ON public.commercialization_cases (submission_id);
CREATE INDEX commercialization_cases_company_idx ON public.commercialization_cases (company_org_id);
CREATE INDEX commercialization_cases_status_idx ON public.commercialization_cases (status);

CREATE TRIGGER commercialization_cases_set_updated_at
  BEFORE UPDATE ON public.commercialization_cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.commercialization_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.commercialization_cases (id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE SET NULL,
  body TEXT NOT NULL CHECK (char_length(trim(body)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX commercialization_messages_case_idx ON public.commercialization_messages (case_id, created_at);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rights_verification_complete(p_rights JSONB)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE((p_rights ->> 'student')::boolean, false)
     AND COALESCE((p_rights ->> 'dost')::boolean, false);
$$;

CREATE OR REPLACE FUNCTION public.can_view_commercialization_case(p_case_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_case public.commercialization_cases%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT * INTO v_case FROM public.commercialization_cases WHERE id = p_case_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF public.is_dost_role() THEN
    RETURN true;
  END IF;

  IF public.get_user_role() = 'private_company'
     AND public.is_org_member(v_case.company_org_id) THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.research_submissions rs
    WHERE rs.id = v_case.submission_id
      AND (rs.student_id = auth.uid() OR public.is_co_author_of(rs.id))
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- RLS: commercialization_cases
-- ---------------------------------------------------------------------------
ALTER TABLE public.commercialization_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY commercialization_cases_select
  ON public.commercialization_cases FOR SELECT
  USING (public.can_view_commercialization_case(id));

CREATE POLICY commercialization_cases_insert_company
  ON public.commercialization_cases FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'private_company'
    AND public.is_org_member(company_org_id)
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      WHERE rs.id = submission_id
        AND rs.status IN ('eligible', 'shortlisted', 'matched', 'pilot', 'adopted')
        AND rs.visibility IN ('public_summary', 'full_public', 'protected_access')
    )
  );

CREATE POLICY commercialization_cases_update_company
  ON public.commercialization_cases FOR UPDATE
  USING (
    public.get_user_role() = 'private_company'
    AND public.is_org_member(company_org_id)
  );

CREATE POLICY commercialization_cases_update_dost
  ON public.commercialization_cases FOR UPDATE
  USING (public.is_dost_role());

CREATE POLICY commercialization_cases_update_student
  ON public.commercialization_cases FOR UPDATE
  USING (
    public.get_user_role() IN ('student', 'co_author')
    AND EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      WHERE rs.id = commercialization_cases.submission_id
        AND (rs.student_id = auth.uid() OR public.is_co_author_of(rs.id))
    )
  );

-- ---------------------------------------------------------------------------
-- RLS: commercialization_messages
-- ---------------------------------------------------------------------------
ALTER TABLE public.commercialization_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY commercialization_messages_select
  ON public.commercialization_messages FOR SELECT
  USING (public.can_view_commercialization_case(case_id));

CREATE POLICY commercialization_messages_insert
  ON public.commercialization_messages FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND public.can_view_commercialization_case(case_id)
    AND public.get_user_role() IN ('private_company', 'dost_evaluator', 'dost_admin', 'student', 'co_author')
  );

-- ---------------------------------------------------------------------------
-- Notifications + activity log
-- ---------------------------------------------------------------------------
CREATE POLICY notifications_insert_from_company_commercialization
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'private_company'
    AND EXISTS (
      SELECT 1
      FROM public.commercialization_cases cc
      JOIN public.research_submissions rs ON rs.id = cc.submission_id
      WHERE cc.id = (notifications.metadata ->> 'case_id')::uuid
        AND public.is_org_member(cc.company_org_id)
        AND rs.student_id = notifications.user_id
    )
  );

CREATE POLICY notifications_insert_from_dost_commercialization
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.is_dost_role()
    AND EXISTS (
      SELECT 1
      FROM public.commercialization_cases cc
      WHERE cc.id = (notifications.metadata ->> 'case_id')::uuid
    )
  );

CREATE POLICY notifications_insert_from_student_commercialization
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() IN ('student', 'co_author')
    AND EXISTS (
      SELECT 1
      FROM public.commercialization_cases cc
      JOIN public.research_submissions rs ON rs.id = cc.submission_id
      WHERE cc.id = (notifications.metadata ->> 'case_id')::uuid
        AND (rs.student_id = auth.uid() OR public.is_co_author_of(rs.id))
    )
  );

CREATE POLICY activity_log_select_commercialization
  ON public.activity_log FOR SELECT
  USING (
    entity_type = 'commercialization_case'
    AND public.can_view_commercialization_case(entity_id)
  );

CREATE POLICY review_queues_insert_dost_commercialization
  ON public.review_queues FOR INSERT
  WITH CHECK (
    public.is_dost_role()
    AND queue_type = 'commercialization'
    AND organization_id IS NOT NULL
    AND public.is_org_member(organization_id)
    AND EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id AND o.org_type = 'dost'
    )
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id
        AND rs.status IN ('eligible', 'shortlisted', 'matched', 'pilot', 'adopted')
    )
  );
