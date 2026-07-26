-- Fix school → DOST endorsement RLS: allow dost_screening queue insert after status transition.

DROP POLICY IF EXISTS review_queues_insert_school_endorse ON public.review_queues;

CREATE POLICY review_queues_insert_school_endorse
  ON public.review_queues FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'research_office'
    AND queue_type = 'dost_screening'
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id
        AND rs.status IN ('compliance_review', 'endorsed', 'dost_screening')
        AND rs.organization_id IS NOT NULL
        AND public.is_org_member(rs.organization_id)
    )
  );
