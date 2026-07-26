-- Phase 06 — school verification writes (affirm, return, compliance queue, student notify)

CREATE POLICY review_queues_insert_school
  ON public.review_queues FOR INSERT
  WITH CHECK (
    public.is_school_role()
    AND queue_type IN ('school_compliance', 'school_escalation')
    AND organization_id IS NOT NULL
    AND public.is_org_member(organization_id)
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id
        AND rs.organization_id = review_queues.organization_id
        AND rs.status NOT IN ('draft', 'withdrawn')
    )
  );

CREATE POLICY notifications_insert_from_school
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.is_school_role()
    AND EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      WHERE rs.id = (metadata ->> 'submission_id')::uuid
        AND rs.organization_id IS NOT NULL
        AND public.is_org_member(rs.organization_id)
        AND rs.student_id = notifications.user_id
    )
  );
