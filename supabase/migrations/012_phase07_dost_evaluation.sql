-- Phase 07 — DOST evaluation writes, school endorsement queue, government need match

CREATE POLICY review_queues_insert_dost
  ON public.review_queues FOR INSERT
  WITH CHECK (
    public.is_dost_role()
    AND queue_type IN ('dost_evaluation', 'dost_matching')
    AND organization_id IS NOT NULL
    AND public.is_org_member(organization_id)
    AND EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id AND o.org_type = 'dost'
    )
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id
        AND public.submission_in_dost_pipeline(rs.status)
    )
  );

CREATE POLICY review_queues_insert_school_endorse
  ON public.review_queues FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'research_office'
    AND queue_type = 'dost_screening'
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id
        AND rs.status IN ('compliance_review', 'endorsed')
        AND rs.organization_id IS NOT NULL
        AND public.is_org_member(rs.organization_id)
    )
  );

CREATE POLICY notifications_insert_from_dost
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.is_dost_role()
    AND EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      WHERE rs.id = (metadata ->> 'submission_id')::uuid
        AND rs.student_id = notifications.user_id
    )
  );

CREATE POLICY government_needs_update_dost
  ON public.government_needs FOR UPDATE
  USING (public.is_dost_role());
