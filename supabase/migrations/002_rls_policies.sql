-- eLunsad Phase 03 — Row Level Security policies
-- Uses auth.uid() and SECURITY DEFINER helpers. Never use service role in frontend.

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER avoids RLS recursion)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships
    WHERE organization_id = p_org_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_co_author_of(p_submission_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.co_authors
    WHERE submission_id = p_submission_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_dost_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.get_user_role() IN ('dost_evaluator', 'dost_admin');
$$;

CREATE OR REPLACE FUNCTION public.is_school_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.get_user_role() IN ('adviser', 'research_office');
$$;

CREATE OR REPLACE FUNCTION public.submission_in_dost_pipeline(p_status public.submission_status)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_status IN (
    'endorsed',
    'independent_track',
    'dost_screening',
    'dost_review',
    'revision_requested',
    'eligible',
    'shortlisted',
    'matched',
    'pilot',
    'adopted'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_submission(p_submission_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_rec public.research_submissions%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT * INTO v_rec FROM public.research_submissions WHERE id = p_submission_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  v_role := public.get_user_role();

  -- Owner and co-authors
  IF v_rec.student_id = auth.uid() OR public.is_co_author_of(p_submission_id) THEN
    RETURN true;
  END IF;

  -- Adviser on record
  IF v_rec.adviser_id = auth.uid() THEN
    RETURN true;
  END IF;

  -- School org members for institutional submissions at school stage+
  IF v_rec.organization_id IS NOT NULL
     AND public.is_org_member(v_rec.organization_id)
     AND v_role IN ('adviser', 'research_office')
     AND v_rec.status NOT IN ('draft', 'withdrawn') THEN
    RETURN true;
  END IF;

  -- DOST pipeline
  IF public.is_dost_role() AND public.submission_in_dost_pipeline(v_rec.status) THEN
    RETURN true;
  END IF;

  -- Government: matched/shortlisted/eligible with non-confidential visibility
  IF v_role = 'government'
     AND v_rec.status IN ('shortlisted', 'matched', 'pilot', 'adopted', 'eligible')
     AND v_rec.visibility IN ('public_summary', 'full_public', 'protected_access') THEN
    RETURN true;
  END IF;

  -- Private company: discovery visibility only
  IF v_role = 'private_company'
     AND v_rec.status IN ('eligible', 'shortlisted', 'matched', 'pilot', 'adopted')
     AND v_rec.visibility IN ('public_summary', 'full_public', 'protected_access') THEN
    RETURN true;
  END IF;

  -- Public full visibility (any authenticated user)
  IF v_rec.visibility = 'full_public'
     AND v_rec.status NOT IN ('draft', 'withdrawn') THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS on all tables
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.co_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_queues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.government_needs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY profiles_select_org_peers
  ON public.profiles FOR SELECT
  USING (
    public.is_school_role()
    AND EXISTS (
      SELECT 1
      FROM public.organization_memberships om_self
      JOIN public.organization_memberships om_peer
        ON om_self.organization_id = om_peer.organization_id
      WHERE om_self.user_id = auth.uid()
        AND om_peer.user_id = profiles.id
    )
  );

CREATE POLICY profiles_select_dost
  ON public.profiles FOR SELECT
  USING (public.is_dost_role());

CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ---------------------------------------------------------------------------
-- organizations
-- ---------------------------------------------------------------------------
CREATE POLICY organizations_select_member
  ON public.organizations FOR SELECT
  USING (public.is_org_member(id));

CREATE POLICY organizations_select_dost
  ON public.organizations FOR SELECT
  USING (public.is_dost_role());

CREATE POLICY organizations_select_government
  ON public.organizations FOR SELECT
  USING (public.get_user_role() IN ('government', 'private_company', 'citizen'));

-- ---------------------------------------------------------------------------
-- organization_memberships
-- ---------------------------------------------------------------------------
CREATE POLICY org_memberships_select_own
  ON public.organization_memberships FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY org_memberships_select_school_admin
  ON public.organization_memberships FOR SELECT
  USING (
    public.get_user_role() = 'research_office'
    AND public.is_org_member(organization_id)
  );

CREATE POLICY org_memberships_select_dost
  ON public.organization_memberships FOR SELECT
  USING (public.is_dost_role());

-- ---------------------------------------------------------------------------
-- research_submissions
-- ---------------------------------------------------------------------------
CREATE POLICY research_submissions_select
  ON public.research_submissions FOR SELECT
  USING (public.can_view_submission(id));

CREATE POLICY research_submissions_insert_student
  ON public.research_submissions FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'student'
    AND student_id = auth.uid()
    AND status IN ('draft', 'co_author_pending')
  );

CREATE POLICY research_submissions_update_owner
  ON public.research_submissions FOR UPDATE
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY research_submissions_update_school
  ON public.research_submissions FOR UPDATE
  USING (
    public.is_school_role()
    AND organization_id IS NOT NULL
    AND public.is_org_member(organization_id)
  );

CREATE POLICY research_submissions_update_dost
  ON public.research_submissions FOR UPDATE
  USING (public.is_dost_role());

-- ---------------------------------------------------------------------------
-- research_versions
-- ---------------------------------------------------------------------------
CREATE POLICY research_versions_select
  ON public.research_versions FOR SELECT
  USING (public.can_view_submission(submission_id));

CREATE POLICY research_versions_insert_owner
  ON public.research_versions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id AND rs.student_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- co_authors
-- ---------------------------------------------------------------------------
CREATE POLICY co_authors_select
  ON public.co_authors FOR SELECT
  USING (public.can_view_submission(submission_id));

CREATE POLICY co_authors_insert_owner
  ON public.co_authors FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id AND rs.student_id = auth.uid()
    )
  );

CREATE POLICY co_authors_update_invitee
  ON public.co_authors FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- review_queues
-- ---------------------------------------------------------------------------
CREATE POLICY review_queues_select_school
  ON public.review_queues FOR SELECT
  USING (
    queue_type IN ('school_verification', 'school_compliance', 'school_escalation')
    AND organization_id IS NOT NULL
    AND public.is_org_member(organization_id)
    AND public.is_school_role()
  );

CREATE POLICY review_queues_select_dost
  ON public.review_queues FOR SELECT
  USING (
    queue_type IN ('dost_screening', 'dost_evaluation', 'dost_matching', 'commercialization')
    AND public.is_dost_role()
  );

CREATE POLICY review_queues_select_government
  ON public.review_queues FOR SELECT
  USING (
    queue_type = 'government_matching'
    AND public.get_user_role() = 'government'
    AND organization_id IS NOT NULL
    AND public.is_org_member(organization_id)
  );

CREATE POLICY review_queues_select_assigned
  ON public.review_queues FOR SELECT
  USING (assigned_to = auth.uid());

CREATE POLICY review_queues_select_student_own
  ON public.review_queues FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id AND rs.student_id = auth.uid()
    )
  );

CREATE POLICY review_queues_update_school
  ON public.review_queues FOR UPDATE
  USING (
    queue_type IN ('school_verification', 'school_compliance', 'school_escalation')
    AND organization_id IS NOT NULL
    AND public.is_org_member(organization_id)
    AND public.is_school_role()
  );

CREATE POLICY review_queues_update_dost
  ON public.review_queues FOR UPDATE
  USING (
    queue_type IN ('dost_screening', 'dost_evaluation', 'dost_matching', 'commercialization')
    AND public.is_dost_role()
  );

-- ---------------------------------------------------------------------------
-- government_needs
-- ---------------------------------------------------------------------------
CREATE POLICY government_needs_select_government
  ON public.government_needs FOR SELECT
  USING (
    public.get_user_role() = 'government'
    AND public.is_org_member(organization_id)
  );

CREATE POLICY government_needs_select_dost
  ON public.government_needs FOR SELECT
  USING (public.is_dost_role());

CREATE POLICY government_needs_select_student_matched
  ON public.government_needs FOR SELECT
  USING (
    public.get_user_role() IN ('student', 'co_author')
    AND status IN ('open', 'matched', 'in_pilot')
  );

CREATE POLICY government_needs_insert_government
  ON public.government_needs FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'government'
    AND public.is_org_member(organization_id)
    AND created_by = auth.uid()
  );

CREATE POLICY government_needs_update_government
  ON public.government_needs FOR UPDATE
  USING (
    public.get_user_role() = 'government'
    AND public.is_org_member(organization_id)
  );

-- ---------------------------------------------------------------------------
-- citizen_reports
-- ---------------------------------------------------------------------------
CREATE POLICY citizen_reports_select_own
  ON public.citizen_reports FOR SELECT
  USING (reporter_id = auth.uid());

CREATE POLICY citizen_reports_select_government
  ON public.citizen_reports FOR SELECT
  USING (public.get_user_role() = 'government');

CREATE POLICY citizen_reports_insert_citizen
  ON public.citizen_reports FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'citizen'
    AND (reporter_id = auth.uid() OR reporter_id IS NULL)
  );

CREATE POLICY citizen_reports_update_government
  ON public.citizen_reports FOR UPDATE
  USING (public.get_user_role() = 'government');

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
CREATE POLICY notifications_select_own
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY notifications_update_own
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- activity_log (read for involved parties; insert via app in later phases)
-- ---------------------------------------------------------------------------
CREATE POLICY activity_log_select_submission
  ON public.activity_log FOR SELECT
  USING (
    entity_type = 'research_submission'
    AND public.can_view_submission(entity_id)
  );

CREATE POLICY activity_log_select_own_actor
  ON public.activity_log FOR SELECT
  USING (actor_id = auth.uid());

CREATE POLICY activity_log_select_dost
  ON public.activity_log FOR SELECT
  USING (public.is_dost_role());

CREATE POLICY activity_log_insert_authenticated
  ON public.activity_log FOR INSERT
  WITH CHECK (actor_id = auth.uid() OR actor_id IS NULL);
