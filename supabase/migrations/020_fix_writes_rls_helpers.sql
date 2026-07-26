-- RLS helpers for pilot creation, company commercialization inserts, and student match acceptance.
-- ponytail: SECURITY DEFINER avoids WITH CHECK subqueries failing under related-table RLS.

CREATE OR REPLACE FUNCTION public.submission_discoverable_for_company(p_submission_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.research_submissions rs
    WHERE rs.id = p_submission_id
      AND rs.status IN ('eligible', 'shortlisted', 'matched', 'pilot', 'adopted')
      AND rs.visibility IN ('public_summary', 'full_public', 'protected_access')
  );
$$;

CREATE OR REPLACE FUNCTION public.government_need_ready_for_pilot(
  p_need_id UUID,
  p_submission_id UUID,
  p_org_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.government_needs gn
    WHERE gn.id = p_need_id
      AND gn.organization_id = p_org_id
      AND gn.status = 'matched'
      AND COALESCE(gn.metadata -> 'government_interest' ->> 'expressed_at', '') <> ''
      AND (gn.metadata ->> 'matched_submission_id')::uuid = p_submission_id
  );
$$;

CREATE OR REPLACE FUNCTION public.student_can_accept_government_match(p_need_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.government_needs gn
    JOIN public.research_submissions rs
      ON rs.id = (gn.metadata ->> 'matched_submission_id')::uuid
    WHERE gn.id = p_need_id
      AND gn.status = 'matched'
      AND rs.student_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Student accept-match on government_needs.metadata
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS government_needs_update_student_match ON public.government_needs;

CREATE POLICY government_needs_update_student_match
  ON public.government_needs FOR UPDATE
  USING (
    public.get_user_role() IN ('student', 'co_author')
    AND public.student_can_accept_government_match(id)
  )
  WITH CHECK (
    public.get_user_role() IN ('student', 'co_author')
    AND status = 'matched'
    AND public.student_can_accept_government_match(id)
  );

-- ---------------------------------------------------------------------------
-- Government pilot proposals
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS pilot_projects_insert_government ON public.pilot_projects;

CREATE POLICY pilot_projects_insert_government
  ON public.pilot_projects FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'government'
    AND public.is_org_member(organization_id)
    AND created_by = auth.uid()
    AND public.government_need_ready_for_pilot(government_need_id, submission_id, organization_id)
  );

-- ---------------------------------------------------------------------------
-- Private company commercialization case creation
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS commercialization_cases_insert_company ON public.commercialization_cases;

CREATE POLICY commercialization_cases_insert_company
  ON public.commercialization_cases FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'private_company'
    AND public.is_org_member(company_org_id)
    AND created_by = auth.uid()
    AND public.submission_discoverable_for_company(submission_id)
  );
