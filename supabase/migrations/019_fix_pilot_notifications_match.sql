-- Repair pilot insert alignment, school deadline notifications, and per-need student match acceptance.

-- ---------------------------------------------------------------------------
-- School review deadline notifications (students, advisers, org reviewers)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS notifications_insert_school_org_member ON public.notifications;

CREATE POLICY notifications_insert_school_org_member
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.is_school_role()
    AND EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      WHERE rs.id = (metadata ->> 'submission_id')::uuid
        AND rs.status = 'school_review'
        AND (
          rs.student_id = notifications.user_id
          OR rs.adviser_id = notifications.user_id
          OR (
            rs.organization_id IS NOT NULL
            AND EXISTS (
              SELECT 1
              FROM public.organization_memberships om
              WHERE om.organization_id = rs.organization_id
                AND om.user_id = notifications.user_id
            )
          )
        )
    )
  );

-- ---------------------------------------------------------------------------
-- Student accept-match writes acceptance on the matched government need
-- ---------------------------------------------------------------------------
CREATE POLICY government_needs_update_student_match
  ON public.government_needs FOR UPDATE
  USING (
    public.get_user_role() IN ('student', 'co_author')
    AND status = 'matched'
    AND EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      WHERE rs.id = (government_needs.metadata ->> 'matched_submission_id')::uuid
        AND rs.student_id = auth.uid()
    )
  )
  WITH CHECK (
    public.get_user_role() IN ('student', 'co_author')
    AND status = 'matched'
  );

-- ---------------------------------------------------------------------------
-- Pilot proposals: government must belong to the need's agency
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS pilot_projects_insert_government ON public.pilot_projects;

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
        AND COALESCE(gn.metadata -> 'government_interest' ->> 'expressed_at', '') <> ''
        AND (gn.metadata ->> 'matched_submission_id')::uuid = submission_id
    )
  );
